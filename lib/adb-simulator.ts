'use client';

/**
 * Frontend-Only ADB Simulator
 * Device state stored in browser memory. Discovery is dynamic:
 * - In browser: no real network scan (browser cannot do raw UDP/TCP).
 * - For real same-WiFi discovery (Android TV / LED devices): use a backend
 *   that scans the LAN (e.g. ADB port 5555, mDNS, or subnet ping) and
 *   returns devices; set NEXT_PUBLIC_DISCOVERY_API to that backend URL.
 */

export interface TVDeviceState {
  id: string;
  ip: string;
  name: string;
  model: string;
  isOnline: boolean;
  isPoweredOn: boolean;
  volume: number;
  brightness: number;
  currentApp?: string;
  signalStrength: number;
  battery?: number;
  resolution?: string;
  androidVersion?: string;
}

// Dynamic device state storage (no static list)
const deviceStates = new Map<string, TVDeviceState>();

function getOrCreateDeviceState(ip: string, name = 'Android TV', model = 'Unknown'): TVDeviceState {
  let state = deviceStates.get(ip);
  if (!state) {
    state = {
      id: `device-${ip.replace(/\./g, '-')}`,
      ip,
      name,
      model,
      isOnline: true,
      isPoweredOn: true,
      volume: 50,
      brightness: 75,
      signalStrength: 80,
    };
    deviceStates.set(ip, state);
  }
  return state;
}

/** Discovery: same Next.js app (no separate server). Override with NEXT_PUBLIC_DISCOVERY_API if needed. */
const DEFAULT_DISCOVERY_API = '/api/discover-devices';

/**
 * Discover devices on the same WiFi.
 * - Calls discovery API (default: http://localhost:3001/api/discover-devices).
 * - With Next.js: this calls the same app’s /api/discover-devices (runs adb on the server).
 * - Override with NEXT_PUBLIC_DISCOVERY_API to use another backend (e.g. Express on port 3001).
 */
export async function discoverDevices(): Promise<TVDeviceState[]> {
  const api = process.env.NEXT_PUBLIC_DISCOVERY_API ?? DEFAULT_DISCOVERY_API;
  try {
    const res = await fetch(api);
    if (!res.ok) return [];
    const data = await res.json();
    const list = Array.isArray(data?.devices) ? data.devices : Array.isArray(data) ? data : [];
    return list.map((d: { ip: string; name?: string; model?: string }) => ({
      ...getOrCreateDeviceState(d.ip, d.name ?? 'Android TV', d.model ?? 'Unknown'),
      isOnline: true,
    }));
  } catch {
    return [];
  }
}

/**
 * Get current device state (only registered devices; no auto-creation)
 */
export function getDeviceState(ip: string): TVDeviceState | null {
  return deviceStates.get(ip) ?? null;
}

/**
 * Register a device so commands and status work (e.g. after manual add or pairing)
 */
export function registerDevice(ip: string, name?: string, model?: string): TVDeviceState {
  const state = getOrCreateDeviceState(ip, name ?? 'Android TV', model ?? 'Unknown');
  return state;
}

/**
 * Execute ADB command on device
 */
