const tabVisits = new Map();
let activeTabId = null;

const BACKEND_URL = 'http://127.0.0.1:3030';

async function updateVisitDuration(id, duration, endTime) {
    if (!id) return;
    try {
        const response = await fetch(`${BACKEND_URL}/visit/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ duration: Math.round(duration), end_time: endTime })
        });
        if (!response.ok) console.error(`[BG] Patch failed for ${id}`);
    } catch (error) {
        console.error('ParentGuard: Error patching visit', error);
    }
}

async function startNewVisit(tabId, url, title) {
    if (!url || !url.startsWith('http') || url.includes('localhost:5173')) return;
    try {
        const urlObj = new URL(url);
        const response = await fetch(`${BACKEND_URL}/visit`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                url, domain: urlObj.hostname, title: title || '',
                start_time: Date.now(), duration: 0, end_time: Date.now()
            })
        });
        const data = await response.json();
        if (data && data.id) {
            tabVisits.set(tabId, {
                id: data.id,
                startTime: Date.now(),
                totalDuration: 0,
                url: url
            });
            console.log(`[BG] Started tracking visit ${data.id} for tab ${tabId}`);
        }
    } catch (error) {
        console.error('ParentGuard: Error starting visit', error);
    }
}

// Initial session: Track current tabs
chrome.tabs.query({}, (tabs) => {
    tabs.forEach(tab => {
        if (tab.active) activeTabId = tab.id;
        startNewVisit(tab.id, tab.url, tab.title);
    });
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status === 'complete' && tab.url && tab.url.startsWith('http') && !tab.url.includes('localhost:5173')) {
        if (tabVisits.has(tabId)) {
            const state = tabVisits.set(tabId, null); // Clear old state
        }
        startNewVisit(tabId, tab.url, tab.title);
    }
});

chrome.tabs.onActivated.addListener(async (activeInfo) => {
    const prevTabId = activeTabId;
    activeTabId = activeInfo.tabId;

    if (prevTabId && tabVisits.has(prevTabId)) {
        const state = tabVisits.get(prevTabId);
        if (state) {
            state.totalDuration += (Date.now() - state.startTime);
            updateVisitDuration(state.id, state.totalDuration, Date.now());
        }
    }

    if (tabVisits.has(activeTabId)) {
        const state = tabVisits.get(activeTabId);
        if (state) state.startTime = Date.now();
    }
});

chrome.windows.onFocusChanged.addListener(async (windowId) => {
    if (windowId === chrome.windows.WINDOW_ID_NONE) {
        if (activeTabId && tabVisits.has(activeTabId)) {
            const state = tabVisits.get(activeTabId);
            if (state) {
                state.totalDuration += (Date.now() - state.startTime);
                updateVisitDuration(state.id, state.totalDuration, Date.now());
            }
        }
    } else {
        const [tab] = await chrome.tabs.query({ active: true, windowId: windowId });
        if (tab && tabVisits.has(tab.id)) {
            activeTabId = tab.id;
            const state = tabVisits.get(tab.id);
            if (state) state.startTime = Date.now();
        }
    }
});

setInterval(() => {
    if (activeTabId && tabVisits.has(activeTabId)) {
        const state = tabVisits.get(activeTabId);
        if (state) {
            const currentSession = Date.now() - state.startTime;
            updateVisitDuration(state.id, state.totalDuration + currentSession, Date.now());
        }
    }
}, 4000);

chrome.tabs.onRemoved.addListener((tabId) => tabVisits.delete(tabId));

// YouTube Messaging remains similar
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'YOUTUBE_ACTIVITY') {
        fetch(`${BACKEND_URL}/youtube`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(message.payload)
        })
            .then(res => res.json())
            .then(data => sendResponse({ id: data.id }))
            .catch(err => console.error('ParentGuard: Error sending youtube', err));
        return true;
    }

    if (message.type === 'YOUTUBE_UPDATE' && message.payload.id) {
        fetch(`${BACKEND_URL}/youtube/${message.payload.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ watch_time: message.payload.watch_time })
        }).catch(err => console.error('ParentGuard: Error patching youtube', err));
    }
});
