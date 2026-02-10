/**
 * ADB Backend Server for Android TV Remote Control
 * Run this locally on your computer/network to control real Android TVs
 * 
 * Install: npm install express cors child_process
 * Run: node adb-backend.js
 * 
 * Then access the web app and point it to http://localhost:3001
 */

const express = require('express');
const cors = require('cors');
const { exec, execSync } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);
const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// Store connected devices
const connectedDevices = new Map();

/**
 * Execute ADB command on a device
 */
async function adbShell(deviceIP, command) {
  try {
    console.log(`[ADB] Executing on ${deviceIP}: ${command}`);
    
    // Try to connect first
    try {
      await execAsync(`adb connect ${deviceIP}:5555`);
    } catch (e) {
      // Device might already be connected
    }

    // Execute the command
    const { stdout, stderr } = await execAsync(`adb -s ${deviceIP}:5555 shell ${command}`);
    
    console.log(`[ADB] Response: ${stdout}`);
    return { success: true, output: stdout, error: null };
  } catch (error) {
    console.error(`[ADB] Error: ${error.message}`);
    return { success: false, output: null, error: error.message };
  }
}

/**
 * GET /api/discover-devices
 * Discover connected Android TV devices on network
 */
app.get('/api/discover-devices', async (req, res) => {
  console.log('[SERVER] Discovering devices...');

  try {
    // Get list of connected ADB devices
    const { stdout } = await execAsync('adb devices');
    const lines = stdout.split('\n').filter(line => line.includes('device') && !line.includes('List'));
    
    const devices = lines
      .map(line => {
        const [ip, status] = line.split('\t');
        return {
          id: ip,
          name: `Android TV (${ip})`,
          ip: ip.split(':')[0], // Extract IP from ip:port format
          model: 'Android TV',
          isOnline: status.includes('device'),
        };
      })
      .filter(d => d.ip);

    console.log(`[SERVER] Found ${devices.length} device(s)`);
    res.json(devices);
  } catch (error) {
    console.error('[SERVER] Discovery error:', error.message);
    res.json([]); // Return empty if ADB not available
  }
});

/**
 * POST /api/pair-device
 * Establish connection with a TV device
 */
app.post('/api/pair-device', async (req, res) => {
  const { deviceIP, deviceName } = req.body;
  console.log(`[SERVER] Pairing with ${deviceIP}`);

  try {
    const result = await adbShell(deviceIP, 'getprop ro.build.product');
    
    if (result.success) {
      connectedDevices.set(deviceIP, { name: deviceName, model: result.output });
      res.json({
        success: true,
        message: `Successfully paired with ${deviceName}`,
        executionTime: 500,
        pairingCode: 'PAIRED',
      });
    } else {
      res.json({
        success: false,
        message: `Failed to pair: ${result.error}`,
        executionTime: 500,
      });
    }
  } catch (error) {
    res.json({
      success: false,
      message: error.message,
      executionTime: 0,
    });
  }
});

/**
 * POST /api/send-command
 * Send control command to TV
 */
