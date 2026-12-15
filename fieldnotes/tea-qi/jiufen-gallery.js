(() => {
  'use strict';
  const tiles = [...document.querySelectorAll('.memory-thumb')];
  if (!tiles.length) return;
  const image = document.getElementById('memory-image');
  const video = document.getElementById('memory-video');
  const stage = document.getElementById('memory-stage');
  const prev = document.getElementById('memory-prev');
  const next = document.getElementById('memory-next');
  const announcement = document.getElementById('memory-announcement');
  let selected = Math.max(0, tiles.findIndex(tile => tile.getAttribute('aria-current') === 'true'));
  function select(index, scrollToStage = false) {
    if (index < 0 || index >= tiles.length) return;
    selected = index;
    const tile = tiles[index], data = tile.dataset;
    const isZh = document.documentElement.lang === 'zh-Hant';
    // Pause and release the previous film before showing a new photograph or film.
    video.pause();
    if (video.getAttribute('src')) {
      video.removeAttribute('src');
      video.load();
    }
    if (data.kind === 'video') {
      image.hidden = true;
      video.hidden = false;
      video.poster = data.poster;
      video.src = tile.getAttribute('href');
      video.muted = true;
      video.setAttribute('aria-label', isZh ? data.titleZh : data.titleEn);
      video.load();
    } else {
      video.hidden = true;
      image.hidden = false;
      image.src = tile.getAttribute('href');
      image.alt = isZh ? data.descZh : data.descEn;
    }
    for (const [id, value] of [
      ['memory-title-en', data.titleEn], ['memory-title-zh', data.titleZh],
      ['memory-desc-en', data.descEn], ['memory-desc-zh', data.descZh]
    ]) document.getElementById(id).textContent = value;
    tiles.forEach((item, i) => {
      if (i === index) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
    });
    prev.disabled = index === 0;
    next.disabled = index === tiles.length - 1;
    announcement.textContent = (index + 1) + ' / ' + tiles.length + ' · ' + (isZh ? data.titleZh : data.titleEn);
    if (scrollToStage && stage.getBoundingClientRect().top < 0) {
      stage.scrollIntoView({block:'nearest', behavior:'auto'});
    }
  }
  tiles.forEach((tile, index) => {
    tile.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      select(index, true);
    });
  });
  prev.addEventListener('click', () => select(selected - 1));
  next.addEventListener('click', () => select(selected + 1));
  // Keep accessible media descriptions consistent when the page language is switched.
  document.querySelectorAll('[data-lang]').forEach(button => button.addEventListener('click', () => {
    const data = tiles[selected].dataset, isZh = document.documentElement.lang === 'zh-Hant';
    image.alt = isZh ? data.descZh : data.descEn;
    video.setAttribute('aria-label', isZh ? data.titleZh : data.titleEn);
  }));
  select(selected);
})();
