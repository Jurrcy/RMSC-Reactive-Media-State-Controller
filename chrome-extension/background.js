/**
 * RMSC Chrome Extension - Background Service Worker
 * 
 * Maintains WebSocket connection to the RMSC server and relays
 * playback commands to the selected tab's content script.
 * 
 * Enhanced to support iframes and third-party streaming sites.
 */

const SERVER_URL = 'ws://localhost:8765';
const RECONNECT_INTERVAL = 5000; // 5 seconds

// State
let socket = null;
let selectedTabId = null;
let isConnected = false;
let premiereState = 'unknown'; // 'playing', 'stopped', 'unknown'

/**
 * Connect to the RMSC WebSocket server
 */
function connect() {
    if (socket && socket.readyState === WebSocket.OPEN) {
        return;
    }

    console.log('[RMSC] Connecting to server...');

    try {
        socket = new WebSocket(SERVER_URL);

        socket.onopen = () => {
            console.log('[RMSC] Connected to server');
            isConnected = true;
            broadcastStatus();
        };

        socket.onmessage = (event) => {
            try {
                const message = JSON.parse(event.data);
                handleServerMessage(message);
            } catch (e) {
                console.error('[RMSC] Failed to parse message:', e);
            }
        };

        socket.onclose = () => {
            console.log('[RMSC] Disconnected from server');
            isConnected = false;
            premiereState = 'unknown';
            broadcastStatus();

            // Try to reconnect
            setTimeout(connect, RECONNECT_INTERVAL);
        };

        socket.onerror = (error) => {
            console.error('[RMSC] WebSocket error:', error);
            isConnected = false;
        };

    } catch (error) {
        console.error('[RMSC] Failed to connect:', error);
        isConnected = false;
        setTimeout(connect, RECONNECT_INTERVAL);
    }
}

/**
 * Handle messages from the server
 */
async function handleServerMessage(message) {
    console.log('[RMSC] Received from server:', message);

    if (message.type === 'playback' || message.type === 'state') {
        const playing = message.playing;
        premiereState = playing ? 'playing' : 'stopped';

        // Control video in selected tab
        if (selectedTabId) {
            console.log(`[RMSC] Premiere ${playing ? 'STARTED' : 'STOPPED'} - sending command to tab ${selectedTabId}`);

            if (playing) {
                // Premiere started playing - pause the tab's video
                await controlVideo(selectedTabId, 'pause');
            } else {
                // Premiere stopped - resume the tab's video
                await controlVideo(selectedTabId, 'resume');
            }
        } else {
            console.log('[RMSC] No tab selected, ignoring playback state change');
        }

        broadcastStatus();
    }
}

/**
 * Control video in a tab - tries multiple methods for maximum compatibility
 */
async function controlVideo(tabId, action) {
    console.log(`[RMSC] Executing ${action} on tab ${tabId}`);

    try {
        // Method 1: Send message to all frames (content scripts)
        // This works for same-origin iframes where content script is injected
        try {
            await chrome.tabs.sendMessage(tabId, {
                action: action,
                saveState: action === 'pause',
                onlyIfWasPlaying: action === 'resume'
            });
            console.log('[RMSC] Sent message to content scripts in all frames');
        } catch (e) {
            console.log('[RMSC] Content script messaging failed, trying direct injection');
        }

        // Method 2: Direct script injection into main frame
        // This is a fallback that works even without content script
        const results = await chrome.scripting.executeScript({
            target: { tabId, allFrames: true },
            func: (videoAction) => {
                // Use window-level state storage
                if (!window.__rmscVideoStates) {
                    window.__rmscVideoStates = new Map();
                }

                const videos = document.querySelectorAll('video');
                let count = 0;

                videos.forEach((video, index) => {
                    const videoId = `${window.location.href}-${index}`;

                    if (videoAction === 'pause') {
                        // Save state before pausing
                        const wasPlaying = !video.paused;
                        window.__rmscVideoStates.set(videoId, { wasPlaying });

                        if (wasPlaying) {
                            video.pause();
                            count++;
                            console.log('[RMSC] Paused video in frame:', window.location.href.substring(0, 50));
                        }
                    } else if (videoAction === 'resume') {
                        // Only resume if it was playing before
                        const state = window.__rmscVideoStates.get(videoId);
                        if (state?.wasPlaying) {
                            video.play().catch(e => console.warn('[RMSC] Resume error:', e.message));
                            count++;
                            console.log('[RMSC] Resumed video in frame:', window.location.href.substring(0, 50));
                        }
                        window.__rmscVideoStates.delete(videoId);
                    }
                });

                return {
                    action: videoAction,
                    affected: count,
                    total: videos.length,
                    frame: window.location.href.substring(0, 50)
                };
            },
            args: [action]
        });

        // Log results from all frames
        let totalAffected = 0;
        results.forEach(result => {
            if (result.result) {
                totalAffected += result.result.affected;
                if (result.result.total > 0) {
                    console.log(`[RMSC] Frame result:`, result.result);
                }
            }
        });

        console.log(`[RMSC] Total videos ${action}d: ${totalAffected}`);
        return { totalAffected };

    } catch (error) {
        console.error(`[RMSC] Failed to control video in tab ${tabId}:`, error);
        return null;
    }
}

/**
 * Broadcast status to popup
 */
function broadcastStatus() {
    const status = {
        connected: isConnected,
        premiereState: premiereState,
        selectedTabId: selectedTabId
    };

    // Send to popup if open
    chrome.runtime.sendMessage({ type: 'statusUpdate', status }).catch(() => {
        // Popup not open, ignore
    });
}

/**
 * Handle messages from popup and content scripts
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log('[RMSC] Message received:', message, 'from:', sender.tab?.id || 'popup');

    switch (message.type) {
        case 'getStatus':
            sendResponse({
                connected: isConnected,
                premiereState: premiereState,
                selectedTabId: selectedTabId
            });
            break;

        case 'tabSelected':
            selectedTabId = message.tabId;
            console.log(`[RMSC] Tab selected: ${selectedTabId}`);
            break;

        case 'tabCleared':
            selectedTabId = null;
            console.log('[RMSC] Tab selection cleared');
            break;

        case 'testPause':
            // For testing - manually trigger pause
            if (selectedTabId) {
                controlVideo(selectedTabId, 'pause');
            }
            break;

        case 'testResume':
            // For testing - manually trigger resume
            if (selectedTabId) {
                controlVideo(selectedTabId, 'resume');
            }
            break;
    }
    return true;
});

/**
 * Load saved tab selection on startup
 */
async function loadSavedState() {
    const stored = await chrome.storage.local.get(['selectedTabId']);
    if (stored.selectedTabId) {
        // Verify tab still exists
        try {
            await chrome.tabs.get(stored.selectedTabId);
            selectedTabId = stored.selectedTabId;
            console.log(`[RMSC] Restored saved tab: ${selectedTabId}`);
        } catch (e) {
            // Tab no longer exists
            await chrome.storage.local.remove(['selectedTabId']);
        }
    }
}

/**
 * Handle tab removal - clear selection if selected tab is closed
 */
chrome.tabs.onRemoved.addListener((tabId) => {
    if (tabId === selectedTabId) {
        selectedTabId = null;
        chrome.storage.local.remove(['selectedTabId']);
        console.log('[RMSC] Selected tab was closed');
    }
});

// Initialize
console.log('[RMSC] Background service worker starting');
loadSavedState().then(() => {
    connect();
});
