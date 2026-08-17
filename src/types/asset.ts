export type AssetType =
  | 'Real Estate'
  | 'Digital Bond'
  | 'Commodity'
  | 'Equity'
  | 'Carbon Credit'
  | 'Treasury'
  | 'REAL_ESTATE'
  | 'COMMODITY'
  | 'EQUITY'
  | 'DEBT'
  | 'DIGITAL_ASSET'
  | 'INFRASTRUCTURE';

export type AssetStatus =
  | 'Active'
  | 'Locked'
  | 'Pending'
  | 'Retired'
  | 'DRAFT'
  | 'VERIFIED'
  | 'ACTIVE'
  | 'FROZEN'
  | 'RETIRED';

export interface Asset {
  id: string;
  name: string;
  symbol?: string;
  owner: string;
  ownerId?: string;
  ownerEmail?: string;
  amount: number;
  currency?: string;
  type: AssetType;
  status: AssetStatus;
  tokenAddress?: string;
  totalQuantity?: number;
  availableQuantity?: number;
  createdDate: string;
  description?: string;
}

export type CreateAssetInput = Omit<Asset, 'id' | 'createdDate'>;
export type UpdateAssetInput = Partial<Omit<Asset, 'id' | 'createdDate'>>;

// Backend Schema Types
export interface BackendAssetResponse {
  id: string;
  name: string;
  symbol: string;
  assetType: 'REAL_ESTATE' | 'COMMODITY' | 'EQUITY' | 'DEBT' | 'DIGITAL_ASSET' | 'INFRASTRUCTURE';
  description?: string;
  valuation: number;
  totalQuantity: number;
  availableQuantity?: number;
  ownerId: string;
  status: 'DRAFT' | 'VERIFIED' | 'ACTIVE' | 'FROZEN' | 'RETIRED';
  createdAt: string;
  updatedAt: string;
}

export interface BackendCreateAssetRequest {
  name: string;
  symbol: string;
  assetType: 'REAL_ESTATE' | 'COMMODITY' | 'EQUITY' | 'DEBT' | 'DIGITAL_ASSET' | 'INFRASTRUCTURE';
  description?: string;
  valuation: number;
  totalQuantity: number;
  ownerId: string;
}

export interface BackendUpdateAssetRequest {
  name?: string;
  assetType?: 'REAL_ESTATE' | 'COMMODITY' | 'EQUITY' | 'DEBT' | 'DIGITAL_ASSET' | 'INFRASTRUCTURE';
  description?: string;
  valuation?: number;
  totalQuantity?: number;
  availableQuantity?: number;
  status?: 'DRAFT' | 'VERIFIED' | 'ACTIVE' | 'FROZEN' | 'RETIRED';
}
