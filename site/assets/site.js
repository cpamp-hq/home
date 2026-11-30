(() => {
  const doc = document;
  const root = doc.documentElement;
  const zh = /^zh/i.test(root.lang || '');
  const $ = (s, p = doc) => p.querySelector(s);
  const on = (el, ev, fn) => el?.addEventListener(ev, fn);
  const store = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const attr = (el, k, v) => el.setAttribute(k, v);

  on(doc, 'click', (e) => {
    const a = e.target.closest('a[data-lang]');
    if (a) store('cpamp-lang', a.dataset.lang);
  });

  const btn = $('.theme-toggle');
  const mq = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => root.dataset.theme === 'dark' || (root.dataset.theme !== 'light' && mq.matches);
  const sync = () => {
    if (!btn) return;
    const d = isDark();
    const s = d ? (zh ? '切换到浅色模式' : 'Switch to light mode') : (zh ? '切换到深色模式' : 'Switch to dark mode');
    attr(btn, 'aria-pressed', String(d));
    attr(btn, 'aria-label', s);
    btn.title = s;
  };
  if (btn) {
    sync();
    on(btn, 'click', () => {
      const next = isDark() ? 'light' : 'dark';
      root.dataset.theme = next;
      store('cpamp-theme', next);
      sync();
    });
    on(mq, 'change', sync);
  }

  const copy = async (text) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {}
    const ta = doc.createElement('textarea');
    ta.value = text;
    ta.readOnly = true;
    ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
    doc.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = doc.execCommand('copy'); } catch {}
    ta.remove();
    return ok;
  };

  const live = doc.createElement('span');
  live.className = 'sr-only';
  attr(live, 'aria-live', 'polite');
  doc.body.appendChild(live);

  const cLabel = zh ? '复制' : 'Copy';
  const cDone = zh ? '已复制' : 'Copied';

  for (const t of doc.querySelectorAll('.terminal')) {
    const bar = $('.terminal-bar', t);
    const code = $('pre code', t);
    if (!bar || !code) continue;
    const cb = doc.createElement('button');
    cb.type = 'button';
    cb.className = 'copy-btn';
    cb.textContent = cLabel;
    attr(cb, 'aria-label', zh ? '复制代码' : 'Copy snippet');
    on(cb, 'click', async () => {
      if (!(await copy(code.textContent || ''))) return;
      clearTimeout(cb._t);
      cb.textContent = cDone;
      cb.classList.add('is-copied');
      live.textContent = cDone;
      cb._t = setTimeout(() => {
        cb.textContent = cLabel;
        cb.classList.remove('is-copied');
        live.textContent = '';
      }, 1800);
    });
    bar.appendChild(cb);
  }

  const list = $('[data-hero-tabs]');
  if (list) {
    const tabs = [...list.querySelectorAll('[role="tab"]')];
    const panels = tabs.map((t) => doc.getElementById(t.getAttribute('aria-controls')));
    const go = (i, focus) => {
      tabs.forEach((t, j) => {
        const active = j === i;
        attr(t, 'aria-selected', String(active));
        t.tabIndex = active ? 0 : -1;
        if (panels[j]) panels[j].hidden = !active;
      });
      if (focus) tabs[i]?.focus();
    };
    tabs.forEach((t, i) => on(t, 'click', () => go(i, false)));
    on(list, 'keydown', (e) => {
      const i = tabs.indexOf(doc.activeElement);
      if (i < 0) return;
      const n = tabs.length;
      const k = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
      if (k !== undefined) {
        e.preventDefault();
        go(k, true);
      }
    });
  }
})();
