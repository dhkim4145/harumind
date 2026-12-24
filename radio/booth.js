/* The public schedule is an explicit allowlist, not the entire YouTube feed. */
(() => {
  const byId = id => document.getElementById(id);
  const open = byId('watchRadio'), panel = byId('broadcasts'), list = byId('radioList');
  const note = byId('watchNote'), actions = byId('watchActions'), host = byId('watchFrame');
  const title = byId('watchTitle'), sound = byId('audio'), close = byId('closeBroadcasts');
  const openingTitle = title.textContent, intro = note.textContent;
  const playIcon = byId('pickBroadcast').content;
  let timer, request, lineup = [];

  function videoId(link) {
    try {
      const url = new URL(link);
      if (url.protocol !== 'https:') return;
      let id;
      if (url.hostname === 'youtu.be') id = url.pathname.slice(1);
      else if (['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com'].includes(url.hostname)) {
        id = url.pathname === '/watch' ? url.searchParams.get('v') : url.pathname.match(/^\/(?:live|embed)\/([\w-]{11})$/)?.[1];
      }
      if (id && /^[\w-]{11}$/.test(id)) return id;
    } catch {}
  }

  function parse(text) {
    const items = new Map();
    for (const row of text.split(/\r?\n/)) {
      if (!row.trim() || row.trim().startsWith('#')) continue;
      const [name, label, url, date, extra] = row.split('|').map(s => s.trim());
      const id = videoId(url);
      if (!name || !label || !id || items.has(id) || extra !== undefined) continue;
      if (date && !/^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(date)) continue;
      const start = date ? Date.parse(date.replace(' ','T') + ':00+09:00') : 0;
      if (Number.isFinite(start)) items.set(id, {name, label, id, start});
    }
    return [...items.values()];
  }

  function show(item) {
    if (!panel.open || !lineup.includes(item) || item.start > Date.now()) return;
    clearTimeout(timer);
    sound.pause();
    panel.classList.add('watching');
    title.textContent = item.name;
    list.hidden = note.hidden = true;
    actions.hidden = false;
    const frame = document.createElement('iframe');
    frame.title = '하루마음 라디오 · ' + item.name;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.allowFullscreen = true;
    frame.allow = 'encrypted-media; fullscreen; picture-in-picture';
    // Deliberately omit list, autoplay and loop. Only the selected episode is requested.
    frame.src = 'https://www.youtube-nocookie.com/embed/' + item.id + '?playsinline=1&rel=0&hl=ko';
    byId('watchOutside').href = 'https://www.youtube.com/watch?v=' + item.id;
    host.replaceChildren(frame);
    title.focus({preventScroll:true});
    panel.scrollTop = 0;
  }

  function render() {
    clearTimeout(timer);
    const now = Date.now(), visible = lineup.filter(item => item.start <= now);
    const selected = document.activeElement?.dataset.episode;
    list.replaceChildren();
    for (const item of visible) {
      const button = document.createElement('button'), line = document.createElement('span');
      const tag = document.createElement('small');
      tag.textContent = item.label;
      line.append(tag,item.name);
      button.type = 'button';
      button.dataset.episode = item.id;
      button.append(line,playIcon.cloneNode(true));
      button.onclick = () => show(item);
      list.append(button);
      if (selected === item.id) button.focus({preventScroll:true});
    }
    note.textContent = visible.length ? intro : '지금은 준비된 방송이 없습니다.';
    const next = Math.min(...lineup.filter(item => item.start > now).map(item => item.start));
    if (Number.isFinite(next)) timer = setTimeout(render, Math.min(next-now+50, 2147483647));
  }

  function clearVideo() {
    host.replaceChildren();
    byId('watchOutside').removeAttribute('href');
    actions.hidden = true;
    list.hidden = note.hidden = false;
    title.textContent = openingTitle;
    panel.classList.remove('watching');
  }
  async function load() {
    request?.abort();
    const task = request = new AbortController();
    const limit = setTimeout(() => task.abort(),10000);
    note.textContent = '방송을 불러오고 있습니다.';
    try {
      const response = await fetch('/radio/playlist.txt',{cache:'no-cache',signal:task.signal});
      if (!response.ok) throw Error();
      const text = await response.text();
      if (task !== request || !panel.open) return;
      lineup = parse(text);
      render();
    } catch {
      if (task === request && panel.open) note.textContent = '방송을 불러오지 못했습니다. 잠시 후 다시 열어 주세요.';
    } finally { clearTimeout(limit); }
  }
  open.onclick = () => { panel.showModal(); load(); };
  close.onclick = () => panel.close();
  byId('backToList').onclick = () => {
    clearVideo(); render(); title.focus({preventScroll:true});
  };
  panel.addEventListener('close', () => {
    if (panel.open) return;
    clearTimeout(timer);
    request?.abort(); request = null;
    clearVideo(); lineup = []; list.replaceChildren();
  });
  panel.addEventListener('click', e => {
    if (e.target !== panel) return;
    const box = panel.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) panel.close();
  });
  // Keep the existing station's Space and Escape shortcuts out of this dialog.
  document.addEventListener('keydown', e => {
    if (panel.open && (e.key === 'Escape' || e.code === 'Space')) e.stopImmediatePropagation();
  }, true);
  sound.addEventListener('play', () => { if (host.childElementCount) sound.pause(); });
  window.addEventListener('pagehide', () => { if (panel.open) { clearVideo(); panel.close(); } });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && panel.open && !list.hidden && lineup.length) render();
  });
})();
