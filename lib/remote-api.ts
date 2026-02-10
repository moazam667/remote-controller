/**
 * Remote Control API Service
 *
 * - Discovery: calls same app’s /api/discover-devices (Next.js API route runs adb on server).
 * - Commands/status: if NEXT_PUBLIC_USE_REAL_ADB=true, calls /api/send-command and /api/device-status (real ADB).
 *   Otherwise uses in-memory simulator (no ADB, demo only).
 */

import * as ADB from './adb-simulator';

const USE_REAL_ADB = process.env.NEXT_PUBLIC_USE_REAL_ADB === 'true';

export interface RemoteCommand {
  type: string;
  payload?: Record<string, any>;
  deviceIP: string;
  timestamp: number;
}

export interface CommandResponse {
  success: boolean;
  message: string;
  executionTime: number;
  deviceState?: Record<string, any>;
}

/**
 * Send a command to a TV device.
 * If NEXT_PUBLIC_USE_REAL_ADB=true, calls Next.js /api/send-command (real ADB). Otherwise uses simulator.
 */
export async function sendRemoteCommand(
  deviceIP: string,
  command: string,
  options?: Record<string, any>
): Promise<CommandResponse> {
  console.log('[v0] API: Sending command to', deviceIP, ':', command, options);

  if (USE_REAL_ADB) {
    try {
      const res = await fetch('/api/send-command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceIP, command, options }),
      });
      const data = await res.json();
      return {
        success: data.success,
        message: data.message,
        executionTime: data.executionTime ?? 0,
        deviceState: data.deviceState,
      };
    } catch (err) {
      return {
        success: false,
        message: err instanceof Error ? err.message : 'Request failed',
        executionTime: 0,
      };
    }
  }

  const result = await ADB.executeCommand(deviceIP, command, options);
  return {
    success: result.success,
    message: result.message,
    executionTime: result.executionTime,
    deviceState: result.state ? {
      isPoweredOn: result.state.isPoweredOn,
      volume: result.state.volume,
      brightness: result.state.brightness,
      currentApp: result.state.currentApp,
    } : undefined,
  };
}

/**
 * Discover devices (frontend-only)
 */
export async function discoverDevices(): Promise<Array<{
  id: string;
  name: string;
  ip: string;
  model: string;
  isOnline: boolean;
}>> {
  console.log('[v0] API: Starting device discovery...');

  const devices = await ADB.discoverDevices();
  
  return devices.map(device => ({
    id: device.id,
    name: device.name,
    ip: device.ip,
    model: device.model,
    isOnline: device.isOnline,
  }));
}

/**
 * Pair with a TV device (frontend-only)
 */
export async function pairDevice(
  deviceIP: string,
  deviceName: string
): Promise<CommandResponse & { pairingCode?: string }> {
  console.log('[v0] API: Initiating pairing with', deviceIP);

  const result = ADB.pairDevice(deviceIP);
  
  return {
    success: result.success,
    message: result.message,
    executionTime: 100,
    pairingCode: result.pairingCode,
  };
}

/**
 * Get current device status.
 * If NEXT_PUBLIC_USE_REAL_ADB=true, calls Next.js /api/device-status/[ip]. Otherwise uses simulator.
 */
export async function getDeviceStatus(deviceIP: string): Promise<{
  isOnline: boolean;
  isPoweredOn: boolean;
  volume: number;
  brightness: number;
  currentApp?: string;
  signalStrength: number;
}> {
  console.log('[v0] API: Checking device status for', deviceIP);

  if (USE_REAL_ADB) {
    try {
      const res = await fetch(`/api/device-status/${encodeURIComponent(deviceIP)}`);
      const data = await res.json();
      return {
        isOnline: data.isOnline ?? false,
        isPoweredOn: data.isPoweredOn ?? false,
        volume: data.volume ?? 0,
        brightness: data.brightness ?? 0,
        currentApp: data.currentApp,
        signalStrength: data.signalStrength ?? 0,
      };
    } catch {
      return {
        isOnline: false,
        isPoweredOn: false,
        volume: 0,
        brightness: 0,
        signalStrength: 0,
      };
    }
  }

  const device = ADB.getDeviceState(deviceIP);
  if (!device) {
    return {
      isOnline: false,
      isPoweredOn: false,
      volume: 0,
      brightness: 0,
      signalStrength: 0,
    };
  }
  return {
    isOnline: device.isOnline,
    isPoweredOn: device.isPoweredOn,
    volume: device.volume,
    brightness: device.brightness,
    currentApp: device.currentApp,
    signalStrength: device.signalStrength,
  };
}

/**
 * Send keyboard input to TV (frontend-only)
 */
export async function sendTextInput(
  deviceIP: string,
  text: string
): Promise<CommandResponse> {
  console.log('[v0] API: Sending text input to', deviceIP, ':', text);

  const result = await ADB.executeCommand(deviceIP, 'text_input', { text });
  
  return {
    success: result.success,
    message: result.message,
    executionTime: result.executionTime,
  };
}

/**
 * Control media playback (frontend-only)
 */
export async function controlMedia(
  deviceIP: string,
  action: 'play' | 'pause' | 'stop' | 'next' | 'previous'
): Promise<CommandResponse> {
  console.log('[v0] API: Media control - action:', action, 'device:', deviceIP);

  const commandMap: Record<string, string> = {
    play: 'media_play',
    pause: 'media_pause',
    next: 'media_next',
    previous: 'media_previous',
    stop: 'media_pause',
  };

  const result = await ADB.executeCommand(deviceIP, commandMap[action]);
  
  return {
    success: result.success,
    message: result.message,
    executionTime: result.executionTime,
  };
}

/**
 * Launch app on TV (frontend-only)
 */
export async function launchApp(
  deviceIP: string,
  appName: string
): Promise<CommandResponse> {
  console.log('[v0] API: Launching app:', appName);

  const result = await ADB.executeCommand(deviceIP, 'launch_app', { app: appName });
  
  return {
    success: result.success,
    message: result.message,
    executionTime: result.executionTime,
  };
}
