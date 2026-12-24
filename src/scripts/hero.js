// Homepage hero: starts the muted loop as soon as the page has loaded, adds opt-in sound and a pause button.
const video = document.querySelector('[data-hero-video]');
const soundButton = document.querySelector('[data-hero-sound]');
const pauseButton = document.querySelector('[data-hero-toggle]');
const still = document.querySelector('.hero__poster');

if (video) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Data saver and very slow connections keep the still picture instead of the video.
  const saving = navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType ?? '');

  // True once someone pressed pause (or asked their device for less motion or data): nothing starts it again by itself.
  let stopped = Boolean(calm || saving);

  function addSources() {
    if (video.querySelector('source')) return;
    // The poster is the still the page already picked for this screen, so nothing changes until the video plays.
    const stillSrc = still?.currentSrc || still?.src;
    if (stillSrc) video.poster = stillSrc;
    // All three are the same 1080p video. Browsers take the first one they can play:
    // WebM (Chrome, Android, Firefox), then HEVC (iPhone and Mac Safari, half the size), then plain MP4.
    for (const [format, type] of [['webm', 'video/webm'], ['hevc', 'video/mp4; codecs="hvc1"'], ['mp4', 'video/mp4']]) {
      const source = document.createElement('source');
      source.src = video.dataset[format];
      source.type = type;
      video.append(source);
    }
    video.autoplay = true;
    video.load();
  }

  function start() {
    addSources();
    video.play().catch(() => {});
  }

  function paint() {
    if (!pauseButton) return;
    pauseButton.hidden = false;
    pauseButton.classList.toggle('is-paused', stopped);
    pauseButton.setAttribute('aria-label', stopped ? 'Play the reel and the clips on this page' : 'Pause the reel and the clips on this page');
  }

  // Stops or starts the reel, and tells the small clips further down the page to do the same (loops.js).
  function hold(stop) {
    stopped = stop;
    paint();
    if (stop) video.pause();
    else start();
    window.dispatchEvent(new CustomEvent('clips:hold', { detail: stop }));
  }

  paint();
  pauseButton?.addEventListener('click', () => hold(!stopped));

  if (!calm && !saving) {
    // Start once the words, fonts and first pictures are in, so the video never slows the page itself.
    const begin = () => { if (!stopped) start(); };
    if (document.readyState === 'complete') begin();
    else window.addEventListener('load', begin, { once: true });

    // Some phones hold back a muted video until enough of it is on screen. Try again whenever it comes into view.
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting) && video.paused && !stopped) video.play().catch(() => {});
      }).observe(video);
    }

    // iPhones in Low Power Mode only play after a touch, so the first touch anywhere starts it.
    const nudge = () => { if (video.paused && !stopped) video.play().catch(() => {}); };
    for (const name of ['touchstart', 'pointerdown', 'keydown']) {
      window.addEventListener(name, nudge, { once: true, passive: true });
    }
  }

  soundButton?.addEventListener('click', () => {
    const turnOn = video.muted;
    video.muted = !turnOn;
    soundButton.textContent = turnOn ? '23 sec · sound on' : '23 sec · tap for sound';
    soundButton.setAttribute('aria-pressed', String(turnOn));
    if (turnOn && stopped) hold(false);
    else if (video.paused && !stopped) start();
  });
}
