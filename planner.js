// The month planner. Each task fills the working days it takes, half a day at a time.
// A month is counted as four weeks of five days, and a day as eight hours.
{
  const lang = () => document.documentElement.lang;
  const t = s => (window.TEXTS_REF[lang()] || {})[s] ?? s;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  // [name, times a week, minutes each time, can a colleague check the result]
  const EXAMPLES = {
    shop: [['Order and returns questions', 400, 4, 1], ['Product texts', 30, 24, 1], ['Supplier invoices', 60, 8, 1], ['Supplier negotiations', 5, 60, 0], ['Shift planning', 2, 120, 1]],
    wholesaler: [['Orders typed in from emails', 250, 6, 1], ['Quotes', 40, 20, 1], ['“Where is my delivery?”', 120, 4, 1], ['Delivery routes', 5, 60, 1], ['Price list updates', 1, 180, 1]],
    property: [['Repair requests from tenants', 150, 6, 1], ['Letters and notices', 60, 10, 1], ['Questions about service charges', 50, 8, 1], ['Disputes with tenants', 5, 60, 0], ['Viewing appointments', 40, 6, 1]]
  };
  const COLOURS = [1, 2, 3, 4, 5, 6, 7, 8].map(n => `var(--c${n})`), FIRST = 'var(--hot)';
  const LIMIT = COLOURS.length, SHEETS = 6;
  const hours = d => d.n * d.m * 4 / 60;
  const halves = d => Math.max(1, Math.round(hours(d) / 4));
  const thought = d => !d.c ? 'Leave it. Nobody can check the result.' : d.n < 5 ? 'Leave it. It happens too rarely.' : hours(d) < 5 ? 'Leave it. It takes too little time.' : '';
  const half = h => (h >> 1 ? String(h >> 1) : '') + (h % 2 ? '½' : '') || '0';
  const word = h => t(h <= 2 || (lang() === 'fr' && h < 4) ? 'day' : 'days');
  const days = d => hours(d) < 2 ? t('less than ½ day') : `${half(halves(d))} ${word(halves(d))}`;
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  function build(box) {
    const tasks = EXAMPLES[box.dataset.plan].map(([name, n, m, c], slot) => ({ name, n, m, c, slot, sample: true }));
    const scope = box.closest('.where, .work'), table = box.dataset.table && document.getElementById(box.dataset.table);
    let pristine = true, fresh = null;
    const sorted = () => [...tasks].sort((a, b) => hours(b) - hours(a));
    const best = () => sorted().find(d => !thought(d));
    const label = d => d.sample ? t(d.name) : d.name;

    function draw() {
      const first = best(), order = first ? [first, ...sorted().filter(d => d !== first)] : sorted();
      const colour = d => d === first ? FIRST : COLOURS[d.slot];
      const total = tasks.reduce((s, d) => s + hours(d), 0), sum = tasks.reduce((s, d) => s + halves(d), 0);
      const unit = Math.max(1, Math.ceil(sum / (SHEETS * 40)));          // very large totals: one square stands for several days
      const cells = order.flatMap(d => Array(Math.max(1, Math.round(halves(d) / unit))).fill(d));
      const count = Math.min(SHEETS, Math.max(2, Math.ceil(cells.length / 40)));
      const sheets = make('div', 'sheets n' + (count > 2 ? 3 : 2));
      for (let s = 0; s < count; s++) {
        const sheet = make('div', 'month'), grid = make('div', 'days');
        if (unit === 1) { sheet.append(make('b', '', t('Person %n').replace('%n', s + 1))); ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].forEach(w => grid.append(make('em', '', t(w)))); }
        for (let i = 0; i < 20; i++) {
          const day = make('div', 'day');
          for (let k = 0; k < 2; k++) {
            const d = cells[s * 40 + i * 2 + k], c = make('i');
            if (d) c.style.background = colour(d);
            if (d && d === fresh && !calm) { c.className = 'in'; c.style.animationDelay = Math.min(900, cells.slice(cells.indexOf(d), s * 40 + i * 2 + k).length * 22) + 'ms'; }
            day.append(c);
          }
          if (unit === 1) day.append(make('span', '', (i / 5 | 0) * 7 + i % 5 + 1));
          grid.append(day);
        }
        sheet.append(grid); sheets.append(sheet);
      }
      const key = make('ul', 'key2');
      order.forEach(d => { const li = make('li', d === first ? 'first' : ''), dot = make('i'); dot.style.background = colour(d); li.append(dot, make('span', '', label(d)), make('b', '', days(d))); key.append(li); });
      box.replaceChildren(sheets, key);
      fresh = null;
      const show = Math.round(total / 4), put = (a, s) => { const e = scope.querySelector(`[data-${a}]`); if (e) e.textContent = s; };
      put('total', tasks.length ? t('Together: %d.').replace('%d', `${half(show)} ${word(show)}`) : '');
      put('unit', unit > 1 ? t('One square is %n working days.').replace('%n', unit) : '');
      // What the first task costs in a year: twelve such months, rounded so it does not look more exact than it is
      const year = first ? hours(first) * 12 / 8 : 0, round = year >= 20 ? Math.round(year / 10) * 10 : Math.max(1, Math.round(year));
      put('year', t(round === 1 ? 'About 1 working day a year' : 'About %d working days a year').replace('%d', round));
      put('task', first ? t('go into one task: %t.').replace('%t', label(first)) : '');
      const cost = scope.querySelector('[data-cost]'); if (cost) cost.hidden = !first;
      if (table) window.FIRST_TASK = first && { name: label(first), days: days(first), own: !first.sample };
      const about = scope.querySelector('[data-about]'); if (about) about.hidden = !tasks.some(d => d.sample);
      const claim = scope.querySelector('[data-claim]'); if (claim) claim.hidden = !pristine;
    }

    function list() {
      if (!table) return;
      const first = best();
      table.querySelector('tbody').replaceChildren(...sorted().map(d => {
        const r = make('tr', d === first ? 'first' : ''), name = label(d);
        [name, days(d), t(thought(d) || (d === first ? 'Look here first.' : 'Worth a closer look.'))].forEach(s => { r.insertCell().textContent = s; });
        const b = make('button', 'drop', t('Remove')); b.type = 'button'; b.setAttribute('aria-label', `${t('Remove')}: ${name}`);
        b.onclick = () => { tasks.splice(tasks.indexOf(d), 1); pristine = false; all(); (table.querySelector('.drop') || document.getElementById('mt-name')).focus(); };
        r.insertCell().append(b); return r;
      }));
      document.getElementById('mt-clear').hidden = !tasks.some(d => d.sample);
      document.getElementById('mt-empty').hidden = tasks.length > 0;
      table.hidden = !tasks.length;
    }
    // The 3D view (blocks.js) reads the same tasks
    function share() {
      const first = best();
      window.MONTH = sorted().map(d => ({ id: d.slot + d.name, name: label(d), halves: halves(d), days: days(d), short: hours(d) < 2 ? '<½' : half(halves(d)), colour: d === first ? FIRST : COLOURS[d.slot], first: d === first, leave: !!thought(d), says: t(thought(d) || (d === first ? 'Look here first.' : 'Worth a closer look.')) }));
      if (fresh) window.MONTH.fresh = fresh.slot + fresh.name;
      document.dispatchEvent(new Event('month'));
    }
    function all() { if (table) share(); draw(); list(); }

    if (table) {
      const form = document.getElementById('mt'), note = document.getElementById('mt-note');
      let message = '';
      const tell = s => { message = s; note.textContent = s && t(s); };
      form.addEventListener('submit', e => {
        e.preventDefault();
        const f = new FormData(form), name = f.get('task').trim();
        if (!name) return;
        if (tasks.length >= LIMIT) { tell('The planner is full. Remove a task first.'); return; }
        fresh = { name, n: +f.get('n'), m: +f.get('m'), c: +f.get('c'), slot: COLOURS.findIndex((_, i) => !tasks.some(d => d.slot === i)) };
        tasks.push(fresh); pristine = false; all(); tell('Added. See what the month says below.');
        document.getElementById('mt-name').value = '';
      });
      document.getElementById('mt-clear').onclick = () => { for (let i = tasks.length; i--;) if (tasks[i].sample) tasks.splice(i, 1); pristine = false; all(); document.getElementById('mt-name').focus(); };
      // Example companies: switching one replaces the sample tasks and keeps the visitor's own
      const picks = [...document.querySelectorAll('[data-example]')];
      const press = () => picks.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.example === box.dataset.plan && tasks.some(d => d.sample))));
      picks.forEach(b => b.addEventListener('click', () => {
        const own = tasks.filter(d => !d.sample), free = COLOURS.map((_, i) => i).filter(i => !own.some(d => d.slot === i));
        box.dataset.plan = b.dataset.example;
        tasks.splice(0, tasks.length, ...EXAMPLES[b.dataset.example].slice(0, LIMIT - own.length).map(([name, n, m, c], i) => ({ name, n, m, c, slot: free[i], sample: true })), ...own);
        tell(''); all(); press();
      }));
      document.addEventListener('month', press);
      new MutationObserver(() => tell(message)).observe(document.documentElement, { attributeFilter: ['lang'] });
    }
    new MutationObserver(all).observe(document.documentElement, { attributeFilter: ['lang'] });
    all();
  }
  document.querySelectorAll('[data-plan]').forEach(build);

}
