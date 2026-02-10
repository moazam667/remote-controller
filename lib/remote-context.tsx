'use client';

import { createContext, useContext, useState, ReactNode, useEffect } from 'react';

export interface TVDevice {
  id: string;
  name: string;
  ip: string;
  model: string;
  lastConnected: string;
  isConnected: boolean;
  isPoweredOn?: boolean;
  volume?: number;
  brightness?: number;
  currentApp?: string;
  signalStrength?: number;
}

interface DeviceStatus {
  [key: string]: {
    isPoweredOn: boolean;
    volume: number;
    brightness: number;
    currentApp: string;
    signalStrength: number;
    lastUpdated: number;
  };
}

interface RemoteContextType {
  pairedDevices: TVDevice[];
  selectedDevice: TVDevice | null;
  deviceStatus: DeviceStatus;
  loading: boolean;
  error: string | null;
  
  // Device management
  setPairedDevices: (devices: TVDevice[]) => void;
  addDevice: (device: TVDevice) => void;
  removeDevice: (ip: string) => void;
  setSelectedDevice: (device: TVDevice | null) => void;
  
  // Status management
  updateDeviceStatus: (ip: string, status: any) => void;
  refreshDeviceStatus: (ip: string) => Promise<void>;
}

const RemoteContext = createContext<RemoteContextType | undefined>(undefined);

// Load from localStorage
const loadPairedDevices = (): TVDevice[] => {
  if (typeof window === 'undefined') return [];
  const stored = localStorage.getItem('paired-devices');
  return stored ? JSON.parse(stored) : [];
};

// Save to localStorage
const savePairedDevices = (devices: TVDevice[]) => {
  if (typeof window === 'undefined') return;
  localStorage.setItem('paired-devices', JSON.stringify(devices));
};

export function RemoteProvider({ children }: { children: ReactNode }) {
  const [pairedDevices, setPairedDevicesState] = useState<TVDevice[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<TVDevice | null>(null);
  const [deviceStatus, setDeviceStatus] = useState<DeviceStatus>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load paired devices on mount
  useEffect(() => {
    const stored = loadPairedDevices();
    setPairedDevicesState(stored);
  }, []);

  const setPairedDevices = (devices: TVDevice[]) => {
    setPairedDevicesState(devices);
    savePairedDevices(devices);
  };

  const addDevice = (device: TVDevice) => {
    const updated = [...pairedDevices, device];
    setPairedDevices(updated);
  };

  const removeDevice = (ip: string) => {
    const updated = pairedDevices.filter(d => d.ip !== ip);
    setPairedDevices(updated);
    if (selectedDevice?.ip === ip) {
      setSelectedDevice(null);
    }
  };

  const updateDeviceStatus = (ip: string, status: any) => {
    setDeviceStatus(prev => ({
      ...prev,
      [ip]: {
        ...status,
        lastUpdated: Date.now(),
      },
    }));
  };

  const refreshDeviceStatus = async (ip: string) => {
    // Status is updated by components calling this
    // The ADB simulator updates state in real-time
  };

  return (
    <RemoteContext.Provider
      value={{
        pairedDevices,
        selectedDevice,
        deviceStatus,
        loading,
        error,
        setPairedDevices,
        addDevice,
        removeDevice,
        setSelectedDevice,
        updateDeviceStatus,
        refreshDeviceStatus,
      }}
    >
      {children}
    </RemoteContext.Provider>
  );
}

export function useRemoteContext() {
  const context = useContext(RemoteContext);
  if (context === undefined) {
    throw new Error('useRemoteContext must be used within RemoteProvider');
  }
  return context;
}
