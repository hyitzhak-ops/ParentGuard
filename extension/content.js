const BACKEND_URL = 'http://127.0.0.1:3000';

let currentVideoId = null;
let watchStartTime = null;

function extractYoutubeData() {
    let videoId = null;
    const url = new URL(window.location.href);
    
    if (url.pathname.startsWith('/shorts/')) {
        videoId = url.pathname.split('/')[2];
    } else {
        const urlParams = new URLSearchParams(window.location.search);
        videoId = urlParams.get('v');
    }
    
    if (!videoId) return null;

    // Shorts often have different title selectors
    const titleEl = document.querySelector('h1.ytd-watch-metadata yt-formatted-string') || 
                  document.querySelector('h2.ytd-reel-player-header-renderer yt-formatted-string') ||
                  document.querySelector('h1.ytd-video-primary-info-renderer yt-formatted-string');
    
    const channelEl = document.querySelector('#owner ytd-channel-name yt-formatted-string a') ||
                    document.querySelector('#channel-name.ytd-reel-player-header-renderer a');
    
    const title = titleEl ? titleEl.textContent : document.title;
    const channel = channelEl ? channelEl.textContent : 'Unknown Channel';

    return { videoId, title, channel };
}

let backendActivityId = null;

async function sendYoutubeActivity(data, watchTime, isUpdate = false) {
     try {
        chrome.runtime.sendMessage({
            type: isUpdate ? 'YOUTUBE_UPDATE' : 'YOUTUBE_ACTIVITY',
            payload: {
                id: backendActivityId,
                video_id: data.videoId,
                title: data.title,
                channel: data.channel,
                watch_time: watchTime,
                timestamp: Date.now()
            }
        }, (response) => {
            if (response && response.id) {
                backendActivityId = response.id;
            }
        });
    } catch (error) {
        console.error('ParentGuard: Error sending youtube data', error);
    }
}

function handleVideoChange() {
    const data = extractYoutubeData();
    if (!data) return;

    if (data.videoId !== currentVideoId) {
        currentVideoId = data.videoId;
        watchStartTime = Date.now();
        backendActivityId = null; // Reset for new video
        
        // Log the initial visit immediately
        sendYoutubeActivity(data, 0);
    }
}

// Observe URL changes (YouTube is a SPA)
let lastUrl = location.href; 
new MutationObserver(() => {
  const url = location.href;
  if (url !== lastUrl) {
    lastUrl = url;
    if (url.includes('/watch') || url.includes('/shorts')) {
       setTimeout(handleVideoChange, 2000); // Wait for DOM to update
    }
  }
}).observe(document, {subtree: true, childList: true});

// Initial load
if (location.href.includes('/watch') || location.href.includes('/shorts')) {
    setTimeout(handleVideoChange, 2000);
}

// Send periodic updates for watch time
setInterval(() => {
    if (currentVideoId && document.visibilityState === 'visible') {
         const videoEl = document.querySelector('video');
         if (videoEl && !videoEl.paused) {
             const data = extractYoutubeData();
             if (data && data.videoId === currentVideoId) {
                 const currentWatchDuration = Date.now() - watchStartTime;
                 sendYoutubeActivity(data, currentWatchDuration, true);
             }
         }
    }
}, 10000); // Update every 10 seconds
