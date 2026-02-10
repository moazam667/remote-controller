/**
 * Remote Control Utilities
 * Helper functions for remote control operations
 */

export type RemoteKey =
  | 'power_on'
  | 'power_off'
  | 'volume_up'
  | 'volume_down'
  | 'brightness_up'
  | 'brightness_down'
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'select'
  | 'home'
  | 'back'
  | 'settings'
  | 'play'
  | 'pause'
  | 'stop'
  | 'next'
  | 'previous'
  | 'youtube'
  | 'netflix'
  | 'prime'
  | 'menu';

/**
 * Get human-readable label for a remote key
 */
export function getKeyLabel(key: RemoteKey): string {
  const labels: Record<RemoteKey, string> = {
    power_on: 'Power On',
    power_off: 'Power Off',
    volume_up: 'Volume Up',
    volume_down: 'Volume Down',
    brightness_up: 'Brightness Up',
    brightness_down: 'Brightness Down',
    up: 'Up',
    down: 'Down',
    left: 'Left',
    right: 'Right',
    select: 'Select',
    home: 'Home',
    back: 'Back',
    settings: 'Settings',
    play: 'Play',
    pause: 'Pause',
    stop: 'Stop',
    next: 'Next',
    previous: 'Previous',
    youtube: 'YouTube',
    netflix: 'Netflix',
    prime: 'Prime Video',
    menu: 'Menu',
  };
  return labels[key] || key;
}

/**
 * Get keyboard shortcut for a remote key
 */
export function getKeyboardShortcut(key: RemoteKey): string | null {
  const shortcuts: Partial<Record<RemoteKey, string>> = {
    power_on: 'P',
    power_off: 'P',
    volume_up: '↑',
    volume_down: '↓',
    up: 'W',
    down: 'S',
    left: 'A',
    right: 'D',
    select: 'Enter',
    home: 'H',
    back: 'Esc',
    play: 'Space',
    pause: 'Space',
  };
  return shortcuts[key] || null;
}

/**
 * Validate IP address format
 */
export function isValidIPAddress(ip: string): boolean {
  const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/;
  if (!ipRegex.test(ip)) return false;

  const parts = ip.split('.');
  return parts.every(part => {
    const num = parseInt(part, 10);
    return num >= 0 && num <= 255;
  });
}

/**
 * Validate device name
 */
export function isValidDeviceName(name: string): boolean {
  return name.length >= 1 && name.length <= 50 && !/[<>:"/\\|?*]/.test(name);
}

/**
 * Format connection time
 */
export function formatConnectionTime(isoString: string): string {
  const date = new Date(isoString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSecs < 60) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString();
}

/**
 * Generate unique device ID
 */
export function generateDeviceId(): string {
  return `device-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Calculate signal strength based on response time
 */
export function calculateSignalStrength(responseTimeMs: number): number {
  // Response time to signal strength mapping
  // 0-50ms = 100%, 50-100ms = 80%, 100-200ms = 60%, 200-300ms = 40%, 300+ms = 20%
  if (responseTimeMs < 50) return 100;
  if (responseTimeMs < 100) return 80;
  if (responseTimeMs < 200) return 60;
  if (responseTimeMs < 300) return 40;
  return 20;
}

/**
 * Get connection quality description
 */
export function getConnectionQuality(signalStrength: number): string {
  if (signalStrength >= 80) return 'Excellent';
  if (signalStrength >= 60) return 'Good';
  if (signalStrength >= 40) return 'Fair';
  return 'Poor';
}

/**
 * Debounce function for rapid commands
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;

  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      timeout = null;
      func(...args);
    };

    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/**
 * Throttle function for continuous commands
 */
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean;

  return function (...args: Parameters<T>) {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

/**
 * Format bytes to human readable size
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

/**
 * Retry logic for failed commands
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 100
): Promise<T> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      const delay = baseDelay * Math.pow(2, i);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  throw new Error('Max retries exceeded');
}

/**
 * Check if device IP is on same subnet
 */
export function isOnSameSubnet(ip1: string, ip2: string, subnet: string = '255.255.255.0'): boolean {
  const parts1 = ip1.split('.').map(Number);
  const parts2 = ip2.split('.').map(Number);
  const subnetParts = subnet.split('.').map(Number);

  for (let i = 0; i < 4; i++) {
    if ((parts1[i] & subnetParts[i]) !== (parts2[i] & subnetParts[i])) {
      return false;
    }
  }
  return true;
}

/**
 * Generate mock network response for testing
 */
export function generateMockResponse(success: boolean = true) {
  return {
    success,
    timestamp: new Date().toISOString(),
    executionTime: Math.random() * 200 + 50,
    statusCode: success ? 200 : 503,
  };
}