export async function executeCommand(
  ip: string,
  command: string,
  params?: Record<string, any>
): Promise<{ success: boolean; message: string; executionTime: number; state?: TVDeviceState }> {
  let device = getDeviceState(ip);
  if (!device) {
    device = getOrCreateDeviceState(ip);
  }

  if (!device.isOnline) {
    return {
      success: false,
      message: 'Device is offline',
      executionTime: 0,
    };
  }

  // Simulate command execution time
  const executionTime = Math.random() * 300 + 100;
  await new Promise(resolve => setTimeout(resolve, executionTime));

  console.log('[v0] ADB Simulator: Executing command on', ip, ':', command, params);

  // Process different commands
  switch (command) {
    case 'power_toggle':
    case 'power_on':
    case 'power_off': {
      const isOn = command === 'power_on' ? true : command === 'power_off' ? false : !device.isPoweredOn;
      device.isPoweredOn = isOn;
      return {
        success: true,
        message: `TV ${isOn ? 'powered on' : 'powered off'}`,
        executionTime: Math.round(executionTime),
        state: { ...device },
      };
    }

    case 'volume_up': {
      device.volume = Math.min(100, device.volume + 5);
      return {
        success: true,
        message: `Volume set to ${device.volume}%`,
        executionTime: Math.round(executionTime),
        state: { ...device },
      };
    }

    case 'volume_down': {
      device.volume = Math.max(0, device.volume - 5);
      return {
        success: true,
        message: `Volume set to ${device.volume}%`,
        executionTime: Math.round(executionTime),
        state: { ...device },
      };
    }

    case 'volume_set': {
      const volume = Math.max(0, Math.min(100, params?.value || 50));
      device.volume = volume;
      return {
        success: true,
        message: `Volume set to ${volume}%`,
        executionTime: Math.round(executionTime),
        state: { ...device },
      };
    }

    case 'brightness_set': {
      const brightness = Math.max(0, Math.min(100, params?.value || 50));
      device.brightness = brightness;
      return {
        success: true,
        message: `Brightness set to ${brightness}%`,
        executionTime: Math.round(executionTime),
        state: { ...device },
      };
    }

    case 'up':
    case 'down':
    case 'left':
    case 'right':
    case 'navigate_up':
    case 'navigate_down':
    case 'navigate_left':
    case 'navigate_right': {
      const direction = command === 'up' || command === 'navigate_up' ? 'up' : command === 'down' || command === 'navigate_down' ? 'down' : command === 'left' || command === 'navigate_left' ? 'left' : 'right';
      return {
        success: true,
        message: `Navigated ${direction}`,
        executionTime: Math.round(executionTime),
        state: { ...device },
      };
    }

    case 'select': {
      return {
        success: true,
        message: 'Selected',
        executionTime: Math.round(executionTime),
        state: { ...device },
      };
    }

    case 'home': {
      device.currentApp = 'Home';
      return {
        success: true,
        message: 'Navigated to home',
        executionTime: Math.round(executionTime),
        state: { ...device },
      };
    }

    case 'back': {
      return {
        success: true,
        message: 'Back button pressed',
        executionTime: Math.round(executionTime),
        state: { ...device },
      };
    }

    case 'launch_app': {
      const appName = params?.app || 'Unknown';
      device.currentApp = appName;
      return {
        success: true,
        message: `Launching ${appName}`,
        executionTime: Math.round(executionTime),
        state: { ...device },
      };
    }

    case 'media_play': {
      return {
        success: true,
        message: 'Playing media',
        executionTime: Math.round(executionTime),
        state: { ...device },
      };
    }

    case 'media_pause': {
      return {
        success: true,
        message: 'Pausing media',
        executionTime: Math.round(executionTime),
        state: { ...device },
      };
    }

    case 'media_next': {
      return {
        success: true,
        message: 'Next track',
        executionTime: Math.round(executionTime),
        state: { ...device },
      };
    }

    case 'media_previous': {
      return {
        success: true,
        message: 'Previous track',
        executionTime: Math.round(executionTime),
        state: { ...device },
      };
    }

    case 'text_input': {
      const text = params?.text || '';
      return {
        success: true,
        message: `Text input: "${text}"`,
        executionTime: Math.round(executionTime),
        state: { ...device },
      };
    }

    default:
      return {
        success: true,
        message: `Command ${command} executed`,
        executionTime: Math.round(executionTime),
        state: { ...device },
      };
  }
}

/**
 * Pair a device (frontend only - just stores connection)
 */
export function pairDevice(ip: string): { success: boolean; message: string; pairingCode: string } {
  const device = getDeviceState(ip);
  
  if (!device) {
    return {
      success: false,
      message: 'Device not found',
      pairingCode: '',
    };
  }

  const pairingCode = Math.random().toString(36).substring(2, 8).toUpperCase();
  console.log('[v0] ADB Simulator: Device paired -', ip, 'Code:', pairingCode);

  return {
    success: true,
    message: `Successfully paired with ${device.name}`,
    pairingCode,
  };
}

/**
 * Get all registered devices (e.g. from discovery or manual add)
 */
export function getAllDiscoverableDevices(): TVDeviceState[] {
  return Array.from(deviceStates.values());
}

/**
 * Simulate device coming online/offline
 */
export function simulateDeviceStatusChange(ip: string, isOnline: boolean): void {
  const device = getDeviceState(ip);
  if (device) {
    device.isOnline = isOnline;
    device.signalStrength = isOnline ? Math.random() * 40 + 60 : 0;
    console.log('[v0] ADB Simulator: Device', ip, isOnline ? 'came online' : 'went offline');
  }
}
