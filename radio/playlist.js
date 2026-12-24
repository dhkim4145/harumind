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
