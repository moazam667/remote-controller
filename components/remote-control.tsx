'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { TVDevice, useRemoteContext } from '@/lib/remote-context';
import { sendRemoteCommand, getDeviceStatus } from '@/lib/remote-api';
import {
  Power,
  Volume2,
  Plus,
  Minus,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  Home,
  Settings,
  RotateCcw,
  Zap,
  Eye,
  Loader,
} from 'lucide-react';

interface RemoteControlProps {
  device: TVDevice;
  onBack: () => void;
}

export default function RemoteControl({ device, onBack }: RemoteControlProps) {
  const { updateDeviceStatus } = useRemoteContext();
  const [volume, setVolume] = useState(50);
  const [brightness, setBrightness] = useState(75);
  const [lastCommand, setLastCommand] = useState('');
  const [isOn, setIsOn] = useState(true);
  const [commandLoading, setCommandLoading] = useState(false);

  // Load device status on mount
  useEffect(() => {
    const loadStatus = async () => {
      const status = await getDeviceStatus(device.ip);
      setVolume(status.volume);
      setBrightness(status.brightness);
      setIsOn(status.isPoweredOn);
      updateDeviceStatus(device.ip, status);
      console.log('[v0] Remote: Loaded device status:', status);
    };
    loadStatus();
  }, [device.ip, updateDeviceStatus]);

  const sendCommand = async (command: string, params?: Record<string, any>, display?: string) => {
    console.log(`[v0] Remote: Sending ${command} to ${device.name}`, params);
    setCommandLoading(true);
    setLastCommand(display || command);
    
    try {
      const result = await sendRemoteCommand(device.ip, command, params);
      console.log('[v0] Remote: Command response:', result);
      
      if (result.success && result.deviceState) {
        updateDeviceStatus(device.ip, result.deviceState);
      }
    } catch (error) {
      console.error('[v0] Remote: Command error:', error);
    } finally {
      setCommandLoading(false);
      setTimeout(() => setLastCommand(''), 1500);
    }
  };

  const handlePower = async () => {
    const newState = !isOn;
    setIsOn(newState);
    await sendCommand(
      newState ? 'power_on' : 'power_off',
      undefined,
      newState ? 'Powering On' : 'Powering Off'
    );
  };

  const handleVolumeUp = async () => {
    const newVol = Math.min(100, volume + 5);
    setVolume(newVol);
    await sendCommand('volume_set', { value: newVol }, `Volume: ${newVol}%`);
  };

  const handleVolumeDown = async () => {
    const newVol = Math.max(0, volume - 5);
    setVolume(newVol);
    await sendCommand('volume_set', { value: newVol }, `Volume: ${newVol}%`);
  };

  const handleBrightnessChange = async (newBright: number) => {
    setBrightness(newBright);
    await sendCommand('brightness_set', { value: newBright }, `Brightness: ${newBright}%`);
  };

  const handleBrightnessDown = async () => {
    const newBright = Math.max(0, brightness - 5);
    setBrightness(newBright);
    await sendCommand('brightness_set', { value: newBright }, `Brightness: ${newBright}%`);
  };

  const handleBrightnessUp = async () => {
    const newBright = Math.min(100, brightness + 5);
    setBrightness(newBright);
    await sendCommand('brightness_set', { value: newBright }, `Brightness: ${newBright}%`);
  };

  const navigationButtons = [
    { icon: Home, label: 'Home', cmd: 'home' },
    { icon: Settings, label: 'Settings', cmd: 'settings' },
  ];

  return (
    <div className="min-h-screen p-4 sm:p-6">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 sm:mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
              {device.name}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">{device.ip}</p>
          </div>
          <Button
            onClick={onBack}
            variant="outline"
            className="border-border/30 text-foreground bg-transparent"
          >
            Back
          </Button>
        </div>

        {/* Command Feedback */}
        {lastCommand && (
          <Card className="p-4 mb-6 bg-primary/10 border-primary/30 text-primary text-center font-medium animate-pulse">
            {lastCommand}
          </Card>
        )}

        {/* Power Control */}
        <Card className="p-6 sm:p-8 border-border/30 mb-6">
          <div className="text-center">
            <button
              onClick={handlePower}
              className={`relative w-24 h-24 sm:w-32 sm:h-32 mx-auto flex items-center justify-center rounded-full transition-all duration-300 ${
                isOn
                  ? 'bg-gradient-to-br from-primary to-primary/70 shadow-lg shadow-primary/30 hover:shadow-primary/50'
                  : 'bg-card border-2 border-border/30 hover:border-border/50'
              }`}
              aria-label="Power button"
            >
              <Power
                className={`w-10 h-10 sm:w-14 sm:h-14 ${
                  isOn ? 'text-primary-foreground' : 'text-muted-foreground'
                }`}
              />
            </button>
            <p className="mt-4 text-sm font-medium text-foreground">
              {isOn ? 'TV is On' : 'TV is Off'}
            </p>
          </div>
        </Card>

        {/* Navigation Pad */}
        <Card className="p-6 sm:p-8 border-border/30 mb-6">
          <h3 className="text-lg font-semibold text-foreground mb-6 text-center">
            Navigation
          </h3>

          <div className="space-y-4">
            {/* D-Pad */}
            <div className="flex justify-center mb-8">
              <div className="grid grid-cols-3 gap-2 w-48">
                <div />
                <button
                  onClick={() => sendCommand('up', undefined, 'Up')}
                  className="col-start-2 bg-card border-2 border-primary/30 hover:border-primary/60 hover:bg-primary/10 text-foreground p-4 rounded-lg transition-all active:scale-95"
                  aria-label="Up"
                >
                  <ChevronUp className="w-6 h-6 mx-auto" />
                </button>
                <div />

                <button
                  onClick={() => sendCommand('left', undefined, 'Left')}
                  className="bg-card border-2 border-primary/30 hover:border-primary/60 hover:bg-primary/10 text-foreground p-4 rounded-lg transition-all active:scale-95"
                  aria-label="Left"
                >
                  <ChevronLeft className="w-6 h-6 mx-auto" />
                </button>
                <button
                  onClick={() => sendCommand('select', undefined, 'Select')}
                  className="bg-primary/20 border-2 border-primary/50 text-primary p-4 rounded-lg transition-all active:scale-95 font-semibold"
                  aria-label="Select"
                >
                  <Check className="w-6 h-6 mx-auto" />
                </button>
                <button
                  onClick={() => sendCommand('right', undefined, 'Right')}
                  className="bg-card border-2 border-primary/30 hover:border-primary/60 hover:bg-primary/10 text-foreground p-4 rounded-lg transition-all active:scale-95"
                  aria-label="Right"
                >
                  <ChevronRight className="w-6 h-6 mx-auto" />
                </button>

                <div />
                <button
                  onClick={() => sendCommand('down', undefined, 'Down')}
                  className="col-start-2 bg-card border-2 border-primary/30 hover:border-primary/60 hover:bg-primary/10 text-foreground p-4 rounded-lg transition-all active:scale-95"
                  aria-label="Down"
                >
                  <ChevronDown className="w-6 h-6 mx-auto" />
                </button>
                <div />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-3">
              {navigationButtons.map(btn => {
                const Icon = btn.icon;
                return (
                  <button
                    key={btn.cmd}
                    onClick={() => sendCommand(btn.cmd, undefined, btn.label)}
                    className="bg-card border-2 border-primary/30 hover:border-primary/60 hover:bg-primary/10 text-foreground p-4 rounded-lg transition-all active:scale-95 flex items-center justify-center gap-2 font-medium"
                    aria-label={btn.label}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-sm">{btn.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        {/* Volume & Brightness Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 mb-6">
          {/* Volume */}
          <Card className="p-6 border-border/30">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                <Volume2 className="w-5 h-5 text-primary" />
                Volume
              </h3>
              <span className="text-2xl font-bold text-primary">{volume}%</span>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleVolumeDown}
                className="p-3 bg-card border-2 border-primary/30 hover:border-primary/60 hover:bg-primary/10 text-foreground rounded-lg transition-all active:scale-95"
                aria-label="Decrease volume"
              >
                <Minus className="w-5 h-5" />
              </button>

              <div className="flex-1 h-2 bg-card border border-border/30 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary to-accent transition-all duration-300"
                  style={{ width: `${volume}%` }}
                />
              </div>

              <button
                onClick={handleVolumeUp}
                className="p-3 bg-card border-2 border-primary/30 hover:border-primary/60 hover:bg-primary/10 text-foreground rounded-lg transition-all active:scale-95"
                aria-label="Increase volume"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
          </Card>

          {/* Brightness */}
          <Card className="p-6 border-border/30">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                <Eye className="w-5 h-5 text-accent" />
                Brightness
              </h3>
              <span className="text-2xl font-bold text-accent">{brightness}%</span>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleBrightnessDown}
                className="p-3 bg-card border-2 border-accent/30 hover:border-accent/60 hover:bg-accent/10 text-foreground rounded-lg transition-all active:scale-95"
                aria-label="Decrease brightness"
              >
                <Minus className="w-5 h-5" />
              </button>

              <div className="flex-1 h-2 bg-card border border-border/30 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-accent/50 to-accent transition-all duration-300"
                  style={{ width: `${brightness}%` }}
                />
              </div>

              <button
                onClick={handleBrightnessUp}
                className="p-3 bg-card border-2 border-accent/30 hover:border-accent/60 hover:bg-accent/10 text-foreground rounded-lg transition-all active:scale-95"
                aria-label="Increase brightness"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card className="p-6 border-border/30">
          <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            <Zap className="w-5 h-5 text-accent" />
            Quick Actions
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { label: 'YouTube', cmd: 'launch_app', params: { app: 'YouTube' } },
              { label: 'Netflix', cmd: 'launch_app', params: { app: 'Netflix' } },
              { label: 'Prime', cmd: 'launch_app', params: { app: 'Prime Video' } },
              { label: 'Play', cmd: 'media_play' },
              { label: 'Pause', cmd: 'media_pause' },
              { label: 'Back', cmd: 'back' },
            ].map(({ label, cmd, params }) => (
              <button
                key={label}
                onClick={() => sendCommand(cmd, params, label)}
                className="bg-card border-2 border-border/30 hover:border-accent/50 hover:bg-accent/10 text-foreground p-3 sm:p-4 rounded-lg transition-all active:scale-95 font-medium text-sm"
              >
                {label}
              </button>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
