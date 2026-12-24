// The edit bay on For creators: the timeline plays by itself, one clip after another.
// A video clip plays to its end, a still holds for a few seconds, then the next clip starts.
// Clicking a clip jumps to it and the timeline carries on from there. The round button pauses it.

const bay = document.querySelector('[data-bay]');

if (bay) {
  const video = bay.querySelector('[data-bay-video]');
  const head = bay.querySelector('[data-bay-head]');
  const buttons = [...bay.querySelectorAll('[data-clip]')];
  const phoneClips = [...bay.querySelectorAll('[data-phone-clip]')];
  const phoneRow = bay.querySelector('[data-phone-row]');
  const panels = [...bay.querySelectorAll('[data-panel]')];
  const says = [...bay.querySelectorAll('[data-say].say')];
  const kicker = bay.querySelector('[data-bay-kicker]');
  const line = bay.querySelector('[data-bay-line]');
  const toggle = bay.querySelector('[data-bay-toggle]');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saving = navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType ?? '');
  const phone = window.matchMedia('(max-width: 899.98px)').matches;
  // How long a clip that is not a video stays up, in seconds.
  const HOLD = { still: 3.5, thumbs: 7, count: 4.5 };

  // The order the timeline plays in. Phones only show the monitor, so they play the video clips.
  // The EDIT track plays first (it starts on the first clip), then motion, thumbnails and strategy.
  const edit = (button) => (button.dataset.clip.startsWith('e') ? 0 : 1);
  const order = buttons.filter((button) => !phone || button.dataset.kind === 'video').sort((a, b) => edit(a) - edit(b));
  let at = 0;
  let timer = 0;
  let visible = false;
  let hovering = false;
  let wanted = !calm; // plays by itself unless the visitor asked for less motion or pressed pause

  function paint() {
    toggle?.classList.toggle('is-paused', !wanted);
    toggle?.setAttribute('aria-label', wanted ? 'Pause the clips' : 'Play the clips');
  }

  function show(index, play = true) {
    at = (index + order.length) % order.length;
    const button = order[at];
    clearTimeout(timer);
    buttons.forEach((item) => item.classList.toggle('on', item === button));
    panels.forEach((panel) => panel.classList.toggle('on', panel.dataset.panel === button.dataset.clip));
    const say = says.find((item) => item.dataset.say === button.dataset.say);
    says.forEach((item) => item.classList.toggle('on', item === say));
    if (say && kicker && line) { kicker.textContent = say.dataset.kicker; line.textContent = say.dataset.line; }
    if (head) head.style.left = button.dataset.at;
    // The small strip on phones: mark the clip and slide it under the line.
    const small = phoneClips.find((item) => item.dataset.phoneClip === button.dataset.clip);
    phoneClips.forEach((item) => item.classList.toggle('on', item === small));
    if (phone && small && small.parentElement === phoneRow) phoneRow.scrollTo({ left: small.offsetLeft, behavior: calm ? 'auto' : 'smooth' });

    video.classList.remove('is-playing');
    video.pause();
    if (!play) return;
    if (button.dataset.kind === 'video' && !saving) {
      // Phones play the upright version of a clip when there is one.
      const upright = phone && button.dataset.phoneSrc;
      video.src = upright || button.dataset.src;
      video.classList.toggle('is-tall', Boolean(upright) || button.dataset.tall === '1');
      video.play().then(() => video.classList.add('is-playing')).catch((error) => {
        // AbortError only means another clip took over, so there is nothing to skip.
        if (error.name !== 'AbortError') timer = setTimeout(next, 4000);
      });
    } else if (wanted) {
      timer = setTimeout(next, (HOLD[button.dataset.kind] ?? 4) * 1000);
    }
  }

  function next() {
    // The thumbnails stay up while someone is pointing at them.
    if (hovering && order[at].dataset.kind === 'thumbs') { timer = setTimeout(next, 1500); return; }
    if (visible && wanted) show(at + 1);
  }

  video.addEventListener('ended', next);
  bay.querySelector('.viewer')?.addEventListener('pointerenter', () => { hovering = true; });
  bay.querySelector('.viewer')?.addEventListener('pointerleave', () => { hovering = false; });
  buttons.forEach((button) => button.addEventListener('click', () => { wanted = true; paint(); show(order.indexOf(button)); }));
  phoneClips.forEach((small) => small.addEventListener('click', () => { wanted = true; paint(); show(order.findIndex((button) => button.dataset.clip === small.dataset.phoneClip)); }));
  toggle?.addEventListener('click', () => {
    wanted = !wanted;
    paint();
    if (!wanted) { clearTimeout(timer); video.pause(); }
    // Carry on from the same frame when a clip was stopped half way.
    else if (video.classList.contains('is-playing') && !video.ended) video.play().catch(() => show(at));
    else show(at);
  });
  paint();

  // Play only while the edit bay is on screen, and only once the page itself has loaded.
  const watch = () => {
    new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible && wanted) show(at);
      else { clearTimeout(timer); video.pause(); }
    }, { threshold: 0.25 }).observe(bay.querySelector('.viewer'));
  };
  if ('IntersectionObserver' in window) {
    if (document.readyState === 'complete') watch();
    else window.addEventListener('load', () => setTimeout(watch, 300), { once: true });
  }
}
