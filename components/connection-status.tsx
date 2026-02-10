'use client';

import { TVDevice, useRemoteContext } from '@/lib/remote-context';
import { Wifi, WifiOff, Signal } from 'lucide-react';

interface ConnectionStatusProps {
  selectedDevice: TVDevice | null;
}

export default function ConnectionStatus({ selectedDevice }: ConnectionStatusProps) {
  const { deviceStatus } = useRemoteContext();
  const status = selectedDevice ? deviceStatus[selectedDevice.ip] : null;
  const signalStrength = status?.signalStrength ?? selectedDevice?.signalStrength ?? 0;
  const isConnected = signalStrength > 0 || (selectedDevice?.isConnected ?? false);
  const signalBars = Math.min(4, Math.ceil((signalStrength / 100) * 4));

  if (!selectedDevice) {
    return (
      <div className="fixed top-0 left-0 right-0 bg-background/95 border-b border-border/30 backdrop-blur-sm z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm">
            <WifiOff className="w-4 h-4 text-muted-foreground" />
            <span className="text-muted-foreground">No device selected</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed top-0 left-0 right-0 bg-background/95 border-b border-border/30 backdrop-blur-sm z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {isConnected ? (
              <Wifi className="w-4 h-4 text-green-400 animate-pulse" />
            ) : (
              <WifiOff className="w-4 h-4 text-destructive" />
            )}
            <div className="flex flex-col">
              <span className="text-sm font-medium text-foreground">
                {selectedDevice.name}
              </span>
              <span className="text-xs text-muted-foreground">
                {isConnected ? 'Connected' : 'Disconnected'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex gap-1">
              {[1, 2, 3, 4].map(i => (
                <div
                  key={i}
                  className={`w-1 rounded-sm transition-all ${
                    i <= signalBars ? 'h-3 bg-green-400' : 'h-2 bg-border/30'
                  }`}
                />
              ))}
            </div>
            <Signal className="w-4 h-4 text-muted-foreground" />
          </div>
        </div>
      </div>
    </div>
  );
}
