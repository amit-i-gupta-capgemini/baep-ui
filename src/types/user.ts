export type UserRole =
  | 'Admin'
  | 'Trader'
  | 'Manager'
  | 'Auditor'
  | 'ADMIN'
  | 'INVESTOR'
  | 'ISSUER'
  | 'VERIFIER';

export type UserStatus =
  | 'Active'
  | 'Inactive'
  | 'ACTIVE'
  | 'INACTIVE'
  | 'PENDING_KYC'
  | 'SUSPENDED';

export interface User {
  id: string;
  name: string;
  username?: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  walletAddress: string;
  phoneNumber?: string;
  kycVerified?: boolean;
  createdDate: string;
  avatar?: string;
}

export type CreateUserInput = Omit<User, 'id' | 'createdDate'>;
export type UpdateUserInput = Partial<Omit<User, 'id' | 'createdDate'>>;

// Backend Schema Types
export interface BackendUserResponse {
  id: string;
  username: string;
  email: string;
  fullName: string;
  phoneNumber?: string;
  role: 'INVESTOR' | 'ISSUER' | 'ADMIN' | 'VERIFIER';
  status: 'ACTIVE' | 'INACTIVE' | 'PENDING_KYC' | 'SUSPENDED';
  kycVerified?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BackendCreateUserRequest {
  username: string;
  email: string;
  password?: string;
  fullName: string;
  phoneNumber?: string;
  role: 'INVESTOR' | 'ISSUER' | 'ADMIN' | 'VERIFIER';
}

export interface BackendUpdateUserRequest {
  fullName?: string;
  phoneNumber?: string;
  role?: 'INVESTOR' | 'ISSUER' | 'ADMIN' | 'VERIFIER';
  status?: 'ACTIVE' | 'INACTIVE' | 'PENDING_KYC' | 'SUSPENDED';
  kycVerified?: boolean;
}
