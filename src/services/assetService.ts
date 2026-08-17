import initialAssetsData from '../data/assets.json';
import type {
  Asset,
  CreateAssetInput,
  UpdateAssetInput,
  BackendAssetResponse,
  BackendCreateAssetRequest,
  BackendUpdateAssetRequest,
  AssetType,
  AssetStatus,
} from '../types/asset';
import { isServerMode } from '../config/apiConfig';
import { apiFetch } from './apiClient';
import { userService } from './userService';

const LOCAL_STORAGE_KEY = 'baep_assets_cache';

// Helper to format date like "Sep 20, 2023"
function formatDate(dateInput?: string | Date): string {
  const d = dateInput ? new Date(dateInput) : new Date();
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
}

// Generate token address
function generateTokenAddress(): string {
  const chars = '0123456789abcdef';
  let addr = '0x';
  for (let i = 0; i < 40; i++) {
    addr += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${addr.slice(0, 8)}...${addr.slice(-4)}`;
}

// Asset Type Mappings
export function mapAssetTypeFromBackend(bType: string): AssetType {
  switch (bType?.toUpperCase()) {
    case 'REAL_ESTATE':
      return 'Real Estate';
    case 'COMMODITY':
      return 'Commodity';
    case 'EQUITY':
      return 'Equity';
    case 'DEBT':
      return 'Digital Bond';
    case 'DIGITAL_ASSET':
      return 'Carbon Credit';
    case 'INFRASTRUCTURE':
      return 'Treasury';
    default:
      return 'Real Estate';
  }
}

export function mapAssetTypeToBackend(
  type: string
): 'REAL_ESTATE' | 'COMMODITY' | 'EQUITY' | 'DEBT' | 'DIGITAL_ASSET' | 'INFRASTRUCTURE' {
  switch (type?.toLowerCase()) {
    case 'real estate':
    case 'real_estate':
      return 'REAL_ESTATE';
    case 'commodity':
      return 'COMMODITY';
    case 'equity':
      return 'EQUITY';
    case 'digital bond':
    case 'debt':
      return 'DEBT';
    case 'carbon credit':
    case 'digital_asset':
      return 'DIGITAL_ASSET';
    case 'treasury':
    case 'infrastructure':
      return 'INFRASTRUCTURE';
    default:
      return 'REAL_ESTATE';
  }
}

// Asset Status Mappings
export function mapAssetStatusFromBackend(bStatus: string): AssetStatus {
  switch (bStatus?.toUpperCase()) {
    case 'ACTIVE':
    case 'VERIFIED':
      return 'Active';
    case 'DRAFT':
      return 'Pending';
    case 'FROZEN':
      return 'Locked';
    case 'RETIRED':
      return 'Retired';
    default:
      return 'Active';
  }
}

export function mapAssetStatusToBackend(
  status: string
): 'DRAFT' | 'VERIFIED' | 'ACTIVE' | 'FROZEN' | 'RETIRED' {
  switch (status?.toLowerCase()) {
    case 'active':
      return 'ACTIVE';
    case 'pending':
    case 'draft':
      return 'DRAFT';
    case 'locked':
    case 'frozen':
      return 'FROZEN';
    case 'retired':
      return 'RETIRED';
    default:
      return 'ACTIVE';
  }
}

// Transform backend asset response to UI Asset model
function transformBackendAsset(
  bAsset: BackendAssetResponse,
  usersMap: Map<string, { name: string; email: string }>
): Asset {
  const ownerInfo = usersMap.get(bAsset.ownerId);

  return {
    id: bAsset.id,
    name: bAsset.name,
    symbol: bAsset.symbol || bAsset.name.slice(0, 4).toUpperCase(),
    owner: ownerInfo ? ownerInfo.name : `Owner (${bAsset.ownerId.slice(0, 8)}...)`,
    ownerId: bAsset.ownerId,
    ownerEmail: ownerInfo?.email,
    amount: bAsset.valuation || 0,
    currency: 'INR',
    type: mapAssetTypeFromBackend(bAsset.assetType),
    status: mapAssetStatusFromBackend(bAsset.status),
    tokenAddress: `0x${bAsset.id.replace(/-/g, '').slice(0, 6)}...${bAsset.id.slice(-4)}`,
    totalQuantity: bAsset.totalQuantity,
    availableQuantity: bAsset.availableQuantity,
    createdDate: formatDate(bAsset.createdAt),
    description: bAsset.description || '',
  };
}

// Local cache helpers
function getCachedAssets(): Asset[] {
  try {
    const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (cached) {
      return JSON.parse(cached);
    }
  } catch {
    // fallback
  }
  return initialAssetsData as Asset[];
}

function setCachedAssets(assets: Asset[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(assets));
  } catch {
    // fallback
  }
}

export const assetService = {
  async getAssets(): Promise<Asset[]> {
    if (isServerMode()) {
      try {
        const [assetsData, users] = await Promise.all([
          apiFetch<BackendAssetResponse[]>('/api/v1/assets'),
          userService.getUsers().catch(() => []),
        ]);

        const usersMap = new Map<string, { name: string; email: string }>();
        users.forEach((u) => {
          usersMap.set(u.id, { name: u.name, email: u.email });
        });

        if (Array.isArray(assetsData)) {
          return assetsData.map((a) => transformBackendAsset(a, usersMap));
        }
      } catch (err) {
        console.warn('Backend /api/v1/assets error, falling back to local cache/json:', err);
      }
    }

    // JSON file mode
    try {
      const response = await fetch('/api/assets');
      if (response.ok) {
        const data: Asset[] = await response.json();
        setCachedAssets(data);
        return data;
      }
    } catch {
      // API fallback
    }
    return getCachedAssets();
  },

  async createAsset(input: CreateAssetInput): Promise<Asset> {
    if (isServerMode()) {
      let resolvedOwnerId = input.ownerId;

      if (!resolvedOwnerId) {
        // Find owner ID from user list by name or email
        const users = await userService.getUsers();
        const matched = users.find(
          (u) =>
            u.name.toLowerCase() === input.owner.toLowerCase() ||
            (input.ownerEmail && u.email.toLowerCase() === input.ownerEmail.toLowerCase())
        );
        resolvedOwnerId = matched?.id || users[0]?.id;
      }

      if (!resolvedOwnerId) {
        throw new Error('Please select a valid user as the asset owner.');
      }

      const requestBody: BackendCreateAssetRequest = {
        name: input.name.trim(),
        symbol: input.symbol?.trim() || input.name.slice(0, 4).toUpperCase(),
        assetType: mapAssetTypeToBackend(input.type),
        description: input.description?.trim() || '',
        valuation: Number(input.amount) || 1000,
        totalQuantity: input.totalQuantity || 1000,
        ownerId: resolvedOwnerId,
      };

      const created = await apiFetch<BackendAssetResponse>('/api/v1/assets', {
        method: 'POST',
        body: JSON.stringify(requestBody),
      });

      const usersMap = new Map<string, { name: string; email: string }>();
      usersMap.set(resolvedOwnerId, { name: input.owner, email: input.ownerEmail || '' });

      return transformBackendAsset(created, usersMap);
    }

    // JSON file mode
    const newAsset: Asset = {
      id: `ast_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: input.name.trim(),
      symbol: input.symbol?.trim() || input.name.slice(0, 4).toUpperCase(),
      owner: input.owner.trim(),
      ownerEmail: input.ownerEmail?.trim() || '',
      ownerId: input.ownerId,
      amount: Number(input.amount) || 0,
      currency: input.currency || 'INR',
      type: input.type || 'Real Estate',
      status: input.status || 'Active',
      tokenAddress: input.tokenAddress?.trim() || generateTokenAddress(),
      createdDate: formatDate(),
      description: input.description?.trim() || '',
    };

    try {
      const response = await fetch('/api/assets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newAsset),
      });
      if (response.ok) {
        const created: Asset = await response.json();
        const current = getCachedAssets();
        setCachedAssets([created, ...current]);
        return created;
      }
    } catch {
      // API fallback
    }

    const current = getCachedAssets();
    const updated = [newAsset, ...current];
    setCachedAssets(updated);
    return newAsset;
  },

  async updateAsset(id: string, input: UpdateAssetInput): Promise<Asset> {
    if (isServerMode()) {
      const requestBody: BackendUpdateAssetRequest = {
        name: input.name ? input.name.trim() : undefined,
        assetType: input.type ? mapAssetTypeToBackend(input.type) : undefined,
        description: input.description !== undefined ? input.description.trim() : undefined,
        valuation: input.amount !== undefined ? Number(input.amount) : undefined,
        totalQuantity: input.totalQuantity,
        availableQuantity: input.availableQuantity,
        status: input.status ? mapAssetStatusToBackend(input.status) : undefined,
      };

      const updated = await apiFetch<BackendAssetResponse>(`/api/v1/assets/${id}`, {
        method: 'PUT',
        body: JSON.stringify(requestBody),
      });

      const usersMap = new Map<string, { name: string; email: string }>();
      if (input.ownerId && input.owner) {
        usersMap.set(input.ownerId, { name: input.owner, email: input.ownerEmail || '' });
      }

      return transformBackendAsset(updated, usersMap);
    }

    // JSON file mode
    try {
      const response = await fetch(`/api/assets/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      if (response.ok) {
        const updated: Asset = await response.json();
        const current = getCachedAssets();
        const next = current.map((a) => (a.id === id ? updated : a));
        setCachedAssets(next);
        return updated;
      }
    } catch {
      // API fallback
    }

    const current = getCachedAssets();
    const target = current.find((a) => a.id === id);
    if (!target) {
      throw new Error(`Asset with ID ${id} not found`);
    }
    const updated: Asset = {
      ...target,
      ...input,
      name: input.name !== undefined ? input.name.trim() : target.name,
      owner: input.owner !== undefined ? input.owner.trim() : target.owner,
      amount: input.amount !== undefined ? Number(input.amount) : target.amount,
    };
    const next = current.map((a) => (a.id === id ? updated : a));
    setCachedAssets(next);
    return updated;
  },

  async deleteAsset(id: string): Promise<boolean> {
    if (isServerMode()) {
      await apiFetch<void>(`/api/v1/assets/${id}`, {
        method: 'DELETE',
      });
      return true;
    }

    // JSON file mode
    try {
      const response = await fetch(`/api/assets/${id}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        const current = getCachedAssets();
        setCachedAssets(current.filter((a) => a.id !== id));
        return true;
      }
    } catch {
      // API fallback
    }

    const current = getCachedAssets();
    setCachedAssets(current.filter((a) => a.id !== id));
    return true;
  },
};
