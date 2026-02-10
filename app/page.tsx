'use client';

import { useState } from 'react';
import DevicePairing from '@/components/device-pairing';
import RemoteControl from '@/components/remote-control';
import ConnectionStatus from '@/components/connection-status';
import { useRemoteContext } from '@/lib/remote-context';

export default function Home() {
  const { pairedDevices, selectedDevice, setPairedDevices, setSelectedDevice } = useRemoteContext();

  return (
    <main className="min-h-screen bg-gradient-to-b from-background via-background to-card/50 text-foreground">
      <ConnectionStatus selectedDevice={selectedDevice} />
      
      {!selectedDevice ? (
        <DevicePairing
          pairedDevices={pairedDevices}
          onSelectDevice={setSelectedDevice}
          onUpdateDevices={setPairedDevices}
        />
      ) : (
        <RemoteControl
          device={selectedDevice}
          onBack={() => setSelectedDevice(null)}
        />
      )}
    </main>
  );
}
