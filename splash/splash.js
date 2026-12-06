const video = document.querySelector('video');
const playback = document.querySelector('.playback');
const icon = playback.querySelector('span');
const motion = matchMedia('(prefers-reduced-motion: reduce)');

function updateControl() {
  playback.setAttribute('aria-label', video.paused ? 'Play scene' : 'Pause scene');
  icon.textContent = video.paused ? '▷' : 'Ⅱ';
}

async function playScene() {
  if (!video.hasAttribute('src')) {
    video.src = video.dataset.src;
  }

  try {
    await video.play();
  } catch {
    updateControl();
  }
}

function applyMotionPreference() {
  playback.hidden = motion.matches;
  if (motion.matches) {
    video.pause();
  } else {
    void playScene();
  }
}

video.addEventListener('playing', () => {
  video.setAttribute('data-started', '');
  updateControl();
});
video.addEventListener('pause', updateControl);
video.addEventListener('error', () => {
  video.removeAttribute('data-started');
  playback.hidden = true;
});
playback.addEventListener('click', () => {
  if (video.paused) {
    void playScene();
  } else {
    video.pause();
  }
});
motion.addEventListener('change', applyMotionPreference);
applyMotionPreference();
