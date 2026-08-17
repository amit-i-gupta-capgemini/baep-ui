import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { User, BackendUserResponse } from '../types/user';
import { userService, mapRoleFromBackend, mapStatusFromBackend } from '../services/userService';
import { isServerMode, getDataMode, setDataMode, type DataMode } from '../config/apiConfig';
import { apiFetch, setAuthToken } from '../services/apiClient';

const AUTH_STORAGE_KEY = 'baep_auth_user';

interface AuthResponseData {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: BackendUserResponse;
}

interface AuthContextType {
  currentUser: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  dataMode: DataMode;
  setMode: (mode: DataMode) => void;
  login: (email: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [dataMode, setDataModeState] = useState<DataMode>(getDataMode());

  // Listen to mode changes
  useEffect(() => {
    const handleModeChange = () => {
      setDataModeState(getDataMode());
    };
    window.addEventListener('baep_mode_change', handleModeChange);
    return () => window.removeEventListener('baep_mode_change', handleModeChange);
  }, []);

  const switchMode = (newMode: DataMode) => {
    setDataMode(newMode);
    setDataModeState(newMode);
  };

  useEffect(() => {
    try {
      const stored = localStorage.getItem(AUTH_STORAGE_KEY);
      if (stored) {
        setCurrentUser(JSON.parse(stored));
      }
    } catch {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = async (
    email: string,
    password?: string
  ): Promise<{ success: boolean; error?: string }> => {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail) {
      return { success: false, error: 'Please enter your email address' };
    }

    if (isServerMode()) {
      try {
        const responseData = await apiFetch<AuthResponseData>('/api/v1/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            usernameOrEmail: trimmedEmail,
            password: password || 'password123',
          }),
        });

        if (responseData && responseData.accessToken) {
          setAuthToken(responseData.accessToken);

          const bUser = responseData.user;
          const userObj: User = {
            id: bUser.id,
            name: bUser.fullName || bUser.username,
            username: bUser.username,
            email: bUser.email,
            role: mapRoleFromBackend(bUser.role),
            status: mapStatusFromBackend(bUser.status),
            phoneNumber: bUser.phoneNumber,
            kycVerified: bUser.kycVerified,
            walletAddress: `0x${bUser.id.replace(/-/g, '').slice(0, 32)}`,
            createdDate: new Date(bUser.createdAt).toLocaleDateString('en-US', {
              month: 'short',
              day: '2-digit',
              year: 'numeric',
            }),
            avatar: '',
          };

          setCurrentUser(userObj);
          localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(userObj));
          return { success: true };
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Invalid credentials or login failed';
        return {
          success: false,
          error: `${message}. (Note: Backend requires a registered user like amit.bharat@baep.in)`,
        };
      }
    }

    // JSON file mode
    try {
      const users = await userService.getUsers();
      const matched = users.find((u) => u.email.toLowerCase() === trimmedEmail);

      if (!matched) {
        return {
          success: false,
          error: `No user found registered with email "${email}". Please check and try again.`,
        };
      }

      if (matched.status === 'Inactive') {
        return {
          success: false,
          error: `Account for "${matched.name}" is currently Inactive. Please contact administrator.`,
        };
      }

      setCurrentUser(matched);
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(matched));
      return { success: true };
    } catch {
      return { success: false, error: 'Authentication service error. Please try again.' };
    }
  };

  const logout = () => {
    setCurrentUser(null);
    setAuthToken(null);
    localStorage.removeItem(AUTH_STORAGE_KEY);
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAuthenticated: !!currentUser,
        isLoading,
        dataMode,
        setMode: switchMode,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
