# RMSC Installation Guide

Detailed installation instructions for all three RMSC components.

---

## Prerequisites

- **Node.js** 16+ (for the server)
- **Google Chrome** (for the extension)
- **Adobe Premiere Pro** CC 2019 or later

---

## 1. Server Installation

The server is a simple Node.js application.

### Install & Run

```bash
cd server
npm install
npm start
```

### Run as Background Service (Optional)

**Using PM2 (recommended for production):**
```bash
npm install -g pm2
pm2 start index.js --name rmsc-server
pm2 save
pm2 startup  # Follow instructions to auto-start on boot
```

**Using launchd (macOS):**

Create `~/Library/LaunchAgents/com.rmsc.server.plist`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.rmsc.server</string>
    <key>ProgramArguments</key>
    <array>
        <string>/usr/local/bin/node</string>
        <string>/path/to/RMSC/server/index.js</string>
    </array>
    <key>RunAtLoad</key>
    <true/>
    <key>KeepAlive</key>
    <true/>
</dict>
</plist>
```

Then load it:
```bash
launchctl load ~/Library/LaunchAgents/com.rmsc.server.plist
```

---

## 2. Chrome Extension Installation

### Developer Mode Installation

1. Open Chrome and navigate to `chrome://extensions`
2. Enable **Developer mode** using the toggle in the top right
3. Click **Load unpacked**
4. Navigate to and select the `chrome-extension` folder
5. The RMSC icon should appear in your toolbar

### Pinning the Extension

1. Click the puzzle piece icon in Chrome toolbar
2. Find "RMSC - Reactive Media State Controller"
3. Click the pin icon to keep it visible

---

## 3. Premiere Pro Extension Installation

### Step 1: Enable Debug Mode for Unsigned Extensions

CEP extensions require debug mode to run without signing.

**macOS:**
```bash
# For CSXS 11 (Premiere Pro 2024+)
defaults write com.adobe.CSXS.11 PlayerDebugMode 1

# For older versions, also run:
defaults write com.adobe.CSXS.10 PlayerDebugMode 1
defaults write com.adobe.CSXS.9 PlayerDebugMode 1
```

**Windows:**
Open Registry Editor and navigate to:
```
HKEY_CURRENT_USER\Software\Adobe\CSXS.11
```
Create a new String value:
- Name: `PlayerDebugMode`
- Value: `1`

### Step 2: Copy Extension to CEP Folder

**macOS:**
```bash
# Create folder if it doesn't exist
mkdir -p ~/Library/Application\ Support/Adobe/CEP/extensions

# Copy extension
cp -r premiere-extension ~/Library/Application\ Support/Adobe/CEP/extensions/com.rmsc.premierecontroller
```

**Windows:**
```bash
# Copy to user extensions folder
xcopy /E /I premiere-extension "%APPDATA%\Adobe\CEP\extensions\com.rmsc.premierecontroller"
```

### Step 3: Restart Premiere Pro

Close and reopen Premiere Pro for the extension to appear.

### Step 4: Open the Panel

1. Go to **Window** → **Extensions** → **RMSC - Playback Controller**
2. The panel should open and show connection status

---

## Troubleshooting

### Server Issues

**"EADDRINUSE" error:**
- Another process is using port 8765
- Kill it: `lsof -ti:8765 | xargs kill -9`
- Or change the port in `server/index.js`

### Chrome Extension Issues

**Extension not appearing:**
- Make sure Developer mode is enabled
- Try unpacking and reloading the extension

**"Could not connect" error:**
- Ensure the server is running
- Check that port 8765 is accessible

### Premiere Pro Extension Issues

**Extension not in menu:**
- Verify debug mode is enabled (see Step 1)
- Check the extension was copied to correct folder
- Restart Premiere Pro

**Panel shows "Disconnected":**
- Make sure the server is running
- Click "Test Connection" in the panel

### Playback Detection Not Working

The extension detects playback by checking if the timeline position is changing. If detection is unreliable:

1. Ensure you have an active sequence open
2. Check the Console (Chrome DevTools > RMSC panel > Console) for errors
3. The panel polls every 100ms - very brief playbacks might be missed

---

## Updating

1. **Server:** Just restart after pulling new changes
2. **Chrome Extension:** Click the reload button in `chrome://extensions`
3. **Premiere Extension:** Copy new files and restart Premiere Pro
