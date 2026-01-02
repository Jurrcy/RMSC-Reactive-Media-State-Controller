/**
 * RMSC Chrome Extension - Content Script
 * 
 * Injected into web pages to control video playback.
 * Handles pause/resume commands from the background script.
 * 
 * Note: The background script also uses direct script injection
 * as a fallback for reliability.
 */

// Track state per video element using a persistent storage
if (!window.__rmscVideoStates) {
    window.__rmscVideoStates = new Map();
}

/**
 * Get all video elements on the page
 */
function getVideos() {
    // Get regular video elements
    const videos = Array.from(document.querySelectorAll('video'));

    // Also check shadow DOMs (some sites use web components)
    document.querySelectorAll('*').forEach(el => {
        if (el.shadowRoot) {
            videos.push(...Array.from(el.shadowRoot.querySelectorAll('video')));
        }
    });

    // Also check iframes if same origin
    try {
        document.querySelectorAll('iframe').forEach(iframe => {
            try {
                const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
                if (iframeDoc) {
                    videos.push(...Array.from(iframeDoc.querySelectorAll('video')));
                }
            } catch (e) {
                // Cross-origin iframe, can't access
            }
        });
    } catch (e) {
        // Ignore iframe access errors
    }

    return videos;
}

/**
 * Pause all videos and save their playing state
 */
function pauseVideos(saveState = true) {
    const videos = getVideos();
    let pausedCount = 0;

    videos.forEach((video, index) => {
        if (!video.paused) {
            if (saveState) {
                window.__rmscVideoStates.set(index, { wasPlaying: true });
            }
            video.pause();
            pausedCount++;
            console.log('[RMSC] Paused video:', video.currentSrc?.substring(0, 50) || 'embedded');
        } else if (saveState) {
            window.__rmscVideoStates.set(index, { wasPlaying: false });
        }
    });

    if (pausedCount > 0) {
        console.log(`[RMSC] Paused ${pausedCount} video(s)`);
    } else {
        console.log(`[RMSC] No videos to pause (found ${videos.length} video elements)`);
    }

    return pausedCount;
}

/**
 * Resume videos that were playing before
 */
function resumeVideos(onlyIfWasPlaying = true) {
    const videos = getVideos();
    let resumedCount = 0;

    videos.forEach((video, index) => {
        const state = window.__rmscVideoStates.get(index);

        if (onlyIfWasPlaying) {
            // Only resume if it was playing before
            if (state?.wasPlaying) {
                video.play().catch(e => {
                    console.warn('[RMSC] Could not resume video:', e.message);
                });
                resumedCount++;
                console.log('[RMSC] Resumed video:', video.currentSrc?.substring(0, 50) || 'embedded');
            }
        } else {
            // Resume all videos
            video.play().catch(e => {
                console.warn('[RMSC] Could not resume video:', e.message);
            });
            resumedCount++;
        }

        // Clear saved state
        window.__rmscVideoStates.delete(index);
    });

    if (resumedCount > 0) {
        console.log(`[RMSC] Resumed ${resumedCount} video(s)`);
    }

    return resumedCount;
}

/**
 * Handle messages from background script
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log('[RMSC] Content script received:', message);

    switch (message.action) {
        case 'ping':
            // Used to check if content script is loaded
            sendResponse({ pong: true });
            break;

        case 'pause':
            const pauseCount = pauseVideos(message.saveState !== false);
            sendResponse({ success: true, pausedCount: pauseCount });
            break;

        case 'resume':
            const resumeCount = resumeVideos(message.onlyIfWasPlaying !== false);
            sendResponse({ success: true, resumedCount: resumeCount });
            break;

        case 'getVideoCount':
            const videos = getVideos();
            sendResponse({ count: videos.length });
            break;

        default:
            sendResponse({ success: false, error: 'Unknown action' });
    }

    return true;
});

// Log when content script is loaded
console.log('[RMSC] Content script loaded on', window.location.hostname);

// Report video count for debugging
const initialVideos = getVideos();
console.log(`[RMSC] Found ${initialVideos.length} video element(s) on page`);
