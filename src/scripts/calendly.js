// Loads the booking calendar only when someone scrolls to it, so the page stays fast.
// Until it is ready (or if it can't load) the box keeps its own words and an "Open the calendar" button.
const holder = document.querySelector('[data-calendly]');

if (holder) {
  const title = holder.querySelector('.calendar__title');

  function load() {
    const widget = document.createElement('div');
    widget.className = 'calendly-inline-widget';
    widget.dataset.url = holder.dataset.calendly;
    holder.append(widget);

    // The calendar sends the page small messages. The first ones come while it is still blank, with a height of a few pixels.
    // It is really showing when it says "event_type_viewed" or gives a proper height.
    window.addEventListener('message', (event) => {
      if (event.origin !== 'https://calendly.com' || !String(event.data?.event).startsWith('calendly.')) return;
      const height = parseInt(event.data.payload?.height, 10);
      if (event.data.event === 'calendly.event_type_viewed' || height > 300) holder.classList.add('is-ready');
      if (height > 300) widget.style.height = `${Math.min(height, 1600)}px`;
    });

    const cannotLoad = () => { if (title && !holder.classList.contains('is-ready')) title.textContent = title.dataset.fails; };
    const script = document.createElement('script');
    script.src = 'https://assets.calendly.com/assets/external/widget.js';
    script.async = true;
    script.onerror = cannotLoad;
    document.body.append(script);
    setTimeout(cannotLoad, 12000);
  }

  const watcher = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      watcher.disconnect();
      load();
    }
  }, { rootMargin: '200px' });

  watcher.observe(holder);
}
