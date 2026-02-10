'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { TVDevice } from '@/lib/remote-context';
import { Wifi, WifiOff, Plus, Trash2, Loader } from 'lucide-react';
import * as ADB from '@/lib/adb-simulator';

interface DevicePairingProps {
  pairedDevices: TVDevice[];
  onSelectDevice: (device: TVDevice) => void;
  onUpdateDevices: (devices: TVDevice[]) => void;
}

export default function DevicePairing({
  pairedDevices,
  onSelectDevice,
  onUpdateDevices,
}: DevicePairingProps) {
  const [discoveredDevices, setDiscoveredDevices] = useState<TVDevice[]>([]);
  const [scanning, setScanning] = useState(false);
  const [scanDone, setScanDone] = useState(false);
  const [newDeviceIP, setNewDeviceIP] = useState('');
  const [newDeviceName, setNewDeviceName] = useState('');
  const [manualMode, setManualMode] = useState(false);

  const handleScanNetwork = async () => {
    console.log('[v0] UI: Starting network scan...');
    setScanning(true);
    setScanDone(false);
    setDiscoveredDevices([]);

    try {
      const devices = await ADB.discoverDevices();
      console.log('[v0] UI: Found', devices.length, 'devices');

      const pairedIPs = pairedDevices.map(d => d.ip);
      const filteredDevices = devices
        .filter(d => !pairedIPs.includes(d.ip))
        .map(device => ({
          id: device.id,
          name: device.name,
          ip: device.ip,
          model: device.model,
          lastConnected: new Date().toISOString(),
          isConnected: device.isOnline,
        }));

      setDiscoveredDevices(filteredDevices);
    } catch (error) {
      console.error('[v0] UI: Discovery error:', error);
    } finally {
      setScanning(false);
      setScanDone(true);
    }
  };

  const handlePairDevice = (device: TVDevice) => {
    const updated = device.id.startsWith('manual-')
      ? [device, ...pairedDevices]
      : [...pairedDevices, device];
    onUpdateDevices(updated);
    setTimeout(() => onSelectDevice(device), 300);
  };

  const handleAddManualDevice = () => {
    if (newDeviceIP && newDeviceName) {
      ADB.registerDevice(newDeviceIP, newDeviceName, 'Custom Device');
      const newDevice: TVDevice = {
        id: `manual-${Date.now()}`,
        name: newDeviceName,
        ip: newDeviceIP,
        model: 'Custom Device',
        lastConnected: new Date().toISOString(),
        isConnected: true,
      };
      handlePairDevice(newDevice);
      setNewDeviceIP('');
      setNewDeviceName('');
      setManualMode(false);
    }
  };

  const handleRemoveDevice = (id: string) => {
    onUpdateDevices(pairedDevices.filter(d => d.id !== id));
  };

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8 sm:mb-12">
          <h1 className="text-3xl sm:text-4xl font-bold mb-2 text-balance">
            Android TV Remote Control
          </h1>
          <p className="text-muted-foreground text-base sm:text-lg">
            Discover and pair with TVs on your local network
          </p>
        </div>

        {/* Paired Devices Section */}
        {pairedDevices.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Wifi className="w-5 h-5 text-primary" />
              Paired Devices
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {pairedDevices.map(device => (
                <Card
                  key={device.id}
                  className="p-4 border-border/50 hover:border-primary/50 transition-all cursor-pointer group"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">
                        {device.name}
                      </h3>
                      <p className="text-sm text-muted-foreground">{device.ip}</p>
                    </div>
                    <button
                      onClick={() => handleRemoveDevice(device.id)}
                      className="p-2 hover:bg-destructive/10 rounded-lg transition-colors"
                      aria-label="Remove device"
                    >
                      <Trash2 className="w-4 h-4 text-destructive/70 hover:text-destructive" />
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground mb-4">{device.model}</p>
                  <Button
                    onClick={() => onSelectDevice(device)}
                    className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                  >
                    Control
                  </Button>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Network Scan Section */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Wifi className="w-5 h-5 text-accent" />
            Available Devices
          </h2>

          {!manualMode ? (
            <>
              <Button
                onClick={handleScanNetwork}
                disabled={scanning}
                className="w-full mb-6 bg-accent hover:bg-accent/90 text-accent-foreground h-12 text-base font-semibold"
              >
                {scanning ? 'Scanning Network...' : 'Scan for TVs'}
              </Button>

              {scanDone && discoveredDevices.length === 0 && (
                <p className="text-sm text-muted-foreground mb-6 p-4 rounded-lg bg-muted/30 border border-border/30">
                  No devices found. Ensure ADB is installed on this machine and run <code className="text-xs bg-muted px-1 rounded">adb connect &lt;TV_IP&gt;:5555</code>, then scan again. Or add your TV manually by IP below.
                </p>
              )}
              {discoveredDevices.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                  {discoveredDevices.map(device => (
                    <Card
                      key={device.id}
                      className="p-4 border-border/30 hover:border-accent/50 transition-all"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="font-semibold text-foreground">
                            {device.name}
                          </h3>
                          <p className="text-sm text-muted-foreground">{device.ip}</p>
                        </div>
                        <div className="flex items-center gap-1">
                          {device.isConnected ? (
                            <Wifi className="w-4 h-4 text-green-400" />
                          ) : (
                            <WifiOff className="w-4 h-4 text-muted-foreground" />
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground mb-4">{device.model}</p>
                      {pairedDevices.some(p => p.id === device.id) ? (
                        <Button
                          onClick={() => onSelectDevice(device)}
                          variant="outline"
                          className="w-full border-primary/50"
                        >
                          Already Paired
                        </Button>
                      ) : (
                        <Button
                          onClick={() => handlePairDevice(device)}
                          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                        >
                          Pair Device
                        </Button>
                      )}
                    </Card>
                  ))}
                </div>
              )}

              <button
                onClick={() => setManualMode(true)}
                className="text-sm text-primary hover:text-primary/80 transition-colors"
              >
                Can't find your TV? Add manually
              </button>
            </>
          ) : (
            <Card className="p-6 border-border/30">
              <h3 className="font-semibold mb-4 text-foreground">Add Device Manually</h3>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground block mb-2">
                    Device Name
                  </label>
                  <Input
                    placeholder="e.g., Living Room TV"
                    value={newDeviceName}
                    onChange={e => setNewDeviceName(e.target.value)}
                    className="bg-input border-border/30"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground block mb-2">
                    IP Address
                  </label>
                  <Input
                    placeholder="e.g., 192.168.1.100"
                    value={newDeviceIP}
                    onChange={e => setNewDeviceIP(e.target.value)}
                    className="bg-input border-border/30"
                  />
                </div>
                <div className="flex gap-2 pt-2">
                  <Button
                    onClick={handleAddManualDevice}
                    className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground"
                  >
                    Add Device
                  </Button>
                  <Button
                    onClick={() => setManualMode(false)}
                    variant="outline"
                    className="flex-1 border-border/30"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </Card>
          )}
        </div>

        {/* Info Section */}
        <Card className="p-4 bg-card/50 border-border/20">
          <h3 className="font-semibold text-foreground mb-2 text-sm">
            Network Requirements
          </h3>
          <ul className="text-xs text-muted-foreground space-y-1">
            <li>• Your phone/tablet must be on the same WiFi network as your TV</li>
            <li>• TVs must have remote control apps or network protocols enabled</li>
            <li>• For optimal performance, keep devices within range</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
