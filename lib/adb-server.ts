/**
 * ADB helpers for Next.js API routes (server-only).
 * Do not import this from client components — it uses Node.js child_process.
 */

import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export async function adbShell(deviceIP: string, command: string): Promise<{ success: boolean; output?: string; error?: string }> {
  try {
    await execAsync(`adb connect ${deviceIP}:5555`).catch(() => {});
    const { stdout } = await execAsync(`adb -s ${deviceIP}:5555 shell ${command}`);
    return { success: true, output: stdout };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: message };
  }
}

export async function discoverAdbDevices(): Promise<Array<{ id: string; ip: string; name: string; model: string; isOnline: boolean }>> {
  try {
    const { stdout } = await execAsync('adb devices');
    const lines = stdout.split('\n').filter((line) => line.includes('device') && !line.includes('List'));
    return lines
      .map((line) => {
        const [id, status] = line.split(/\s+/);
        const ip = (id || '').split(':')[0];
        return ip
          ? {
              id: id || ip,
              ip,
              name: `Android TV (${ip})`,
              model: 'Android TV',
              isOnline: (status || '').includes('device'),
            }
          : null;
      })
      .filter((d): d is NonNullable<typeof d> => d !== null);
  } catch {
    return [];
  }
}

const UI_TO_ADB: Record<string, string> = {
  power_on: 'input keyevent KEYCODE_POWER',
  power_off: 'input keyevent KEYCODE_POWER',
  home: 'input keyevent KEYCODE_HOME',
  back: 'input keyevent KEYCODE_BACK',
  up: 'input keyevent KEYCODE_DPAD_UP',
  down: 'input keyevent KEYCODE_DPAD_DOWN',
  left: 'input keyevent KEYCODE_DPAD_LEFT',
  right: 'input keyevent KEYCODE_DPAD_RIGHT',
  select: 'input keyevent KEYCODE_DPAD_CENTER',
  settings: 'input keyevent KEYCODE_SETTINGS',
  volume_up: 'input keyevent KEYCODE_VOLUME_UP',
  volume_down: 'input keyevent KEYCODE_VOLUME_DOWN',
  volume_set: 'settings put system volume_music', // value appended in route
  mute: 'input keyevent KEYCODE_MUTE',
  media_play: 'input keyevent KEYCODE_MEDIA_PLAY',
  media_pause: 'input keyevent KEYCODE_MEDIA_PAUSE',
  media_next: 'input keyevent KEYCODE_MEDIA_NEXT',
  media_previous: 'input keyevent KEYCODE_MEDIA_PREVIOUS',
};

const LAUNCH_APP_PACKAGES: Record<string, string> = {
  YouTube: 'com.google.android.youtube.tv/com.google.android.apps.youtube.tv.activity.ShellActivity',
  Netflix: 'com.netflix.ninja/com.netflix.ninja.MainActivity',
  'Prime Video': 'com.amazon.amazonvideo.ondemand/com.amazon.amazonvideo.ondemand.MainActivity',
};

export function getAdbCommandForUi(command: string, options?: { value?: number; app?: string }): string | null {
  if (command === 'volume_set' && options?.value !== undefined) {
    return `settings put system volume_music ${Math.max(0, Math.min(15, Math.round((options.value / 100) * 15)))}`;
  }
  if (command === 'launch_app' && options?.app) {
    const pkg = LAUNCH_APP_PACKAGES[options.app] || options.app;
    return `am start -n ${pkg}`;
  }
  return UI_TO_ADB[command] ?? null;
}
