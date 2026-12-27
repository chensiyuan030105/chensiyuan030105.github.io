const root = document.documentElement;
const themeButton = document.querySelector('.theme-toggle');
function syncTheme() {
  const dark = root.dataset.theme === 'dark';
  themeButton.setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} theme`);
  document.querySelector('meta[name="theme-color"]').content = dark ? '#0d181d' : '#fdfdfb';
}
syncTheme();
themeButton.hidden = false;
themeButton.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('siyuan-theme', root.dataset.theme); } catch {}
  syncTheme();
  window.dispatchEvent(new Event('themechange'));
});

const viewer = document.querySelector('#viewer');
if (viewer?.showModal) {
  const media = viewer.querySelector('.viewer-media');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let preview;
  function stop() {
    if (!preview) return;
    preview.pause();
    preview.classList.remove('playing');
    preview = null;
  }
  function play(link) {
    const video = link.querySelector('video');
    if (!video || motion.matches || viewer.open || document.hidden || preview === video) return;
    stop();
    preview = video;
    if (!video.hasAttribute('src')) video.src = link.href;
    video.muted = true;
    video.play().then(() => {
      if (video === preview) video.classList.add('playing');
    }).catch(() => { /* Keep the paper figure visible if playback is blocked. */ });
  }
  for (const link of document.querySelectorAll('.preview')) {
    link.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') play(link); });
    link.addEventListener('pointerleave', stop);
    link.addEventListener('focus', () => { if (link.matches(':focus-visible')) play(link); });
    link.addEventListener('blur', stop);
    link.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      const paper = link.closest('.paper');
      const video = link.querySelector('video');
      const result = document.createElement(video ? 'video' : 'img');
      if (video) {
        result.controls = result.loop = result.muted = result.playsInline = true;
        result.poster = link.querySelector('img').src;
      } else result.alt = link.querySelector('img').alt;
      result.src = link.href;
      viewer.querySelector('h2').textContent = paper.querySelector('h3').textContent;
      viewer.querySelector('p').textContent = paper.querySelector('.caption').textContent;
      viewer.querySelector('a').href = link.href;
      media.replaceChildren(result);
      viewer.showModal();
      stop();
      if (video) result.play().catch(() => {});
      window.umami?.track?.('Preview', {work: paper.id});
    });
  }
  document.addEventListener('visibilitychange', stop);
  motion.addEventListener('change', stop);
  viewer.addEventListener('close', () => {
    media.querySelector('video')?.pause();
    media.replaceChildren();
    stop();
  });
  viewer.querySelector('button').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', e => {
    if (e.target !== viewer) return;
    const r = viewer.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) viewer.close();
  });
}
