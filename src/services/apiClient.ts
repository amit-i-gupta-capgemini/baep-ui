export const TOKEN_STORAGE_KEY = 'baep_auth_token';

export interface ApiResponse<T> {
  data: T | null;
  success: boolean;
  error: Array<{ message: string; code?: string; field?: string }> | null;
}

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // fallback
  }
}

export class ApiError extends Error {
  code?: string;
  field?: string;
  errors?: Array<{ message: string; code?: string; field?: string }>;

  constructor(message: string, errors?: Array<{ message: string; code?: string; field?: string }>) {
    super(message);
    this.name = 'ApiError';
    this.errors = errors;
    if (errors && errors.length > 0) {
      this.code = errors[0].code;
      this.field = errors[0].field;
    }
  }
}

/**
 * Perform HTTP request to the backend API (/api/v1)
 */
export async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(options.headers || {});

  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  // Use relative endpoint so Vite proxy forwards to http://localhost:8080
  const url = endpoint.startsWith('/') ? endpoint : `/api/v1/${endpoint}`;

  const response = await fetch(url, {
    ...options,
    headers,
  });

  let json: ApiResponse<T> | null = null;
  try {
    json = await response.json();
  } catch {
    // Response had no JSON body (e.g. 204 No Content or void response)
    if (response.ok) {
      return {} as T;
    }
  }

  if (!response.ok || (json && json.success === false)) {
    const errorMsg =
      json?.error && json.error.length > 0
        ? json.error.map((e) => e.message).join(', ')
        : `Request failed with status ${response.status}`;

    throw new ApiError(errorMsg, json?.error || undefined);
  }

  return json?.data as T;
}
