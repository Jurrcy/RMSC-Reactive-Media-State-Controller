/**
 * RMSC - Premiere Pro Panel Main Script
 * 
 * Monitors playback state and sends updates to the bridge server.
 */

// Initialize CSInterface
const csInterface = new CSInterface();

// Configuration
const SERVER_URL = 'http://localhost:8765';
const POLL_INTERVAL = 100; // ms - how often to check playback state

// State
let lastPlaybackState = null;
let isConnected = false;
let pollInterval = null;

// UI Elements
const serverStatus = document.getElementById('serverStatus');
const serverIndicator = document.getElementById('serverIndicator');
const playbackStatus = document.getElementById('playbackStatus');
const playbackIndicator = document.getElementById('playbackIndicator');
const testBtn = document.getElementById('testBtn');

/**
 * Update the UI to reflect current state
 */
function updateUI() {
    // Server status
    if (isConnected) {
        serverStatus.textContent = 'Connected';
        serverIndicator.className = 'indicator connected';
    } else {
        serverStatus.textContent = 'Disconnected';
        serverIndicator.className = 'indicator disconnected';
    }

    // Playback status
    if (lastPlaybackState === true) {
        playbackStatus.textContent = 'Playing';
        playbackIndicator.className = 'indicator playing';
    } else {
        playbackStatus.textContent = 'Stopped';
        playbackIndicator.className = 'indicator stopped';
    }
}

/**
 * Send playback state to the bridge server
 */
async function sendPlaybackState(playing) {
    try {
        const response = await fetch(`${SERVER_URL}/playback`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ playing })
        });

        if (response.ok) {
            isConnected = true;
        } else {
            console.error('Server returned error:', response.status);
            isConnected = false;
        }
    } catch (error) {
        console.error('Failed to send playback state:', error);
        isConnected = false;
    }

    updateUI();
}

/**
 * Get current playback state from ExtendScript
 */
function getPlaybackState() {
    return new Promise((resolve) => {
        csInterface.evalScript('getPlaybackState()', (result) => {
            if (result === 'true') {
                resolve(true);
            } else if (result === 'false') {
                resolve(false);
            } else {
                // Error or undefined - assume not playing
                resolve(false);
            }
        });
    });
}

/**
 * Main polling function
 */
async function pollPlaybackState() {
    const currentState = await getPlaybackState();

    // Only send if state changed
    if (currentState !== lastPlaybackState) {
        console.log(`Playback state changed: ${currentState ? 'PLAYING' : 'STOPPED'}`);
        lastPlaybackState = currentState;
        await sendPlaybackState(currentState);
    }
}

/**
 * Start monitoring playback
 */
function startMonitoring() {
    if (pollInterval) {
        clearInterval(pollInterval);
    }

    pollInterval = setInterval(pollPlaybackState, POLL_INTERVAL);
    console.log('RMSC: Started monitoring playback state');
}

/**
 * Test connection to server
 */
async function testConnection() {
    testBtn.disabled = true;
    testBtn.textContent = 'Testing...';

    try {
        const response = await fetch(`${SERVER_URL}/health`);
        const data = await response.json();

        if (data.status === 'ok') {
            isConnected = true;
            alert('✓ Connected to RMSC server!\n\nConnected clients: ' + data.clients);
        } else {
            isConnected = false;
            alert('✗ Server responded but status is not OK');
        }
    } catch (error) {
        isConnected = false;
        alert('✗ Could not connect to server.\n\nMake sure the RMSC server is running:\ncd server && npm start');
    }

    testBtn.disabled = false;
    testBtn.textContent = 'Test Connection';
    updateUI();
}

// Make testConnection available globally for onclick
window.testConnection = testConnection;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    console.log('RMSC Panel initialized');

    // Initial connection test
    testConnection().then(() => {
        // Start monitoring regardless of initial connection status
        startMonitoring();
    });
});
