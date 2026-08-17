export type DataMode = 'json' | 'server';

const MODE_STORAGE_KEY = 'baep_data_mode';

/**
 * Get current active data mode.
 * Checks localStorage first (if user switched in UI), then Vite environment variable.
 */
export function getDataMode(): DataMode {
  try {
    const stored = localStorage.getItem(MODE_STORAGE_KEY) as DataMode | null;
    if (stored === 'json' || stored === 'server') {
      return stored;
    }
  } catch {
    // fallback
  }

  // Check Vite mode from env
  const envMode = import.meta.env.VITE_DATA_MODE;
  if (envMode === 'server') {
    return 'server';
  }
  return 'json';
}

/**
 * Switch data mode between 'json' and 'server' at runtime.
 */
export function setDataMode(mode: DataMode): void {
  try {
    localStorage.setItem(MODE_STORAGE_KEY, mode);
  } catch {
    // fallback
  }
  window.dispatchEvent(new CustomEvent('baep_mode_change', { detail: { mode } }));
}

/**
 * Check if running in backend server mode.
 */
export function isServerMode(): boolean {
  return getDataMode() === 'server';
}
