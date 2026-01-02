/**
 * RMSC Bridge Server
 * 
 * Bridges communication between Adobe Premiere Pro (HTTP) and Chrome Extension (WebSocket).
 * 
 * - HTTP POST /playback - Receives playback state from Premiere Pro
 * - WebSocket :8765 - Broadcasts state changes to connected Chrome extensions
 */

const express = require('express');
const cors = require('cors');
const WebSocket = require('ws');
const http = require('http');

const PORT = 8765;

// Express app for HTTP endpoints (Premiere Pro sends here)
const app = express();
app.use(cors());
app.use(express.json());

// Create HTTP server
const server = http.createServer(app);

// WebSocket server for Chrome extension connections
const wss = new WebSocket.Server({ server });

// Track connected clients
const clients = new Set();

// Track current playback state
let currentState = { playing: false };

// WebSocket connection handler
wss.on('connection', (ws) => {
    console.log('[WS] Client connected');
    clients.add(ws);
    
    // Send current state to newly connected client
    ws.send(JSON.stringify({ type: 'state', ...currentState }));
    
    ws.on('close', () => {
        console.log('[WS] Client disconnected');
        clients.delete(ws);
    });
    
    ws.on('error', (error) => {
        console.error('[WS] Error:', error.message);
        clients.delete(ws);
    });
});

// Broadcast to all connected WebSocket clients
function broadcast(message) {
    const payload = JSON.stringify(message);
    clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(payload);
        }
    });
}

// HTTP endpoint for Premiere Pro to report playback state
app.post('/playback', (req, res) => {
    const { playing } = req.body;
    
    if (typeof playing !== 'boolean') {
        return res.status(400).json({ error: 'Invalid payload. Expected { playing: boolean }' });
    }
    
    // Only broadcast if state changed
    if (currentState.playing !== playing) {
        currentState.playing = playing;
        console.log(`[HTTP] Playback state changed: ${playing ? 'PLAYING' : 'STOPPED'}`);
        broadcast({ type: 'playback', playing });
    }
    
    res.json({ success: true, state: currentState });
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ 
        status: 'ok', 
        clients: clients.size,
        playbackState: currentState 
    });
});

// Status endpoint (for debugging)
app.get('/status', (req, res) => {
    res.json({
        connectedClients: clients.size,
        currentState: currentState
    });
});

// Start server
server.listen(PORT, () => {
    console.log('═══════════════════════════════════════════════════');
    console.log('  RMSC Bridge Server');
    console.log('═══════════════════════════════════════════════════');
    console.log(`  HTTP endpoint: http://localhost:${PORT}/playback`);
    console.log(`  WebSocket:     ws://localhost:${PORT}`);
    console.log('═══════════════════════════════════════════════════');
    console.log('  Waiting for connections...');
    console.log('');
});
