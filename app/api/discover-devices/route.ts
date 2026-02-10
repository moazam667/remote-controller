import { NextResponse } from 'next/server';
import { discoverAdbDevices } from '@/lib/adb-server';

/**
 * GET /api/discover-devices
 * Runs "adb devices" on the server and returns the list.
 * ADB must be installed on the machine running Next.js.
 */
export async function GET() {
  try {
    const devices = await discoverAdbDevices();
    return NextResponse.json(devices);
  } catch (error) {
    console.error('[API] discover-devices error:', error);
    return NextResponse.json([], { status: 200 });
  }
}
