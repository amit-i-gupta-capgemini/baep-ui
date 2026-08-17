import initialUsersData from '../data/users.json';
import type {
  User,
  CreateUserInput,
  UpdateUserInput,
  BackendUserResponse,
  BackendCreateUserRequest,
  BackendUpdateUserRequest,
  UserRole,
  UserStatus,
} from '../types/user';
import { isServerMode } from '../config/apiConfig';
import { apiFetch } from './apiClient';

const LOCAL_STORAGE_KEY = 'baep_users_cache';

// Helper to format date like "Sep 20, 2023"
function formatDate(dateInput?: string | Date): string {
  const d = dateInput ? new Date(dateInput) : new Date();
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
}

// Generate fallback wallet address
function generateWalletAddress(): string {
  const chars = '0123456789abcdefABCDEF';
  let address = '0x';
  for (let i = 0; i < 30; i++) {
    address += chars[Math.floor(Math.random() * chars.length)];
  }
  return address;
}

// Generate username from email or name
function generateUsername(email: string, name: string): string {
  const emailPrefix = email.split('@')[0].replace(/[^a-zA-Z0-9]/g, '');
  if (emailPrefix && emailPrefix.length >= 3) {
    return emailPrefix.toLowerCase();
  }
  const cleanName = name.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  return cleanName.length >= 3 ? cleanName : `user_${Date.now().toString(36)}`;
}

// Role Mappings
export function mapRoleFromBackend(backendRole: string): UserRole {
  switch (backendRole?.toUpperCase()) {
    case 'ADMIN':
      return 'Admin';
    case 'INVESTOR':
      return 'Trader';
    case 'ISSUER':
      return 'Manager';
    case 'VERIFIER':
      return 'Auditor';
    default:
      return (backendRole as UserRole) || 'Trader';
  }
}

export function mapRoleToBackend(role: string): 'INVESTOR' | 'ISSUER' | 'ADMIN' | 'VERIFIER' {
  switch (role?.toLowerCase()) {
    case 'admin':
      return 'ADMIN';
    case 'trader':
    case 'investor':
      return 'INVESTOR';
    case 'manager':
    case 'issuer':
      return 'ISSUER';
    case 'auditor':
    case 'verifier':
      return 'VERIFIER';
    default:
      return 'INVESTOR';
  }
}

// Status Mappings
export function mapStatusFromBackend(backendStatus: string): UserStatus {
  switch (backendStatus?.toUpperCase()) {
    case 'ACTIVE':
    case 'PENDING_KYC':
      return 'Active';
    case 'INACTIVE':
    case 'SUSPENDED':
      return 'Inactive';
    default:
      return 'Active';
  }
}

export function mapStatusToBackend(status: string): 'ACTIVE' | 'INACTIVE' | 'PENDING_KYC' | 'SUSPENDED' {
  switch (status?.toLowerCase()) {
    case 'active':
      return 'ACTIVE';
    case 'inactive':
      return 'INACTIVE';
    default:
      return 'ACTIVE';
  }
}

// Transform backend user response to UI User model
function transformBackendUser(bUser: BackendUserResponse): User {
  return {
    id: bUser.id,
    name: bUser.fullName || bUser.username || 'Unnamed User',
    username: bUser.username,
    email: bUser.email,
    role: mapRoleFromBackend(bUser.role),
    status: mapStatusFromBackend(bUser.status),
    phoneNumber: bUser.phoneNumber,
    kycVerified: bUser.kycVerified,
    walletAddress: `0x${bUser.id.replace(/-/g, '').slice(0, 32)}`,
    createdDate: formatDate(bUser.createdAt),
    avatar: '',
  };
}

// Local cache helpers
function getCachedUsers(): User[] {
  try {
    const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (cached) {
      return JSON.parse(cached);
    }
  } catch {
    // fallback
  }
  return initialUsersData as User[];
}

function setCachedUsers(users: User[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(users));
  } catch {
    // fallback
  }
}

