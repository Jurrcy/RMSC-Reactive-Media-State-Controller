/**
 * RMSC Chrome Extension - Popup Script
 * 
 * Manages the popup UI, tab listing, and selection.
 */

// State
let selectedTabId = null;
let serverConnected = false;
let premiereState = 'unknown';

// DOM Elements
const tabsList = document.getElementById('tabsList');
const selectedSection = document.getElementById('selectedSection');
const selectedTabEl = document.getElementById('selectedTab').querySelector('.tab-title');
const serverStatusEl = document.getElementById('serverStatus');
const premiereStatusEl = document.getElementById('premiereStatus');
const refreshBtn = document.getElementById('refreshBtn');
const clearBtn = document.getElementById('clearBtn');

/**
 * Update status indicators
 */
function updateStatus(status) {
    serverConnected = status.connected;
    premiereState = status.premiereState;

    // Server status
    const serverDot = serverStatusEl.querySelector('.status-dot');
    const serverText = serverStatusEl.querySelector('.status-text');

    if (status.connected) {
        serverDot.className = 'status-dot connected';
        serverText.textContent = 'Connected';
    } else {
        serverDot.className = 'status-dot disconnected';
        serverText.textContent = 'Disconnected';
    }

    // Premiere status
    const premiereDot = premiereStatusEl.querySelector('.status-dot');
    const premiereText = premiereStatusEl.querySelector('.status-text');

    switch (status.premiereState) {
        case 'playing':
            premiereDot.className = 'status-dot playing';
            premiereText.textContent = 'Playing';
            break;
        case 'stopped':
            premiereDot.className = 'status-dot stopped';
            premiereText.textContent = 'Stopped';
            break;
        default:
            premiereDot.className = 'status-dot unknown';
            premiereText.textContent = 'Unknown';
    }
}

/**
 * Check if a tab has video elements
 */
async function checkTabForVideo(tabId) {
    try {
        const results = await chrome.scripting.executeScript({
            target: { tabId },
            func: () => {
                const videos = document.querySelectorAll('video');
                return videos.length > 0;
            }
        });
        return results[0]?.result || false;
    } catch (e) {
        // Can't inject into this tab (chrome://, etc.)
        return false;
    }
}

/**
 * Render the list of available tabs
 */
async function renderTabs() {
    tabsList.innerHTML = '<div class="loading">Loading tabs...</div>';

    try {
        const tabs = await chrome.tabs.query({});

        // Get stored selected tab
        const stored = await chrome.storage.local.get(['selectedTabId']);
        selectedTabId = stored.selectedTabId || null;

        // Check each tab for video
        const tabsWithVideoInfo = await Promise.all(
            tabs.map(async (tab) => ({
                ...tab,
                hasVideo: await checkTabForVideo(tab.id)
            }))
        );

        // Filter to show only tabs that could have video (non-chrome:// pages)
        const filteredTabs = tabsWithVideoInfo.filter(tab =>
            !tab.url?.startsWith('chrome://') &&
            !tab.url?.startsWith('chrome-extension://') &&
            !tab.url?.startsWith('about:')
        );

        if (filteredTabs.length === 0) {
            tabsList.innerHTML = '<div class="no-tabs">No available tabs</div>';
            return;
        }

        // Sort: tabs with video first
        filteredTabs.sort((a, b) => {
            if (a.hasVideo && !b.hasVideo) return -1;
            if (!a.hasVideo && b.hasVideo) return 1;
            return 0;
        });

        tabsList.innerHTML = filteredTabs.map(tab => `
            <div class="tab-item ${tab.hasVideo ? 'has-video' : ''} ${tab.id === selectedTabId ? 'selected' : ''}" 
                 data-tab-id="${tab.id}">
                <img class="tab-favicon" src="${tab.favIconUrl || 'icons/icon16.png'}" 
                     onerror="this.src='icons/icon16.png'">
                <div class="tab-info">
                    <div class="tab-title">${escapeHtml(tab.title || 'Untitled')}</div>
                    <div class="tab-url">${escapeHtml(new URL(tab.url).hostname)}</div>
                </div>
                ${tab.hasVideo ? '<span class="tab-badge">Video</span>' : ''}
            </div>
        `).join('');

        // Add click handlers
        tabsList.querySelectorAll('.tab-item').forEach(item => {
            item.addEventListener('click', () => selectTab(parseInt(item.dataset.tabId)));
        });

        // Update selected section visibility
        updateSelectedSection();

    } catch (error) {
        console.error('Error loading tabs:', error);
        tabsList.innerHTML = '<div class="no-tabs">Error loading tabs</div>';
    }
}

/**
 * Select a tab to control
 */
async function selectTab(tabId) {
    selectedTabId = tabId;
    await chrome.storage.local.set({ selectedTabId });

    // Notify background script
    chrome.runtime.sendMessage({ type: 'tabSelected', tabId });

    // Re-render to show selection
    await renderTabs();
}

/**
 * Clear tab selection
 */
async function clearSelection() {
    selectedTabId = null;
    await chrome.storage.local.remove(['selectedTabId']);
    chrome.runtime.sendMessage({ type: 'tabCleared' });
    await renderTabs();
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Get current status from background script
 */
async function getStatus() {
    try {
        const response = await chrome.runtime.sendMessage({ type: 'getStatus' });
        if (response) {
            updateStatus(response);
        }
    } catch (e) {
        console.error('Error getting status:', e);
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
    await renderTabs();
    await getStatus();

    // Refresh button
    refreshBtn.addEventListener('click', async () => {
        await renderTabs();
        await getStatus();
    });

    // Clear button
    clearBtn.addEventListener('click', clearSelection);

    // Test buttons
    const testPauseBtn = document.getElementById('testPauseBtn');
    const testResumeBtn = document.getElementById('testResumeBtn');

    if (testPauseBtn) {
        testPauseBtn.addEventListener('click', () => {
            chrome.runtime.sendMessage({ type: 'testPause' });
        });
    }

    if (testResumeBtn) {
        testResumeBtn.addEventListener('click', () => {
            chrome.runtime.sendMessage({ type: 'testResume' });
        });
    }
});

// Listen for status updates from background
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'statusUpdate') {
        updateStatus(message.status);
    }
});

/**
 * Update the selected tab section
 */
async function updateSelectedSection() {
    const testSection = document.getElementById('testSection');

    if (!selectedTabId) {
        selectedSection.style.display = 'none';
        if (testSection) testSection.style.display = 'none';
        return;
    }

    try {
        const tab = await chrome.tabs.get(selectedTabId);
        selectedTabEl.textContent = tab.title || 'Selected Tab';
        selectedSection.style.display = 'block';
        if (testSection) testSection.style.display = 'block';
    } catch (e) {
        // Tab no longer exists
        selectedTabId = null;
        await chrome.storage.local.remove(['selectedTabId']);
        selectedSection.style.display = 'none';
        if (testSection) testSection.style.display = 'none';
    }
}
