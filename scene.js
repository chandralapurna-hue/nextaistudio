// Glass blocks. Home: twenty tasks, one of them lit. Services: four steps. About: two founders.
// Workshops: a team around one table. Careers: something being built, block by block.
// three.js is fetched only when a page with a scene is open. One canvas moves between the pages.
{
  const hosts = [...document.querySelectorAll('[data-scene]')], calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const works = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const drop = () => hosts.forEach(h => { h.hidden = true; });
  let show = null, asked = false;
  const open = () => hosts.find(h => !h.closest('section').hidden);
  function go() {
    const host = open(); if (!host) return;
    if (show) return show(host);
    if (asked) return; asked = true;
    const s = document.createElement('script'); s.src = 'vendor/three.js';
    s.onload = () => { try { show = start(window.THREE); go(); } catch (e) { console.warn(e); drop(); } };
    s.onerror = drop; document.head.append(s);
  }
  if (works) { addEventListener('hashchange', () => requestAnimationFrame(go)); go(); } else drop();

  // Each block: x, z, resting height, block height, and what it is made of
  const LAYOUTS = {
    field: () => Array.from({ length: 20 }, (_, i) => { const x = i % 5, z = i / 5 | 0, lit = i === 12; return { x: (x - 2) * 1.14, z: (z - 1.5) * 1.14, y: lit ? .95 : [0, .14, .05, .22, .1, .28, .02][(i * 3) % 7], h: .62, kind: lit ? 'lit' : 'glass' }; }),
    steps: () => [0, 1, 2, 3].map(i => ({ x: (i - 1.5) * 1.3, z: 0, y: 0, h: .5 + i * .55, kind: i === 2 ? 'lit' : 'glass' })),
    table: () => [...Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2; return { x: Math.cos(a) * 2.15, z: Math.sin(a) * 2.15, y: 0, h: [.9, 1.15, .8, 1.05][i % 4], kind: 'glass' }; }), { x: 0, z: 0, y: .3, h: .62, kind: 'lit' }],
    tower: () => [...[[-1.06, 0], [0, 0], [1.06, 0], [-.53, 1.06], [.53, 1.06]].map(([x, z]) => ({ x, z: z - .4, y: 0, h: .8, kind: 'glass' })), { x: -.53, z: -.1, y: .84, h: .8, kind: 'glass' }, { x: .53, z: -.1, y: .84, h: .8, kind: 'glass' }, { x: 0, z: -.1, y: 1.85, h: .8, kind: 'lit' }],
    pair: () => [{ x: -.62, z: .25, y: 0, h: 1.9, kind: 'lit' }, { x: .62, z: -.25, y: 0, h: 1.9, kind: 'lit' }]
  };

  function start(T) {
    const gl = new T.WebGLRenderer({ antialias: true }), view = gl.domElement;
    gl.setPixelRatio(Math.min(1.75, devicePixelRatio)); view.setAttribute('aria-hidden', 'true');
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(24, 1, .1, 100), turn = new T.Group();
    const room = new T.PMREMGenerator(gl).fromScene(new T.RoomEnvironment(), .03).texture; scene.environment = room; scene.environmentIntensity = .9;
    const sun = new T.DirectionalLight('#fff', 1.5); sun.position.set(-5, 9, 6);
    const lamp = new T.PointLight('#fff', 5, 7);
    // The floor is a soft pool of light that fades into the page colour
    const pool = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), tex = new T.CanvasTexture(pool); tex.colorSpace = T.SRGBColorSpace;
    const floor = new T.Mesh(new T.PlaneGeometry(15, 15), new T.MeshBasicMaterial({ map: tex })); floor.rotation.x = -Math.PI / 2; floor.position.y = -.03;
    scene.add(sun, lamp, floor, turn);
    // Two thin layers, inside and outside, so the blocks behind show through
    const pane = side => new T.MeshPhysicalMaterial({ side, transparent: true, depthWrite: false, opacity: side === T.BackSide ? .3 : .26, roughness: .06, metalness: 0, clearcoat: 1, clearcoatRoughness: .04, iridescence: .35, iridescenceIOR: 1.3 });
    const glass = pane(T.FrontSide), inner = pane(T.BackSide);
    // Clear faces with bright rounded edges, the way real glass catches light
    for (const m of [glass, inner]) m.onBeforeCompile = p => {
      p.vertexShader = p.vertexShader.replace('void main() {', 'varying vec3 vFace;\nvoid main() { vFace = normal;');
      p.fragmentShader = p.fragmentShader.replace('void main() {', 'varying vec3 vFace;\nvoid main() {').replace('#include <dithering_fragment>', `#include <dithering_fragment>
        vec3 f = abs(normalize(vFace)); float edge = smoothstep(.02, .24, 1. - max(f.x, max(f.y, f.z)));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.), edge * .72); gl_FragColor.a = mix(${m === glass ? '.30' : '.24'}, ${m === glass ? '.80' : '.46'}, edge);`);
    };
    const lit = new T.MeshPhysicalMaterial({ roughness: .3, clearcoat: 1, clearcoatRoughness: .12, emissiveIntensity: .1, envMap: room, envMapIntensity: .42 });
    let host, blocks = [], began = 0, seen = true, queued = false, aim = { x: 0, y: 0 }, at = { x: 0, y: 0 }, over = null, high = 1;

    function paint() {
      const deep = css('--sky'); scene.background = new T.Color(deep);
      const g = pool.getContext('2d'), r = g.createRadialGradient(128, 128, 0, 128, 128, 126); r.addColorStop(0, css('--pool')); r.addColorStop(1, deep);
      g.fillStyle = deep; g.fillRect(0, 0, 256, 256); g.fillStyle = r; g.fillRect(0, 0, 256, 256); tex.needsUpdate = true;
      glass.color.set(css('--pane')); inner.color.set(css('--pane')); lit.color.set(css('--hot')); lit.emissive.set(css('--hot')); lamp.color.set(css('--hot'));
      ask();
    }
    function build() {
      blocks.forEach(b => { turn.remove(b.m); b.m.geometry.dispose(); });
      blocks = LAYOUTS[host.dataset.scene]().map((d, i) => {
        const m = new T.Mesh(new T.RoundedBoxGeometry(1, d.h, 1, 5, .11), d.kind === 'lit' ? lit : glass);
        m.position.set(d.x, d.y + d.h / 2, d.z); m.userData.i = i; turn.add(m);
        if (d.kind === 'glass') { const back = new T.Mesh(m.geometry, inner); back.raycast = () => {}; back.renderOrder = -1; m.add(back); }
        return { ...d, m, lift: 0 };
      });
      const l = blocks.find(b => b.kind === 'lit'); lamp.position.set(l.x, l.y + .1, l.z);
      high = Math.max(...blocks.map(b => b.y + b.h)); began = 0; over = null; size();
    }
    function size() {
      const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
      gl.setSize(w, h, false); camera.aspect = w / h;
      const reach = Math.max(...blocks.map(b => Math.hypot(b.x, b.z))) + .75, half = Math.tan(camera.fov * Math.PI / 360);
      floor.scale.setScalar(reach * 3.3 / 15);
      const away = Math.max(reach / (half * camera.aspect), (reach * .62 + high * .5) / half) * (host.dataset.scene === 'pair' ? 1.42 : 1.08);
      camera.position.set(0, away * .56 + high / 2, away * .83); camera.lookAt(0, high * .42, 0); camera.updateProjectionMatrix(); ask();
    }
    function ask() { if (!queued && seen) { queued = true; requestAnimationFrame(frame); } }
    function frame(now) {
      queued = false; began ||= now;
      const time = calm ? 9999 : now - began; let moving = time < 2100;
      blocks.forEach((b, i) => {
        // The lit block rises last, after the others have settled
        const wait = b.kind === 'lit' ? 750 : i * 28, p = Math.min(1, Math.max(0, (time - wait) / 1100)), ease = 1 - (1 - p) ** 4;
        const want = b === over ? .22 : 0; b.lift += (want - b.lift) * (calm ? 1 : .16); if (Math.abs(want - b.lift) > .002) moving = true;
        b.m.position.y = b.h / 2 + (b.kind === 'lit' ? b.y * ease : b.y - (1 - ease) * .5) + b.lift;
      });
      for (const k of ['x', 'y']) { at[k] += (aim[k] - at[k]) * (calm ? 1 : .08); if (Math.abs(aim[k] - at[k]) > .001) moving = true; }
      turn.rotation.y = (host.dataset.scene === 'steps' ? -.38 : -.62) + at.x * .3; turn.rotation.x = at.y * .07;
      gl.render(scene, camera); if (moving) ask();
    }
    const ray = new T.Raycaster();
    view.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const r = view.getBoundingClientRect(); aim = { x: (e.clientX - r.left) / r.width * 2 - 1, y: (e.clientY - r.top) / r.height * 2 - 1 };
      ray.setFromCamera(new T.Vector2(aim.x, -aim.y), camera); const hit = ray.intersectObjects(blocks.map(b => b.m))[0]; over = hit ? blocks[hit.object.userData.i] : null; ask();
    });
    view.addEventListener('pointerleave', () => { aim = { x: 0, y: 0 }; over = null; ask(); });
    const fit = new ResizeObserver(() => size()), look = new IntersectionObserver(l => { seen = l.at(-1).isIntersecting; ask(); });
    document.addEventListener('palette', paint); paint();
    return h => { if (h === host) return; if (host) { fit.unobserve(host); look.unobserve(host); } host = h; h.prepend(view); build(); fit.observe(h); look.observe(h); };
  }
}