export const userService = {
  async getUsers(): Promise<User[]> {
    if (isServerMode()) {
      try {
        const data = await apiFetch<BackendUserResponse[]>('/api/v1/users');
        if (Array.isArray(data)) {
          return data.map(transformBackendUser);
        }
      } catch (err) {
        console.warn('Backend /api/v1/users error, falling back to local cache/json:', err);
      }
    }

    // JSON file mode or fallback
    try {
      const response = await fetch('/api/users');
      if (response.ok) {
        const data: User[] = await response.json();
        setCachedUsers(data);
        return data;
      }
    } catch {
      // API not reachable, fallback to cache/seed
    }
    return getCachedUsers();
  },

  async createUser(input: CreateUserInput): Promise<User> {
    if (isServerMode()) {
      const username = generateUsername(input.email, input.name);
      const requestBody: BackendCreateUserRequest = {
        username,
        email: input.email.trim(),
        password: 'password123',
        fullName: input.name.trim(),
        role: mapRoleToBackend(input.role),
        phoneNumber: '+919876543210',
      };

      const created = await apiFetch<BackendUserResponse>('/api/v1/users', {
        method: 'POST',
        body: JSON.stringify(requestBody),
      });

      return transformBackendUser(created);
    }

    // JSON file mode
    const newUser: User = {
      id: `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      name: input.name.trim(),
      email: input.email.trim(),
      role: input.role,
      status: input.status,
      walletAddress: input.walletAddress?.trim() || generateWalletAddress(),
      createdDate: formatDate(),
      avatar: input.avatar || '',
    };

    try {
      const response = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUser),
      });
      if (response.ok) {
        const created: User = await response.json();
        const current = getCachedUsers();
        setCachedUsers([created, ...current]);
        return created;
      }
    } catch {
      // API fallback
    }

    const current = getCachedUsers();
    const updated = [newUser, ...current];
    setCachedUsers(updated);
    return newUser;
  },

  async updateUser(id: string, input: UpdateUserInput): Promise<User> {
    if (isServerMode()) {
      const requestBody: BackendUpdateUserRequest = {
        fullName: input.name ? input.name.trim() : undefined,
        role: input.role ? mapRoleToBackend(input.role) : undefined,
        status: input.status ? mapStatusToBackend(input.status) : undefined,
      };

      const updated = await apiFetch<BackendUserResponse>(`/api/v1/users/${id}`, {
        method: 'PUT',
        body: JSON.stringify(requestBody),
      });

      return transformBackendUser(updated);
    }

    // JSON file mode
    try {
      const response = await fetch(`/api/users/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      if (response.ok) {
        const updated: User = await response.json();
        const current = getCachedUsers();
        const next = current.map((u) => (u.id === id ? updated : u));
        setCachedUsers(next);
        return updated;
      }
    } catch {
      // API fallback
    }

    const current = getCachedUsers();
    const target = current.find((u) => u.id === id);
    if (!target) {
      throw new Error(`User with ID ${id} not found`);
    }
    const updated: User = {
      ...target,
      ...input,
      name: input.name !== undefined ? input.name.trim() : target.name,
      email: input.email !== undefined ? input.email.trim() : target.email,
      walletAddress:
        input.walletAddress !== undefined ? input.walletAddress.trim() : target.walletAddress,
    };
    const next = current.map((u) => (u.id === id ? updated : u));
    setCachedUsers(next);
    return updated;
  },

  async deleteUser(id: string): Promise<boolean> {
    if (isServerMode()) {
      await apiFetch<void>(`/api/v1/users/${id}`, {
        method: 'DELETE',
      });
      return true;
    }

    // JSON file mode
    try {
      const response = await fetch(`/api/users/${id}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        const current = getCachedUsers();
        setCachedUsers(current.filter((u) => u.id !== id));
        return true;
      }
    } catch {
      // API fallback
    }

    const current = getCachedUsers();
    setCachedUsers(current.filter((u) => u.id !== id));
    return true;
  },

  async getCurrentUser(userId: string): Promise<User> {
    if (isServerMode()) {
      try {
        const data = await apiFetch<BackendUserResponse>(`/api/v1/users/me`, {
          headers: {
            'x-user-id': userId,
          },
        });
        return transformBackendUser(data);
      } catch (err) {
        console.warn('Backend /api/v1/users/me error, falling back to getUsers:', err);
      }
    }

    // JSON file mode
    try {
      const response = await fetch('/api/me', {
        method: 'GET',
        headers: {
          'x-user-id': userId,
          'Content-Type': 'application/json',
        },
      });
      if (response.ok) {
        const data: User = await response.json();
        return data;
      }
    } catch (err) {
      console.warn('Failed to fetch /api/me:', err);
    }

    // Fallback: find user in list
    const users = await this.getUsers();
    const user = users.find((u) => u.id === userId);
    if (!user) {
      throw new Error(`User with ID ${userId} not found`);
    }
    return user;
  },
};
