import { NextRequest, NextResponse } from 'next/server';
import { adbShell, getAdbCommandForUi } from '@/lib/adb-server';

/**
 * POST /api/send-command
 * Body: { deviceIP: string, command: string, options?: { value?: number, app?: string } }
 * Runs the corresponding adb shell command on the device.
 */
export async function POST(request: NextRequest) {
  const start = Date.now();
  try {
    const body = await request.json();
    const { deviceIP, command, options } = body as {
      deviceIP?: string;
      command?: string;
      options?: { value?: number; app?: string };
    };
    if (!deviceIP || !command) {
      return NextResponse.json(
        { success: false, message: 'deviceIP and command required', executionTime: Date.now() - start },
        { status: 400 }
      );
    }
    const adbCommand = getAdbCommandForUi(command, options);
    if (!adbCommand) {
      return NextResponse.json({
        success: false,
        message: `Unknown command: ${command}`,
        executionTime: Date.now() - start,
      });
    }
    const result = await adbShell(deviceIP, adbCommand);
    return NextResponse.json({
      success: result.success,
      message: result.success ? `Command "${command}" executed` : result.error,
      executionTime: Date.now() - start,
      deviceState: result.success ? { lastCommand: command } : undefined,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { success: false, message, executionTime: Date.now() - start },
      { status: 500 }
    );
  }
}
