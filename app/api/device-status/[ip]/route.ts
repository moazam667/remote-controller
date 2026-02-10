import { NextRequest, NextResponse } from 'next/server';
import { adbShell } from '@/lib/adb-server';

/**
 * GET /api/device-status/[ip]
 * Checks if device is reachable via ADB and returns basic status.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ ip: string }> }
) {
  const { ip } = await params;
  if (!ip) {
    return NextResponse.json({ isOnline: false, volume: 0, brightness: 0, signalStrength: 0 }, { status: 400 });
  }
  try {
    const result = await adbShell(ip, 'getprop ro.build.id');
    if (!result.success) {
      return NextResponse.json({
        isOnline: false,
        isPoweredOn: false,
        volume: 0,
        brightness: 0,
        signalStrength: 0,
      });
    }
    const appResult = await adbShell(ip, 'dumpsys window windows | grep mCurrentFocus');
    const currentApp = appResult.output?.match(/([a-zA-Z0-9.]+)/)?.[1] || undefined;
    return NextResponse.json({
      isOnline: true,
      isPoweredOn: true,
      volume: 50,
      brightness: 75,
      currentApp,
      signalStrength: 85,
    });
  } catch {
    return NextResponse.json({
      isOnline: false,
      isPoweredOn: false,
      volume: 0,
      brightness: 0,
      signalStrength: 0,
    });
  }
}
