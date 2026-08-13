const downloadButton = document.querySelector('#download');
const buttonLabel = downloadButton.querySelector('.button-label');
const statusLine = document.querySelector('#status');
const videoSection = document.querySelector('#video');
const videoTitle = document.querySelector('#video-title');

let activeVideo = null;

function parseVideoId(url) {
  if (typeof url !== 'string') {
    return null;
  }

  try {
    const parsed = new URL(url);
    const isLoomHost = parsed.hostname === 'loom.com' || parsed.hostname.endsWith('.loom.com');
    if (!isLoomHost) {
      return null;
    }

    const match = parsed.pathname.match(/^\/(?:share|embed)\/([0-9a-f]{32})(?:\/|$)/i);
    return match ? match[1].toLowerCase() : null;
  } catch {
    return null;
  }
}

function setStatus(message, state = '') {
  statusLine.textContent = message;
  statusLine.className = `status${state ? ` ${state}` : ''}`;
}

function setWorking(isWorking) {
  downloadButton.disabled = isWorking || !activeVideo;
  downloadButton.classList.toggle('is-working', isWorking);
  buttonLabel.textContent = isWorking ? 'Preparing MP4…' : 'Download MP4';
}

async function initialize() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const videoId = parseVideoId(tab?.url);

    if (!videoId) {
      setStatus('Not a Loom video page.', 'error');
      return;
    }

    const title = tab.title?.trim() || videoId;
    activeVideo = { videoId, title };
    videoTitle.textContent = title;
    videoSection.hidden = false;
    downloadButton.disabled = false;
    setStatus('The signed download link will be requested when you click.');
  } catch (error) {
    setStatus(error.message || 'Could not read the current tab.', 'error');
  }
}

downloadButton.addEventListener('click', async () => {
  if (!activeVideo) {
    return;
  }

  setWorking(true);
  setStatus('Requesting the best available MP4…');

  try {
    const response = await chrome.runtime.sendMessage({
      type: 'DOWNLOAD',
      videoId: activeVideo.videoId,
      title: activeVideo.title,
    });

    if (!response?.ok) {
      throw new Error(response?.error || 'The download could not be started.');
    }

    setStatus(`Download started: ${response.filename}`, 'success');
  } catch (error) {
    setStatus(error.message || 'The download could not be started.', 'error');
  } finally {
    setWorking(false);
  }
});

initialize();
