// Liquid glass. Every browser gets the blurred, tinted glass from styles.css.
// Browsers built on Chromium can also bend what is behind the edge, using a small displacement map per element.
if (navigator.userAgentData?.brands.some(b => b.brand === 'Chromium') && !matchMedia('(prefers-reduced-transparency:reduce)').matches) {
  const NS = 'http://www.w3.org/2000/svg', make = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const defs = make('svg', { width: 0, height: 0, 'aria-hidden': 'true', style: 'position:absolute' });
  document.body.append(defs);

  // Red shifts sideways and green shifts up or down; 128 means "leave this point alone".
  function lens(w, h, r, rim) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const px = x + .5 - w / 2, py = y + .5 - h / 2, qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (h / 2 - r);
      const inside = -(Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r);
      let nx = qx > 0 && qy > 0 ? qx : qx > qy ? 1 : 0, ny = qx > 0 && qy > 0 ? qy : qx > qy ? 0 : 1;
      const l = Math.hypot(nx, ny) || 1, bend = Math.max(0, 1 - Math.max(0, inside) / rim) ** 2, i = (y * w + x) * 4;
      img.data[i] = 128 - Math.sign(px) * nx / l * bend * 127; img.data[i + 1] = 128 - Math.sign(py) * ny / l * bend * 127; img.data[i + 2] = 128; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0); return c.toDataURL();
  }
  document.querySelectorAll('.glass').forEach((el, i) => {
    const f = make('filter', { id: 'glass' + i, x: 0, y: 0, 'color-interpolation-filters': 'sRGB', filterUnits: 'userSpaceOnUse' });
    const map = make('feImage', { result: 'map', x: 0, y: 0, preserveAspectRatio: 'none' });
    f.append(map, make('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: el.dataset.blur || 5, result: 'soft' }), make('feDisplacementMap', { in: 'soft', in2: 'map', scale: el.dataset.bend || 60, xChannelSelector: 'R', yChannelSelector: 'G' }));
    defs.append(f);
    let last = '';
    new ResizeObserver(() => {
      const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight); if (!w || !h || last === w + 'x' + h) return;
      last = w + 'x' + h;
      const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, h / 2, w / 2);
      [f, map].forEach(e => { e.setAttribute('width', w); e.setAttribute('height', h); });
      map.setAttribute('href', lens(w, h, r, Math.min(26, h / 2.4)));
      el.style.backdropFilter = `url(#glass${i}) saturate(1.5)`;
    }).observe(el);
  });
}
