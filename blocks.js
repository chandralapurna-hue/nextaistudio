// The month as solid blocks: one tower for each task in the planner, one block for each working day.
// three.js (vendor/three.js) is fetched only when this part of the page comes near the screen.
{
  const band = document.getElementById('blocks'), box = band.querySelector('.scene'), panel = band.querySelector('.pick');
  const t = s => (window.TEXTS_REF[document.documentElement.lang] || {})[s] ?? s;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const put = (k, s) => { const e = band.querySelector(`[data-${k}]`); if (e.textContent !== s) e.textContent = s; };
  let month = [], chosen = 0, scene3d = null;

  const works = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();

  function caption() {
    const d = month[chosen]; if (!d) return;
    put('name', d.name); put('days', d.days); put('says', d.says);
    panel.classList.toggle('first', d.first);
  }
  function choose(i) { chosen = (i + month.length) % month.length; caption(); scene3d?.mark(); }
  function update() {
    const was = month[chosen]?.id;
    month = window.MONTH || [];
    chosen = Math.max(0, month.findIndex(d => d.id === was));
    if (month.fresh) chosen = Math.max(0, month.findIndex(d => d.id === month.fresh));
    band.hidden = !works || !month.length;
    const unit = Math.max(1, Math.ceil(Math.max(0, ...month.map(d => d.halves)) / 40));
    put('unit', unit > 1 ? t('One block is %n working days.').replace('%n', unit) : t('One block is one working day.'));
    caption(); scene3d?.build(unit);
    band.dataset.unit = unit;
  }
  band.querySelector('[data-prev]').onclick = () => choose(chosen - 1);
  band.querySelector('[data-next]').onclick = () => choose(chosen + 1);
  document.addEventListener('month', update);
  update();

  const near = new IntersectionObserver(list => {
    if (!list.at(-1).isIntersecting) return;
    near.disconnect();
    const s = document.createElement('script');
    s.src = 'vendor/three.js';
    s.onload = () => { try { scene3d = start(window.THREE); scene3d.build(+band.dataset.unit || 1); } catch { band.hidden = true; } };
    s.onerror = () => { band.hidden = true; };
    document.head.append(s);
  }, { rootMargin: '500px' });
  if (works) near.observe(band);

  function start(T) {
    const WIDE = 1.5, TALL = .5, DROP = 650;
    const gl = new T.WebGLRenderer({ antialias: true, alpha: true });
    gl.setPixelRatio(Math.min(2, devicePixelRatio));
    gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap;
    gl.domElement.setAttribute('aria-hidden', 'true');
    const tags = document.createElement('div'); tags.className = 'tags'; tags.setAttribute('aria-hidden', 'true');
    box.append(gl.domElement, tags);

    const scene = new T.Scene(), camera = new T.PerspectiveCamera(26, 1, .1, 200), turn = new T.Group();
    const room = new T.PMREMGenerator(gl); scene.environment = room.fromScene(new T.RoomEnvironment(), .04).texture; scene.environmentIntensity = .55;
    const sun = new T.DirectionalLight('#fff6df', 2.4); sun.position.set(-7, 14, 9); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.bias = -.0005;
    Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 40 });
    const floor = new T.Mesh(new T.PlaneGeometry(80, 80), new T.ShadowMaterial({ opacity: .38 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
    const ring = new T.Mesh(new T.RingGeometry(1.28, 1.36, 4, 1, Math.PI / 4), new T.MeshBasicMaterial({ color: '#fff', side: T.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = .02;
    turn.add(ring); scene.add(sun, new T.HemisphereLight('#dff3ec', '#0E2B26', .5), floor, turn);
    const full = new T.RoundedBoxGeometry(WIDE, TALL - .05, WIDE, 3, .07), part = new T.RoundedBoxGeometry(WIDE, TALL / 2 - .05, WIDE, 3, .07);

    let towers = [], angle = -.5, falling = [], began = 0, queued = false, seen = false, unit = 1, sizes = new Map();

    function build(u) {
      const before = u === unit ? sizes : new Map(); unit = u; sizes = new Map();
      towers.forEach(w => { turn.remove(w.group); w.skin.dispose(); w.tag.remove(); });
      falling = [];
      const across = box.clientWidth < 520 && month.length > 3 ? Math.ceil(month.length / 2) : month.length, deep = Math.ceil(month.length / across);
      towers = month.map((d, i) => {
        const group = new T.Group(), row = i / across | 0, inRow = Math.min(across, month.length - row * across);
        group.position.set((i % across - (inRow - 1) / 2) * 2.25, 0, (row - (deep - 1) / 2) * 2.6);
        // Solid: worth a look. See-through: a task to leave alone.
        const skin = new T.MeshStandardMaterial({ color: d.colour, roughness: d.leave ? .08 : .42, metalness: 0, transparent: d.leave, opacity: d.leave ? .34 : 1, depthWrite: !d.leave });
        const count = unit > 1 ? Math.max(1, Math.round(d.halves / 2 / unit)) : Math.ceil(d.halves / 2), odd = unit === 1 && d.halves % 2;
        for (let k = 0; k < count; k++) {
          const small = odd && k === count - 1, m = new T.Mesh(small ? part : full, skin);
          m.position.y = k * TALL + (small ? TALL / 4 : TALL / 2); m.castShadow = !d.leave; m.receiveShadow = true; m.userData.i = i;
          group.add(m);
          if (!calm && before.get(d.id) !== d.halves) falling.push({ m, y: m.position.y, wait: i * 90 + k * 45 });
        }
        sizes.set(d.id, d.halves);
        const tag = document.createElement('span'); tag.textContent = d.short; tags.append(tag);
        turn.add(group);
        return { group, skin, tag, top: (odd ? count - .5 : count) * TALL };
      });
      falling.forEach(f => { f.m.visible = false; }); began = 0;
      mark(); size();
    }
    function mark() { const w = towers[chosen]; ring.visible = !!w; if (w) ring.position.set(w.group.position.x, .02, w.group.position.z); towers.forEach((v, i) => v.tag.classList.toggle('on', i === chosen)); ask(); }

    function size() {
      const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
      gl.setSize(w, h, false); camera.aspect = w / h;
      const reach = Math.max(1.6, ...towers.map(v => Math.hypot(v.group.position.x, v.group.position.z) + 1.1)), high = Math.max(2, ...towers.map(v => v.top)) + .8;
      const half = Math.tan(camera.fov * Math.PI / 360), away = Math.max(high / 2 / half * 1.3, reach / (half * camera.aspect) * 1.02) + reach * .5;
      camera.position.set(0, high * .5 + away * .3, away); camera.lookAt(0, high * .4, 0); camera.updateProjectionMatrix();
      ask();
    }
    function ask() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
    function frame(now) {
      queued = false;
      let moving = false, open = 0;
      if (falling.length && seen) {
        began ||= now;
        falling.forEach(f => { const p = Math.min(1, Math.max(0, (now - began - f.wait) / DROP)); f.m.visible = p > 0; f.m.position.y = f.y + (1 - p) ** 3 * 5; if (p < 1) moving = true; });
        open = Math.max(0, 1 - (now - began) / 1600) ** 3 * -.5;
        if (open) moving = true;
        if (!moving) falling = [];
      }
      turn.rotation.y = angle + open;
      gl.render(scene, camera);
      const p = new T.Vector3(), w = box.clientWidth, h = box.clientHeight;
      towers.forEach(v => { v.group.getWorldPosition(p); p.y = v.top + .25; p.project(camera); v.tag.style.transform = `translate(${(p.x + 1) / 2 * w}px,${(1 - p.y) / 2 * h}px) translate(-50%,-100%)`; });
      if (moving) ask();
    }

    // Drag sideways to turn; a click without a drag picks a tower
    let from = null;
    const view = gl.domElement, ray = new T.Raycaster();
    view.addEventListener('pointerdown', e => { from = { x: e.clientX, a: angle, far: 0 }; view.setPointerCapture(e.pointerId); });
    view.addEventListener('pointermove', e => { if (!from) return; const d = e.clientX - from.x; from.far = Math.max(from.far, Math.abs(d)); angle = from.a + d * .008; ask(); });
    view.addEventListener('pointercancel', () => { from = null; });
    view.addEventListener('pointerup', e => {
      if (from && from.far < 6) {
        const r = view.getBoundingClientRect();
        ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera);
        const hit = ray.intersectObjects(towers.map(v => v.group))[0]; if (hit) choose(hit.object.userData.i);
      }
      from = null;
    });
    let wide = box.clientWidth;
    new ResizeObserver(() => { const w = box.clientWidth; if (!w) return; if (w < 520 !== wide < 520) build(unit); wide = w; size(); }).observe(box);
    new IntersectionObserver(list => { seen = list.at(-1).isIntersecting; if (seen) ask(); }, { threshold: .3 }).observe(box);
    return { build, mark };
  }
}
