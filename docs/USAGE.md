# RMSC Usage Guide

How to use the Reactive Media State Controller after installation.

---

## Quick Start

1. **Start the server** (if not running as a service)
   ```bash
   cd server && npm start
   ```

2. **Open your streaming content** in Chrome
   - Netflix, YouTube, Disney+, HBO Max, etc.
   - Start playing your show/movie

3. **Click the RMSC icon** in Chrome toolbar

4. **Select the tab** with your video
   - Tabs with detected video elements are marked with a green "Video" badge
   - Click to select the tab you want to control

5. **Open the RMSC panel** in Premiere Pro
   - Window → Extensions → RMSC - Playback Controller
   - Verify it shows "Connected"

6. **Edit your video!**
   - When you press Space or click Play in Premiere, your show pauses
   - When playback stops, your show resumes automatically

---

## Chrome Extension Popup

| Element | Description |
|---------|-------------|
| **Server Status** | Shows if connected to the RMSC server |
| **Premiere Status** | Shows current playback state from Premiere Pro |
| **Tab List** | All eligible tabs that can be controlled |
| **Video Badge** | Green badge indicates tab has video elements |
| **Selected Tab** | Shows which tab is currently being controlled |
| **Refresh** | Re-scan for tabs and video elements |

---

## Premiere Pro Panel

| Element | Description |
|---------|-------------|
| **Server Status** | Connection to the bridge server |
| **Playback Status** | Current detected playback state |
| **Test Connection** | Verify server connectivity |

---

## Tips & Tricks

### Best Performance

- **Keep the server running** as a background service
- **Pin the Chrome extension** for quick access
- **Dock the Premiere panel** in your workspace

### Multiple Videos

If your tab has multiple video elements:
- All videos will be paused/resumed together
- The extension pauses any video that was playing
- Only resumes videos that were playing before pause

### Works With Any Site

The extension works with any website that uses standard `<video>` elements:
- Streaming services (Netflix, YouTube, Disney+, etc.)
- Educational platforms
- Any HTML5 video player

### Testing

Test the system without Premiere Pro using curl:

```bash
# Pause (simulate Premiere playback start)
curl -X POST http://localhost:8765/playback \
  -H "Content-Type: application/json" \
  -d '{"playing": true}'

# Resume (simulate Premiere playback stop)
curl -X POST http://localhost:8765/playback \
  -H "Content-Type: application/json" \
  -d '{"playing": false}'
```

---

## Workflow Example

1. Open Netflix in Chrome, start your show
2. Switch to Premiere Pro, open your project
3. Open RMSC panel in Premiere: Window → Extensions → RMSC
4. Click RMSC icon in Chrome, select your Netflix tab
5. Edit your timeline
6. Press Space to review a section → Netflix pauses
7. Press Space to stop → Netflix resumes
8. Continue editing!
