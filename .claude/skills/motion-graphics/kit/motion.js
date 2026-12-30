// Motion kit: every function is a pure function of time `t` (seconds).
// No requestAnimationFrame state, no Math.random: any frame renders on its own,
// which is what makes sub-frame motion blur and parallel rendering possible.
(function (root) {
  let W = 1920, H = 1080, FONT = '"Schibsted Grotesk", sans-serif';
  const TAU = Math.PI * 2;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, p) => a + (b - a) * p;
  const E = {
    lin: p => p,
    out: p => 1 - Math.pow(1 - p, 3),
    outExpo: p => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p)),
    in: p => p * p * p,
    inOut: p => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
    back: p => 1 + 2.4 * Math.pow(p - 1, 3) + 1.4 * Math.pow(p - 1, 2),
  };
  // Eased 0..1 progress of a move that starts at `at` and lasts `dur`.
  const tw = (t, at, dur, ease = E.out) => ease(clamp((t - at) / dur));
  // Damped pulse: 0 before `at`, kicks, then settles to 0. For squash and recoil.
  const kick = (t, at, freq = 5, decay = 9) =>
    t < at ? 0 : Math.sin((t - at) * freq * TAU) * Math.exp(-(t - at) * decay);
  const rnd = seed => { const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const mix = (a, b, p) => {
    const f = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const A = f(a), B = f(b);
    return '#' + A.map((v, i) => Math.round(lerp(v, B[i], clamp(p))).toString(16).padStart(2, '0')).join('');
  };
  const scratch = {};
  const layer = (name, w = W, h = H) => {
    const c = scratch[name] || (scratch[name] = document.createElement('canvas'));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const g = c.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, w, h);
    return g;
  };
  const withState = (g, fn) => { g.save(); fn(); g.restore(); };
  const shadow = (g, color, blur, x, y) => { g.shadowColor = color; g.shadowBlur = blur; g.shadowOffsetX = x; g.shadowOffsetY = y; };

  // ---------- stage ----------
  function background(g, [inner, outer]) {
    const r = g.createRadialGradient(W * .42, H * .62, 80, W * .5, H * .5, W * .68);
    r.addColorStop(0, inner); r.addColorStop(1, outer);
    g.fillStyle = r; g.fillRect(0, 0, W, H);
  }
  // Out-of-focus droplets at the edges: they keep holds from looking frozen.
  function droplets(g, t, color, n = 9, scale = 1) {
    for (let i = 0; i < n; i++) {
      const side = i % 2, x = side ? W - 60 - rnd(i) * 170 : 50 + rnd(i) * 170;
      const y = 200 + rnd(i + 20) * 740 + Math.sin(t * .8 + i * 2) * 22;
      const r = (13 + rnd(i + 40) * 20) * (1 + .12 * Math.sin(t * 1.3 + i)) * scale;
      if (r > .5) ball(g, x + Math.cos(t * .6 + i) * 10, y, r, color, .45 + rnd(i + 60) * .4);
    }
  }
  function ball(g, x, y, r, color, alpha = 1) {
    withState(g, () => {
      g.globalAlpha *= alpha; shadow(g, 'rgba(40,60,90,.28)', r * .9, r * .5, r * .9);
      const f = g.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r);
      f.addColorStop(0, mix(color, '#ffffff', .6)); f.addColorStop(.35, color); f.addColorStop(1, mix(color, '#000000', .1));
      g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    });
  }

  // ---------- type ----------
  const SERIF = '"Instrument Serif", serif';
  // Units (words or letters) rise, unblur and fade in one by one, in space reserved
  // for the full line, so nothing already on screen shifts. Whole line exits up.
  // words: [{ text, at }]
  function headline(g, t, words, { out = 1e9, y = 170, size = 76, color = '#23262b', font = FONT, weight = 700,
    x = W / 2, gap = .25, rise = 34, dur = .22, italic = false } = {}) {
    if (t < words[0].at || t > out + .2) return;
    withState(g, () => {
      g.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${font}`;
      g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = color;
      const ws = words.map(w => g.measureText(w.text).width), sp = size * gap;
      let cx = x - (ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1)) / 2;
      const q = tw(t, out, .16, E.in);
      words.forEach((w, i) => {
        const p = tw(t, w.at, dur), a = tw(t, w.at, dur * .7, E.lin) * (1 - q);
        if (a > 0) withState(g, () => {
          const b = (1 - p) * 12 + q * 12;
          if (b > .3) g.filter = `blur(${b.toFixed(1)}px)`;
          g.globalAlpha *= a; g.fillText(w.text, cx, y + (1 - p) * rise - q * 26);
        });
        cx += ws[i] + sp;
      });
    });
  }
  const letters = (text, at, stagger = .035) => [...text].map((c, i) => ({ text: c, at: at + i * stagger }));
  // Delta number: arrives oversized and blurred, then snaps to size.
  function slam(g, t, text, x, y, color, { at, out = 1e9, size = 118 }) {
    if (t < at || t > out + .16) return;
    const p = tw(t, at, .16), q = tw(t, out, .15, E.in), s = lerp(1.55, 1, p) - .04 * kick(t, at + .14);
    withState(g, () => {
      const b = (1 - p) * 16 + q * 14; if (b > .3) g.filter = `blur(${b.toFixed(1)}px)`;
      g.globalAlpha *= tw(t, at, .12, E.lin) * (1 - q);
      g.translate(x, y - q * 14); g.scale(s, s); g.fillStyle = color;
      g.font = `700 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 0);
    });
  }
  function pill(g, x, y, text, color, p = 1) {
    if (p <= 0) return;
    withState(g, () => {
      g.translate(x, y); g.scale(p, p); g.font = `700 26px ${FONT}`;
      const w = g.measureText(text).width + 34;
      g.fillStyle = color; g.beginPath(); g.roundRect(-w / 2, -22, w, 44, 14); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 1);
    });
  }

  // ---------- hero coin ----------
  // Radius follows AREA, so the coin's size is an honest picture of its value.
  const radiusFor = (value, full, R) => R * Math.sqrt(value / full);
  const wedgePath = (g, r, a, half) => { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, a - half, a + half); g.closePath(); };
  function coinFace(g, r, color, label, face = 0, textColor) {
    const body = g.createLinearGradient(0, -r, 0, r);
    body.addColorStop(0, mix(color, '#ffffff', .12)); body.addColorStop(.5, color); body.addColorStop(1, mix(color, '#000000', .08));
    g.fillStyle = body; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
    withState(g, () => { // bevel: lit rim top-left, dark rim bottom-right
      g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip();
      g.lineWidth = r * .1; const rim = g.createLinearGradient(-r * .6, -r, r * .6, r);
      rim.addColorStop(0, 'rgba(255,255,255,.75)'); rim.addColorStop(.35, 'rgba(255,255,255,.08)');
      rim.addColorStop(.7, 'rgba(0,0,0,.05)'); rim.addColorStop(1, 'rgba(0,0,0,.22)');
      g.strokeStyle = rim; g.filter = `blur(${r * .025}px)`; g.beginPath(); g.arc(0, 0, r * .96, 0, TAU); g.stroke();
    });
    if (label && face < 1) withState(g, () => { // embossed text
      g.globalAlpha *= 1 - face; g.font = `700 ${r * .44}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = 'rgba(255,255,255,.35)'; g.fillText(label, 0, r * .03 + 3);
      g.fillStyle = textColor || mix(color, '#000000', .68); g.fillText(label, 0, r * .03);
    });
  }
  // cut: { angle, half }        clean wedge missing (half = half-angle, animate to 0 to heal)
  // bite: { angle, depth, t }   ragged burning bite, depth 0..1
  function coin(g, x, y, r, color, label, { cut, bite, squash = 0, face = 0, textColor } = {}) {
    const S = Math.ceil(r * 2.8), o = layer('coin', S, S);
    o.translate(S / 2, S / 2); coinFace(o, r, color, label, face, textColor);
    let edge;
    if (cut && cut.half > .002) { o.globalCompositeOperation = 'destination-out'; wedgePath(o, r * 1.2, cut.angle, cut.half); o.fill(); }
    if (bite && bite.depth > 0) {
      const br = r * .95, d = r + br - bite.depth * r * 1.05;
      const bx = Math.cos(bite.angle) * d, by = Math.sin(bite.angle) * d;
      edge = new Path2D();
      for (let i = 0; i <= 90; i++) {
        const a = i / 90 * TAU, n = Math.sin(a * 13 + bite.t * 9) * .02 + Math.sin(a * 29 - bite.t * 14) * .017 + Math.sin(a * 47) * .012;
        edge[i ? 'lineTo' : 'moveTo'](bx + Math.cos(a) * br * (1 + n), by + Math.sin(a) * br * (1 + n));
      }
      withState(o, () => { // glowing edge, painted only where the coin exists
        o.globalCompositeOperation = 'source-atop';
        [['rgba(120,40,0,.55)', .2], ['#ff9d2e', .11], ['#fff0b0', .05]].forEach(([c, w]) => { o.strokeStyle = c; o.lineWidth = r * w; o.stroke(edge); });
      });
      o.globalCompositeOperation = 'destination-out'; o.fill(edge);
    }
    withState(g, () => {
      g.translate(x, y); g.scale(1 + squash, 1 - squash);
      shadow(g, 'rgba(40,60,90,.35)', r * .28, r * .06, r * .16);
      g.drawImage(o.canvas, -S / 2, -S / 2);
    });
  }
  // The piece a `cut` removed. Draw it wherever it has travelled to.
  function slice(g, x, y, r, color, angle, half, { rot = 0, scale = 1, alpha = 1 } = {}) {
    if (scale <= .01 || alpha <= 0) return;
    withState(g, () => {
      const cx = Math.cos(angle) * r * .62, cy = Math.sin(angle) * r * .62; // spin about its centroid
      g.globalAlpha *= alpha; g.translate(x + cx, y + cy); g.rotate(rot); g.scale(scale, scale); g.translate(-cx, -cy);
      shadow(g, 'rgba(40,60,90,.3)', 20, 4, 12);
      const f = g.createLinearGradient(0, -r, r, r); f.addColorStop(0, mix(color, '#ffffff', .3)); f.addColorStop(1, mix(color, '#000000', .12));
      g.fillStyle = f; wedgePath(g, r, angle, half); g.fill();
      g.shadowColor = 'transparent'; g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.stroke();
    });
  }

  // ---------- villains ----------
  function eyes(g, t, r, look = -.4) {
    const blink = (t % 2.3) < .1 ? .12 : 1;
    [-1, 1].forEach(s => {
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(s * r * .34, 0, r * .25, r * .27 * blink, 0, 0, TAU); g.fill();
      g.fillStyle = '#17181c'; g.beginPath(); g.ellipse(s * r * .34 + look * r * .14, r * .02, r * .12, r * .13 * blink, 0, 0, TAU); g.fill();
    });
  }
  function flame(g, t, x, y, r, color, { alpha = 1, look = -.5 } = {}) {
    if (r <= 1 || alpha <= 0) return;
    withState(g, () => {
      g.globalAlpha *= alpha; g.translate(x, y); const w = Math.sin(t * 11) * r * .1, v = Math.sin(t * 17) * r * .05;
      const body = (k, c) => {
        g.fillStyle = c; g.beginPath(); g.moveTo(w * k, -r * 1.75 * k);
        g.bezierCurveTo(r * .25 * k + v, -r * 1.1 * k, r * k, -r * .75 * k, r * .98 * k, r * .1 * k);
        g.bezierCurveTo(r * .95 * k, r * .75 * k, r * .5 * k, r * k, 0, r * k);
        g.bezierCurveTo(-r * .5 * k, r * k, -r * .95 * k, r * .75 * k, -r * .98 * k, r * .1 * k);
        g.bezierCurveTo(-r * k, -r * .35 * k, -r * .62 * k + v, -r * .55 * k, -r * .5 * k, -r * 1.02 * k);
        g.bezierCurveTo(-r * .3 * k, -r * .8 * k, -r * .1 * k, -r * 1.2 * k, w * k, -r * 1.75 * k); g.fill();
      };
      const f = g.createLinearGradient(0, -r * 1.7, 0, r); f.addColorStop(0, mix(color, '#ffffff', .35)); f.addColorStop(1, color);
      shadow(g, 'rgba(40,60,90,.3)', 26, 6, 16); body(1, f); g.shadowColor = 'transparent';
      g.translate(0, r * .42); body(.5, mix(color, '#ffffff', .5)); g.translate(0, -r * .42);
      eyes(g, t, r, look);
    });
  }
  function vortex(g, t, x, y, r, color, alpha = 1) {
    if (r <= 1 || alpha <= 0) return;
    withState(g, () => {
      g.globalAlpha *= alpha; g.translate(x, y); g.rotate(-t * 2.6);
      const f = g.createRadialGradient(0, 0, 0, 0, 0, r); f.addColorStop(0, color); f.addColorStop(.7, color + '55'); f.addColorStop(1, color + '00');
      g.globalAlpha *= .7; g.fillStyle = f; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
      g.globalAlpha /= .7; g.strokeStyle = color; g.lineCap = 'round';
      for (let k = 0; k < 10; k++) for (let i = 0; i < 22; i++) {
        const a = j => k / 10 * TAU + Math.pow(j / 22, .7) * 2.4, q = j => r * j / 22;
        g.lineWidth = 1.5 + 5 * Math.sin((i + .5) / 22 * Math.PI);
        g.beginPath(); g.moveTo(Math.cos(a(i)) * q(i), Math.sin(a(i)) * q(i)); g.lineTo(Math.cos(a(i + 1)) * q(i + 1), Math.sin(a(i + 1)) * q(i + 1)); g.stroke();
      }
    });
  }
  // lid 0 closed..1 open, tape 0..1. Origin is the box centre.
  function box(g, x, y, w, h, label, { lid = 0, tape = 0, rot = 0, alpha = 1, color = '#d9a45b' } = {}) {
    withState(g, () => {
      g.globalAlpha *= alpha; g.translate(x, y); g.rotate(rot);
      if (lid > 0) withState(g, () => { // drawn behind the front face, hinged on the left corner
        g.translate(-w / 2, -h / 2); g.rotate(-lid * 2.45); g.fillStyle = mix(color, '#000000', .1); g.fillRect(0, -h * .3 * Math.min(1, lid * 4), w * .5, h * .3 * Math.min(1, lid * 4));
      });
      shadow(g, 'rgba(40,60,90,.35)', 30, 4, 18); g.fillStyle = color; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 6); g.fill(); g.shadowColor = 'transparent';
      g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(-w / 2, -h / 2, w, 5);
      if (tape > 0) { g.fillStyle = '#efe3c4'; g.fillRect(-w * .07, -h / 2 - 2, w * .14, h * .27 * tape); }
      g.rotate(-.05); g.strokeStyle = g.fillStyle = mix(color, '#000000', .42); g.lineWidth = 4; g.font = `700 32px ${FONT}`;
      g.textAlign = 'center'; g.textBaseline = 'middle'; const tws = g.measureText(label).width;
      g.strokeRect(-tws / 2 - 18, -14, tws + 36, 54); g.fillText(label, 0, 15);
    });
  }

  // ---------- accents (each lives well under a second) ----------
  function ring(g, t, at, x, y, r, color = '#8d7a66', dur = .45) {
    const p = (t - at) / dur; if (p <= 0 || p >= 1) return;
    withState(g, () => { g.globalAlpha *= (1 - p) * .7; g.strokeStyle = color; g.lineWidth = lerp(10, 1.5, p); g.beginPath(); g.arc(x, y, r * E.out(p), 0, TAU); g.stroke(); });
  }
  function burst(g, t, at, x, y, { n = 26, spread = 190, colors = ['#ffffff'], dur = .7, size = 8, gravity = 120, seed = 1 } = {}) {
    const p = (t - at) / dur; if (p <= 0 || p >= 1) return;
    for (let i = 0; i < n; i++) {
      const a = rnd(seed + i) * TAU, d = spread * (.3 + rnd(seed + i + 50) * .7) * E.out(p);
      withState(g, () => { g.globalAlpha *= 1 - p * p; g.fillStyle = colors[i % colors.length]; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d + gravity * p * p, size * (.4 + rnd(seed + i + 90)) * (1 - p * .6), 0, TAU); g.fill(); });
    }
  }
  function smoke(g, t, at, x, y, r = 60, dur = .5) {
    const p = (t - at) / dur; if (p <= 0 || p >= 1) return;
    withState(g, () => { g.filter = 'blur(3px)'; g.fillStyle = '#8f969e'; for (let i = 0; i < 4; i++) { g.globalAlpha = .4 * (1 - p) * Math.min(1, p * 6); g.beginPath(); g.arc(x + (i - 1.2) * r * .55 * (.5 + p), y - p * r * .9 + (i % 2) * r * .35, r * (.5 + p * .5) * (.7 + rnd(i) * .5), 0, TAU); g.fill(); } });
  }
  function speedlines(g, t, at, y, h, { dur = .32, n = 14, dir = 1, color = '#3c4450' } = {}) {
    const p = (t - at) / dur; if (p <= 0 || p >= 1) return;
    withState(g, () => { g.strokeStyle = color; for (let i = 0; i < n; i++) { const len = 240 + rnd(i) * 620, x = lerp(-600, W + 200, (rnd(i + 9) + p * .6) % 1), yy = y + (rnd(i + 30) - .5) * h; g.globalAlpha = Math.sin(p * Math.PI) * (.25 + rnd(i + 70) * .5); g.lineWidth = 1 + rnd(i + 3) * 3; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + len * dir, yy - len * .012); g.stroke(); } });
  }

  // ---------- transitions and morphs ----------
  // Liquid wipe: new background pours down behind the hero, with a tinted soft leading edge.
  function liquidWipe(g, t, at, dur, paint, tint = '#5fa79b') {
    const p = tw(t, at, dur, E.inOut); if (p <= 0) return;
    if (p >= 1) return paint(g);
    const edge = x => lerp(-190, H + 190, p) + Math.sin(x * .0042 + 1 + p * 3) * 55 + Math.sin(x * .0105 - p * 5) * 26;
    const m = layer('wipe');
    const body = (off, c, blur) => { m.filter = `blur(${blur}px)`; m.fillStyle = c; m.beginPath(); m.moveTo(-80, -300); for (let x = -80; x <= W + 80; x += 30) m.lineTo(x, edge(x) + off); m.lineTo(W + 80, -300); m.fill(); m.filter = 'none'; };
    body(-30, '#000', 22);
    const n = layer('wipePaint'); paint(n); // own layer: paint may draw many things
    m.globalCompositeOperation = 'source-in'; m.drawImage(n.canvas, 0, 0);
    m.globalCompositeOperation = 'destination-over'; body(70, tint, 24);
    g.drawImage(m.canvas, 0, 0);
  }
  // Capsule strokes. Describe every icon as the same number of capsules and any icon
  // can morph into any other: slider fill -> pause bars -> check mark.
  const cap = (x1, y1, x2, y2, w) => [x1, y1, x2, y2, w];
  const morph = (A, B, p) => A.map((c, i) => c.map((v, j) => lerp(v, B[i][j], p)));
  function capsules(g, caps, color) {
    const draw = (dx, dy, k, style) => caps.forEach(([a, b, c, d, w]) => { g.strokeStyle = style; g.lineWidth = w * k; g.lineCap = 'round'; g.beginPath(); g.moveTo(a + dx, b + dy); g.lineTo(c + dx + .01, d + dy); g.stroke(); });
    withState(g, () => { shadow(g, 'rgba(40,60,90,.35)', 24, 5, 16); draw(0, 0, 1, mix(color, '#000000', .1)); });
    draw(-1, -2, .88, color);
    withState(g, () => { g.filter = 'blur(3px)'; g.globalAlpha *= .5; caps.forEach(([a, b, c, d, w]) => { g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineWidth = w * .1; const o = w * .27; g.beginPath(); g.moveTo(a - o * .7, b - o); g.lineTo(c - o * .7 + .01, d - o); g.stroke(); }); });
  }
  function cursor(g, x, y, s = 1) {
    withState(g, () => { g.translate(x, y); g.scale(s, s); shadow(g, 'rgba(0,0,0,.35)', 8, 1, 4); g.fillStyle = '#17181c'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); [[0, 0], [0, 40], [10, 31], [17, 47], [24, 44], [17, 28], [30, 28]].forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](a, b)); g.closePath(); g.fill(); g.shadowColor = 'transparent'; g.stroke(); });
  }

  // ---------- frame ----------
  // Average `samples` sub-frames across a 180-degree shutter: real motion blur, for free, on everything.
  function renderFrame(ctx, scene, t, { fps = 60, samples = 6, shutter = .5 } = {}) {
    for (let i = 0; i < samples; i++) {
      const g = layer('sub'); scene(g, Math.max(0, t + (i / samples) * shutter / fps));
      ctx.globalAlpha = 1 / (i + 1); ctx.drawImage(g.canvas, 0, 0);
    }
    ctx.globalAlpha = 1;
  }

  // Call first in a scene file to change the frame size or the caption font.
  function setup({ w = W, h = H, font = FONT } = {}) { W = M.W = w; H = M.H = h; FONT = M.FONT = font; }

  const M = root.M = { setup, W, H, TAU, clamp, lerp, E, tw, kick, rnd, mix, layer, withState, shadow, background, droplets, ball, headline, letters, slam, pill,
    FONT, SERIF, radiusFor, coin, slice, eyes, flame, vortex, box, ring, burst, smoke, speedlines, liquidWipe, cap, morph, capsules, cursor, renderFrame };
})(window);
