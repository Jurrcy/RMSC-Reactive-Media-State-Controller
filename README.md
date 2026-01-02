# RMSC - Reactive Media State Controller

> **Automatically pause/resume Chrome video playback when Adobe Premiere Pro starts/stops playback**

Perfect for watching series while editing - when you play your timeline to review, your show pauses automatically!

---

## 🎯 How It Works

```
┌─────────────────┐        ┌──────────────┐        ┌─────────────────┐
│  Premiere Pro   │────────│   Server     │────────│ Chrome Browser  │
│  (CEP Panel)    │  HTTP  │  (Node.js)   │   WS   │  (Extension)    │
└─────────────────┘        └──────────────┘        └─────────────────┘
     Detects             Bridges                    Controls
     playback           communication             video playback
```

1. **Premiere Pro Panel** detects when you start/stop timeline playback
2. **Bridge Server** relays that state over WebSocket
3. **Chrome Extension** pauses/resumes video in your selected tab

---

## 📦 Components

| Component | Location | Description |
|-----------|----------|-------------|
| **Server** | `server/` | Node.js WebSocket bridge (port 8765) |
| **Premiere Extension** | `premiere-extension/` | CEP panel for playback detection |
| **Chrome Extension** | `chrome-extension/` | Video control in browser |

---

## 🚀 Quick Start

### 1. Start the Server

```bash
cd server
npm install
npm start
```

You should see:
```
═══════════════════════════════════════════════════
  RMSC Bridge Server
═══════════════════════════════════════════════════
  HTTP endpoint: http://localhost:8765/playback
  WebSocket:     ws://localhost:8765
═══════════════════════════════════════════════════
```

### 2. Install Chrome Extension

1. Open `chrome://extensions`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked**
4. Select the `chrome-extension` folder

### 3. Install Premiere Pro Extension

See [docs/INSTALLATION.md](docs/INSTALLATION.md) for detailed instructions.

**Quick version (macOS):**
```bash
# Enable unsigned extensions (run once)
defaults write com.adobe.CSXS.11 PlayerDebugMode 1

# Copy extension
cp -r premiere-extension ~/Library/Application\ Support/Adobe/CEP/extensions/com.rmsc.premierecontroller
```

**Then in Premiere Pro:** Window → Extensions → RMSC - Playback Controller

---

## 📖 Usage

1. **Start the server** (keep running in background)
2. **Open your video** in Chrome (Netflix, YouTube, etc.)
3. **Click the RMSC extension icon** in Chrome toolbar
4. **Select the tab** with your video
5. **Open the RMSC panel** in Premiere Pro
6. **Edit as usual** - video pauses/resumes automatically!

---

## 🛠 Testing Without Premiere Pro

You can test the system using curl:

```bash
# Simulate Premiere starting playback
curl -X POST http://localhost:8765/playback \
  -H "Content-Type: application/json" \
  -d '{"playing": true}'

# Simulate Premiere stopping playback  
curl -X POST http://localhost:8765/playback \
  -H "Content-Type: application/json" \
  -d '{"playing": false}'
```

---

## 📁 Project Structure

```
RMSC/
├── server/                       # Node.js bridge server
│   ├── package.json
│   └── index.js
│
├── premiere-extension/           # Adobe CEP extension
│   ├── CSXS/
│   │   └── manifest.xml
│   ├── js/
│   │   ├── CSInterface.js
│   │   └── main.js
│   ├── jsx/
│   │   └── host.jsx              # ExtendScript
│   ├── index.html
│   └── .debug
│
├── chrome-extension/             # Chrome Manifest V3 extension
│   ├── icons/
│   ├── manifest.json
│   ├── popup.html
│   ├── popup.css
│   ├── popup.js
│   ├── background.js             # Service worker
│   └── content.js
│
└── docs/
    ├── INSTALLATION.md
    └── USAGE.md
```

---

## ⚠️ Notes

- **CEP Extensions** are deprecated by Adobe but still work for Premiere Pro
- The server must be running for the system to work
- Works with any streaming service (Netflix, YouTube, Disney+, etc.)

---

## 📄 License

MIT