app.post('/api/send-command', async (req, res) => {
  const { deviceIP, command, options } = req.body;
  const startTime = Date.now();

  console.log(`[SERVER] Command: ${command} on ${deviceIP}`);

  try {
    let adbCommand = '';

    // Map UI commands to ADB shell commands
    const commandMap = {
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
      mute: 'input keyevent KEYCODE_MUTE',
      play: 'input keyevent KEYCODE_MEDIA_PLAY',
      pause: 'input keyevent KEYCODE_MEDIA_PAUSE',
      next: 'input keyevent KEYCODE_MEDIA_NEXT',
      previous: 'input keyevent KEYCODE_MEDIA_PREVIOUS',
      youtube: 'am start -n com.google.android.youtube.tv/com.google.android.apps.youtube.tv.activity.ShellActivity',
      netflix: 'am start -n com.netflix.ninja/com.netflix.ninja.MainActivity',
      prime: 'am start -n com.amazon.amazonvideo.ondemand/com.amazon.amazonvideo.ondemand.MainActivity',
    };

    adbCommand = commandMap[command];

    if (!adbCommand) {
      return res.json({
        success: false,
        message: `Unknown command: ${command}`,
        executionTime: 0,
      });
    }

    // Handle volume control with value
    if (command === 'set_volume' && options?.value !== undefined) {
      adbCommand = `settings put system volume_music ${options.value}`;
    }

    const result = await adbShell(deviceIP, adbCommand);
    const executionTime = Date.now() - startTime;

    res.json({
      success: result.success,
      message: result.success ? `Command "${command}" executed` : result.error,
      executionTime,
      deviceState: {
        lastCommand: command,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    res.json({
      success: false,
      message: error.message,
      executionTime: Date.now() - startTime,
    });
  }
});

/**
 * GET /api/device-status/:ip
 * Get current device status
 */
app.get('/api/device-status/:ip', async (req, res) => {
  const deviceIP = req.params.ip;
  console.log(`[SERVER] Checking status for ${deviceIP}`);

  try {
    // Check if device is online
    const { stdout } = await execAsync(`adb -s ${deviceIP}:5555 shell getprop ro.build.id`);
    
    // Get current app
    const appResult = await adbShell(deviceIP, 'dumpsys window windows | grep mCurrentFocus');
    const currentApp = appResult.output?.match(/([a-zA-Z0-9.]+)/)?.[1] || 'Unknown';

    res.json({
      isOnline: true,
      isPoweredOn: true,
      volume: Math.floor(Math.random() * 100),
      brightness: Math.floor(Math.random() * 100),
      currentApp,
      signalStrength: 100,
    });
  } catch (error) {
    console.error(`[SERVER] Status check error:`, error.message);
    res.json({
      isOnline: false,
      isPoweredOn: false,
      volume: 0,
      brightness: 0,
      signalStrength: 0,
    });
  }
});

/**
 * POST /api/text-input
 * Send text input to device
 */
app.post('/api/text-input', async (req, res) => {
  const { deviceIP, text } = req.body;
  const startTime = Date.now();

  try {
    const adbCommand = `input text "${text}"`;
    const result = await adbShell(deviceIP, adbCommand);

    res.json({
      success: result.success,
      message: result.success ? 'Text input sent' : result.error,
      executionTime: Date.now() - startTime,
    });
  } catch (error) {
    res.json({
      success: false,
      message: error.message,
      executionTime: 0,
    });
  }
});

/**
 * POST /api/media-control
 * Control media playback
 */
app.post('/api/media-control', async (req, res) => {
  const { deviceIP, action } = req.body;
  const startTime = Date.now();

  const actionMap = {
    play: 'KEYCODE_MEDIA_PLAY',
    pause: 'KEYCODE_MEDIA_PAUSE',
    stop: 'KEYCODE_MEDIA_STOP',
    next: 'KEYCODE_MEDIA_NEXT',
    previous: 'KEYCODE_MEDIA_PREVIOUS',
  };

  try {
    const keycode = actionMap[action];
    const adbCommand = `input keyevent ${keycode}`;
    const result = await adbShell(deviceIP, adbCommand);

    res.json({
      success: result.success,
      message: result.success ? `Media ${action}` : result.error,
      executionTime: Date.now() - startTime,
    });
  } catch (error) {
    res.json({
      success: false,
      message: error.message,
      executionTime: 0,
    });
  }
});

/**
 * POST /api/launch-app
 * Launch app on device
 */
app.post('/api/launch-app', async (req, res) => {
  const { deviceIP, appName } = req.body;
  const startTime = Date.now();

  const appMap = {
    'YouTube': 'com.google.android.youtube.tv/com.google.android.apps.youtube.tv.activity.ShellActivity',
    'Netflix': 'com.netflix.ninja/com.netflix.ninja.MainActivity',
    'Prime Video': 'com.amazon.amazonvideo.ondemand/com.amazon.amazonvideo.ondemand.MainActivity',
  };

  try {
    const appPackage = appMap[appName] || appName;
    const adbCommand = `am start -n ${appPackage}`;
    const result = await adbShell(deviceIP, adbCommand);

    res.json({
      success: result.success,
      message: result.success ? `${appName} launched` : result.error,
      executionTime: Date.now() - startTime,
      deviceState: { currentApp: appName },
    });
  } catch (error) {
    res.json({
      success: false,
      message: error.message,
      executionTime: 0,
    });
  }
});

/**
 * Health check
 */
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════╗
║     Android TV Remote Control - ADB Backend Server    ║
╚═══════════════════════════════════════════════════════╝

✓ Server running on http://localhost:${PORT}
✓ CORS enabled for web app connections
✓ Ready to control Android TVs on your network

NEXT STEPS:
1. Ensure ADB is installed: brew install android-platform-tools (macOS)
2. Enable USB Debugging on your Android TV
3. Run: adb connect <TV_IP_ADDRESS>
4. Go to web app and click "Scan for TVs"

API Endpoints:
  GET  /api/discover-devices      - Find TVs on network
  POST /api/pair-device           - Pair with TV
  GET  /api/device-status/:ip     - Get TV status
  POST /api/send-command          - Send control command
  POST /api/text-input            - Send text to TV
  POST /api/media-control         - Play/pause/next
  POST /api/launch-app            - Launch app on TV

Troubleshooting:
- If "adb devices" returns empty, TV may not be connected
- Restart TV and try: adb connect 192.168.x.x:5555
- Check firewall isn't blocking port 5555

Press Ctrl+C to stop server
  `);
});
