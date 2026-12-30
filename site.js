// Set this to the founders' mailbox. While it is empty, the form tells visitors that nothing was sent.
const CONTACT_EMAIL = '';

{
  const $ = s => document.querySelector(s), views = [...document.querySelectorAll('main>section')];
  document.documentElement.classList.add('js');

  // Languages: English is in the page itself, the others are in i18n.js.
  let lang = 'en', view;
  const tr = s => lang === 'en' ? s : TEXTS[lang][s] ?? s;
  const said = new Map();
  const say = (el, s) => { said.set(el, s); el.textContent = tr(s); };

  // Pages: one section is shown at a time, chosen by the address hash.
  const parent = { 'seeing-first': 'insights', 'worked-example': 'insights', 'count-the-hours': 'insights', 'when-not': 'insights', data: 'insights', 'one-week-test': 'insights', careers: 'about', summary: 'services' };
  function closeMenu() { $('#nav').classList.remove('open'); $('#menu').setAttribute('aria-expanded', 'false'); }
  function setTitle() { document.title = view.id === 'home' ? 'Protobytly AI' : tr(view.dataset.title) + ' | Protobytly AI'; }
  function route(first) {
    const id = location.hash.slice(1);
    if (id === 'main') return;
    view = views.find(v => v.id === id) || views[0];
    views.forEach(v => { v.hidden = v !== view; });
    setTitle();
    const here = '#' + (parent[view.id] || view.id);
    document.querySelectorAll('#nav a').forEach(a => a.getAttribute('href') === here ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    closeMenu();
    scrollTo({ top: 0, behavior: 'instant' });
    if (first !== true) $('#main').focus({ preventScroll: true });
  }
  addEventListener('hashchange', route);
  route(true);
  addEventListener('load', () => requestAnimationFrame(() => scrollTo({ top: 0, behavior: 'instant' })));
  $('#menu').addEventListener('click', () => $('#menu').setAttribute('aria-expanded', String($('#nav').classList.toggle('open'))));
  $('#nav').addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

  // Forms: each opens the visitor's email program with the message filled in.
  function mailForm(id, subject, body) {
    $('#' + id).addEventListener('submit', e => {
      e.preventDefault();
      const d = new FormData(e.target), note = $(`#${id}-note`);
      if (!CONTACT_EMAIL) { say(note, 'This is a concept preview, so nothing has been sent.'); return; }
      location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject(d))}&body=${encodeURIComponent(body(d))}`;
      said.delete(note);
      note.textContent = `${tr('Your email program should open with the message ready to send. If it does not, write to:')} ${CONTACT_EMAIL}`;
    });
  }
  mailForm('cf', d => 'Call request: ' + d.get('company'), d => `${d.get('message')}\n\n${d.get('name')}\n${d.get('company')}, ${d.get('size')} employees\n${d.get('email')}`);
  mailForm('af', d => 'Specialist introduction: ' + d.get('name'), d => `${d.get('message')}\n\n${d.get('name')}, ${d.get('place')}\n${d.get('email')}\n${d.get('link')}`);

  // Links within a page, which must not change the page shown
  document.querySelectorAll('[data-jump]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); $(a.getAttribute('href')).scrollIntoView(); }));

  // "Talk about this task" starts the message on the contact page, unless the visitor has already written one
  let started = '';
  $('[data-take]').addEventListener('click', () => {
    const d = window.FIRST_TASK, box = $('#cf-msg'); if (!d || (box.value && box.value !== started)) return;
    box.value = started = tr(d.own ? 'We would like to talk about this task: %t. It takes us about %d a month.' : 'We would like to talk about a task like this one: %t.').replace('%t', d.name).replace('%d', d.days);
  });

  // One-page summary: print it, or open an email with its text. The visitor chooses who gets it.
  $('[data-print]').addEventListener('click', () => print());
  $('[data-mail]').addEventListener('click', () => {
    const page = $('#summary'), lines = [...page.querySelectorAll('.sum>div')].map(d => d.querySelector('h2').textContent + '\n' + [...d.querySelectorAll('li')].map(l => '- ' + [...l.children].map(c => c.textContent).join(', ') + (l.children.length ? '' : l.textContent)).join('\n'));
    location.href = `mailto:?subject=${encodeURIComponent('Protobytly AI')}&body=${encodeURIComponent([page.querySelector('.lead').textContent, ...lines].join('\n\n'))}`;
  });

  // Links to the planner open it and bring it into view
  document.querySelectorAll('[data-own]').forEach(a => a.addEventListener('click', () => addEventListener('hashchange', () => { $('.own').open = true; $('.own').scrollIntoView({ block: 'start' }); $('#mt-name').focus({ preventScroll: true }); }, { once: true })));

  // Prototype preview: approving changes the status, and only on this page
  document.querySelectorAll('[data-approve]').forEach(b => b.addEventListener('click', () => {
    const done = b.closest('.reply').classList.toggle('done');
    say(b.closest('.row').querySelector('.tag'), done ? 'Approved. In a real system, the reply would now be sent.' : 'Waiting for approval');
    say(b, done ? 'Start again' : 'Approve');
  }));

  // Language switch. Remembers every English text once, then swaps texts in place.
  const parts = [], attrs = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) {
    const key = n.data.replace(/\s+/g, ' ').trim();
    if (key && !n.parentElement.closest('script,.verdict,.note,.lang')) parts.push([n, key, n.data.match(/^\s*/)[0], n.data.match(/\s*$/)[0]]);
  }
  document.querySelectorAll('[alt],[aria-label],[data-l]').forEach(e => ['alt', 'aria-label', 'data-l'].forEach(a => { if (e.hasAttribute(a)) attrs.push([e, a, e.getAttribute(a)]); }));
  document.querySelectorAll('option:not([value])').forEach(o => { o.value = o.textContent; });
  function speak(l) {
    lang = l;
    document.documentElement.lang = l;
    parts.forEach(([n, key, before, after]) => { n.data = before + tr(key) + after; });
    attrs.forEach(([e, a, s]) => e.setAttribute(a, tr(s)));
    said.forEach((s, el) => { el.textContent = tr(s); });
    document.querySelectorAll('.lang button').forEach(b => b.setAttribute('aria-pressed', String(b.lang === l)));
    setTitle();
  }
  document.querySelector('.lang').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    speak(b.lang);
    try { localStorage.setItem('lang', b.lang); } catch { /* storage may be blocked; the switch still works */ }
  });
  let stored;
  try { stored = localStorage.getItem('lang'); } catch { /* use the browser language */ }
  // First visit: the first browser language the site has. After that, the visitor's own choice.
  const first = (navigator.languages ?? []).map(l => l.slice(0, 2)).find(l => l === 'en' || Object.hasOwn(TEXTS, l));
  speak(stored === 'en' || Object.hasOwn(TEXTS, stored ?? '') ? stored : first ?? 'en');
}
