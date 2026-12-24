// Short silent clips: each one loads and plays only when it scrolls into view, and pauses when it leaves.
// People who asked their device for less motion, or who are saving data, keep the still picture.
// A clip can have its own round pause button beside it (data-loop-toggle).
// On Home the clips sit inside links, so the reel's pause button stops them all (hero.js sends "clips:hold").

const loops = [...document.querySelectorAll('video[data-loop]')];
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const saving = navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType ?? '');

if (loops.length && 'IntersectionObserver' in window) {
  const inView = new Set();
  // The clips that should stay still: all of them for people who want less motion, or the ones someone paused.
  const stopped = new Set(calm || saving ? loops : []);
  const buttonFor = (video) => video.parentElement.querySelector('[data-loop-toggle]');

  function update(video) {
    // A clip that is hidden on this screen size (width 0) never loads.
    if (inView.has(video) && !stopped.has(video) && video.offsetWidth > 0) {
      if (!video.src) video.src = video.dataset.src;
      video.play().then(() => video.classList.add('is-playing')).catch(() => {});
    } else if (!video.paused) {
      video.pause();
    }
    const button = buttonFor(video);
    if (button) {
      button.hidden = false;
      button.classList.toggle('is-paused', stopped.has(video));
      button.setAttribute('aria-label', stopped.has(video) ? 'Play the clip' : 'Pause the clip');
    }
  }

  const watcher = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) inView.add(entry.target);
      else inView.delete(entry.target);
      update(entry.target);
    }
  }, { rootMargin: '200px' });

  for (const video of loops) {
    watcher.observe(video);
    buttonFor(video)?.addEventListener('click', () => {
      if (stopped.has(video)) stopped.delete(video);
      else stopped.add(video);
      update(video);
    });
  }

  window.addEventListener('clips:hold', (event) => {
    for (const video of loops) {
      if (event.detail) stopped.add(video);
      else stopped.delete(video);
      update(video);
    }
  });
}
