const API_BASE = 'https://www.loom.com/api/campaigns/sessions';
const URL_ENDPOINTS = ['transcoded-url', 'fetch-url', 'raw-url'];
const REQUEST_TIMEOUT_MS = 15_000;
const VIDEO_ID_PATTERN = /^[0-9a-f]{32}$/i;

function isMp4Url(value) {
  if (typeof value !== 'string') {
    return false;
  }

  try {
    return new URL(value).pathname.toLowerCase().endsWith('.mp4');
  } catch {
    return false;
  }
}

async function requestVideoUrl(videoId, endpoint) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE}/${videoId}/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
      credentials: 'include',
      signal: controller.signal,
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    return typeof data?.url === 'string' ? data.url : null;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('The Loom request timed out after 15 seconds.');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

async function getMp4Url(videoId) {
  let lastNetworkError = null;

  for (const endpoint of URL_ENDPOINTS) {
    try {
      const candidate = await requestVideoUrl(videoId, endpoint);
      if (isMp4Url(candidate)) {
        return candidate;
      }
    } catch (error) {
      lastNetworkError = error;
    }
  }

  if (lastNetworkError) {
    throw lastNetworkError;
  }

  throw new Error('No MP4 available — video may still be processing or is HLS-only.');
}

function sanitizeFilename(title, videoId) {
  const fallback = VIDEO_ID_PATTERN.test(videoId) ? videoId.toLowerCase() : 'loom-video';
  const cleaned = String(title || '')
    .replace(/\s*[|–—-]\s*Loom\s*$/i, '')
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120)
    .trim();

  return `${cleaned || fallback}.mp4`;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== 'DOWNLOAD') {
    return false;
  }

  (async () => {
    try {
      if (!VIDEO_ID_PATTERN.test(message.videoId || '')) {
        throw new Error('Invalid Loom video ID.');
      }

      const url = await getMp4Url(message.videoId.toLowerCase());
      const filename = sanitizeFilename(message.title, message.videoId);
      await chrome.downloads.download({ url, filename, saveAs: false });
      sendResponse({ ok: true, filename });
    } catch (error) {
      sendResponse({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  })();

  return true;
});
