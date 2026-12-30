// "Where did your day go?" An original 13.4 s piece exercising every technique in SKILL.md.
(function () {
  const { W, H, E, tw, kick, lerp, TAU } = M, CX = W / 2;
  const HERO = '#12a06c', INK = '#22262b', HOT = '#f0452f', VIO = '#8a4be0', KRAFT = '#b67c2f', NIGHT = '#0b0d1c';
  const PAPER = ['#f4f8f6', '#c3d3d6'];
  const FULL = 480, R0 = 225, R = v => M.radiusFor(v, FULL, R0);
  // Beats, in seconds. Everything below hangs off these.
  const A = 1.5, B = 4.0, C = 6.2, N = 8.35, S = 10.0, P = 11.0, K = 11.75, END = 13.4;
  const mins = v => `${Math.floor(v / 60)}h ${String(Math.round(v % 60)).padStart(2, '0')}`;
  // Value drains while the piece is leaving, then the radius catches up as the coin heals.
  const value = t => 480 - 190 * tw(t, A + .55, .5) - 70 * tw(t, B + .6, .4) - 85 * tw(t, C + .75, .4);
  const heal = [A + 1.35, B + 1.2, C + 1.2], held = [480, 290, 220, 135];
  const radius = t => held.reduce((r, v, i) => i ? lerp(r, R(v), tw(t, heal[i - 1], .22, E.back)) : R(v), 0);
  const words = (...a) => a.map(([text, at]) => ({ text, at }));

  function draw(g, t) {
    M.background(g, PAPER);
    const night = tw(t, N, .34, E.inOut), day = tw(t, S - .42, .34, E.inOut);
    M.droplets(g, t, HERO, 9, 1 - night * (1 - day));
    M.liquidWipe(g, t, N, .34, h => { h.fillStyle = NIGHT; h.fillRect(0, 0, W, H); });
    if (t > S - .42) M.liquidWipe(g, t, S - .42, .34, h => { M.background(h, PAPER); M.droplets(h, t, HERO, 9, 1); }, '#f2c178');

    // Headlines: noun first, verb on the hit.
    M.headline(g, t, words(['Your', .25], ['day', .32], ['had', .39], ['8', .46], ['hours.', .53]), { out: A - .22 });
    M.headline(g, t, words(['Meetings', A], ['burned', A + .4]), { out: B - .4 });
    M.headline(g, t, words(['Email', B], ['swallowed', B + .4]), { out: C - .3 });
    M.headline(g, t, words(['And', C], ['errands?', C + .08]), { out: C + 1.6 });
    M.headline(g, t, words(['And', N], ['suddenly', N + .07], ['it’s', N + .14], ['midnight.', N + .21]), { out: S - .5, color: '#f3f6fb' });
    M.headline(g, t, words(['One', S], ['swipe.', S + .1]), { out: K });

    // Hero coin: the one object that survives every scene.
    const hx = CX, hy = lerp(lerp(560, 440, tw(t, C + .05, .25, E.inOut)), 580, tw(t, C + 1.72, .25, E.inOut));
    if (t < S - .1) {
      const pop = tw(t, 0, .35, E.back), toClock = tw(t, N + .3, .2, E.inOut);
      const gone = tw(t, S - .5, .3, E.in);
      const r = lerp(radius(t), 210, toClock) * pop * (1 - gone);
      const hits = [A + .4, B + .4, C + .55, ...heal];
      const squash = hits.reduce((s, h) => s + kick(t, h) * .05, 0);
      const bite = t > A + .35 && t < heal[0] + .06 ? { angle: 0, t, depth: tw(t, A + .35, .5) * (1 - tw(t, heal[0], .1)) } : null;
      let cut = null;
      if (t > B + .4 && t < heal[1] + .2) cut = { angle: .05, half: .4 * (1 - tw(t, heal[1], .2, E.inOut)) };
      if (t > C + .55 && t < heal[2] + .2) cut = { angle: Math.PI / 2, half: .5 * (1 - tw(t, heal[2], .2, E.inOut)) };
      if (r > 2) M.coin(g, hx, hy, r, M.mix(HERO, '#eef3f7', toClock), mins(value(t)), { bite, cut, squash, face: toClock });
      if (toClock > 0 && r > 2) clock(g, t, hx, hy, r, toClock);
    }

    // Scene A: flame leans in, bites, puffs out.
    const fx = lerp(CX + 470, CX + 330, tw(t, A + .3, .14, E.in)) + 40 * tw(t, A + .55, .5);
    if (t > A - .1 && t < A + 1.75) {
      const grow = tw(t, A - .05, .3, E.back), fr = (78 + 46 * tw(t, A + .4, .6)) * grow * (1 - tw(t, A + 1.5, .2, E.in));
      M.flame(g, t, fx, 520, fr, HOT); M.pill(g, fx, 520 + fr + 46, 'meetings', HOT, grow * (1 - tw(t, A + 1.5, .15, E.in)));
    }
    M.burst(g, t, A + .42, CX + 170, 560, { colors: ['#ffb13d', '#fff0b0', HOT], n: 34, spread: 230 });
    M.burst(g, t, heal[0], CX + 70, 560, { colors: ['#fff0b0', '#ffffff'], n: 22, spread: 120, size: 6, seed: 9 });
    M.smoke(g, t, A + 1.6, fx, 500, 80);
    M.slam(g, t, '−3h 10', CX + 460, 850, HOT, { at: A + .55, out: B - .45 });

    // Scene B: slice pops out, hesitates, gets sucked in.
    const vr = 185 * tw(t, B - .05, .3, E.back) * (1 - tw(t, C - .42, .16, E.in));
    if (t > B - .05 && t < C - .2) { M.vortex(g, t, CX + 480, 520, vr, VIO); M.pill(g, CX + 480, 745, 'inbox', VIO, tw(t, B + .15, .2, E.back) * (1 - tw(t, C - .42, .14, E.in))); }
    if (t > B + .4 && t < B + 1.15) {
      const p1 = tw(t, B + .4, .18), p2 = tw(t, B + .68, .38, E.in), arc = Math.sin(p2 * Math.PI) * -150;
      M.slice(g, lerp(hx + 48 * p1, CX + 480 - R(290) * .62, p2), lerp(hy + 14 * p1, 520, p2) + arc, R(290), HERO, .05, .4, { rot: p2 * 7, scale: 1 - .93 * p2 });
    }
    M.ring(g, t, B + 1.06, CX + 480, 520, 150, VIO); M.ring(g, t, C - .28, CX + 480, 520, 190, VIO);
    M.slam(g, t, '−1h 10', CX + 480, 860, VIO, { at: B + .55, out: C - .45 });

    // Scene C: box catches the wedge, lid shuts, tape, ships off frame.
    if (t > C && t < C + 2) {
      const up = tw(t, C + .05, .28, E.back), go = tw(t, C + 1.62, .28, E.in), hop = Math.sin(E.lin(M.clamp((t - C - 1.38) / .16)) * Math.PI) * 30;
      const lid = tw(t, C + .28, .18, E.back) * (1 - tw(t, C + 1.12, .12, E.in));
      const bx = CX + go * 1500 - 40 * tw(t, C + 1.5, .12), by = lerp(H + 260, 850, up) - hop;
      if (t > C + .55 && t < C + .98) M.slice(g, hx, hy + 24 * tw(t, C + .55, .12) + 330 * tw(t, C + .7, .24, E.in), R(220), HERO, Math.PI / 2, .5);
      M.box(g, bx, by, 400, 240, 'ERRANDS', { lid, tape: tw(t, C + 1.26, .1), rot: -.02 + .06 * tw(t, C + 1.38, .12) + .05 * kick(t, C + .92) });
      M.ring(g, t, C + 1.28, CX, 850, 300);
    }
    M.speedlines(g, t, C + 1.52, 830, 260);
    M.slam(g, t, '−1h 25', CX + 480, 640, KRAFT, { at: C + .7, out: C + 1.58 });

    if (t > S - .05) control(g, t);
  }

  function clock(g, t, x, y, r, a) {
    M.withState(g, () => {
      g.globalAlpha *= a; g.translate(x, y); g.strokeStyle = '#2a2e38'; g.lineCap = 'round'; g.lineWidth = r * .03;
      for (let i = 0; i < 12; i++) { const p = tw(t, N + .42 + i * .014, .1); g.beginPath(); const q = i / 12 * TAU, l = i % 3 ? .06 : .13; g.moveTo(Math.sin(q) * r * .84, -Math.cos(q) * r * .84); g.lineTo(Math.sin(q) * r * (.84 - l * p), -Math.cos(q) * r * (.84 - l * p)); if (p > 0) g.stroke(); }
      const spin = tw(t, N + .5, .65, E.inOut); // hands race from 6 pm to midnight
      [[Math.PI + spin * Math.PI, .42, .055, '#2a2e38'], [spin * TAU * 2, .66, .035, HOT]].forEach(([q, l, w, c]) => { g.strokeStyle = c; g.lineWidth = r * w; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(q) * r * l, -Math.cos(q) * r * l); g.stroke(); });
      g.fillStyle = '#2a2e38'; g.beginPath(); g.arc(0, 0, r * .06, 0, TAU); g.fill();
    });
  }

  // Slider fill -> pause bars -> check: the same two capsules throughout.
  function control(g, t) {
    const y = 540, L = CX - 300, Rr = CX + 300, appear = tw(t, S - .02, .25, E.back), leave = tw(t, P, .12, E.in);
    const s = tw(t, S + .35, .36, E.inOut), kx = lerp(L, Rr, s), vel = Math.sin(s * Math.PI);
    if (leave < 1) M.withState(g, () => {
      g.globalAlpha *= 1 - leave; g.translate(CX, y); g.scale(appear, appear); g.translate(-CX, -y);
      g.lineCap = 'round'; g.lineWidth = 148; g.strokeStyle = '#f7fafb'; M.shadow(g, 'rgba(40,60,90,.35)', 30, 5, 18); g.beginPath(); g.moveTo(L, y); g.lineTo(Rr, y); g.stroke(); g.shadowColor = 'transparent';
      g.lineWidth = 132; g.strokeStyle = '#d2dcdf'; g.beginPath(); g.moveTo(L, y); g.lineTo(Rr, y); g.stroke();
      g.globalAlpha *= 1 - M.clamp(s * 2); g.fillStyle = '#7d888e'; g.font = `700 36px ${M.FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Swipe to protect', CX + 40, y);
    });
    if (t < P) {
      if (s > .01) M.capsules(g, [M.cap(L, y, kx, y, 132)], HERO);
      M.withState(g, () => { g.translate(kx, y); g.scale(appear * (1 + vel * .4), appear * (1 - vel * .1)); M.ball(g, 0, 0, 60, '#edf3f5'); });
      if (t > S + .1) M.withState(g, () => { g.globalAlpha *= tw(t, S + .1, .12) * (1 - tw(t, S + .8, .12)); M.cursor(g, kx + 6 + 160 * (1 - tw(t, S + .1, .24)), y + 8 + 120 * (1 - tw(t, S + .1, .24)), 1.2); });
    } else {
      const bar = [M.cap(L, y, CX, y, 132), M.cap(CX, y, Rr, y, 132)];
      const pause = [M.cap(CX - 58, y - 95, CX - 58, y + 95, 76), M.cap(CX + 58, y - 95, CX + 58, y + 95, 76)];
      const check = [M.cap(CX - 135, y + 5, CX - 45, y + 100, 72), M.cap(CX - 45, y + 100, CX + 150, y - 120, 72)];
      const shape = t < K ? M.morph(bar, pause, tw(t, P, .3, E.back)) : M.morph(pause, check, tw(t, K, .28, E.back));
      M.ring(g, t, K + .2, CX, y, 330); M.ring(g, t, K + .28, CX, y, 260);
      M.capsules(g, shape, HERO);
      M.burst(g, t, K + .2, CX, y, { colors: [HERO, '#ffb13d', '#59616b', HOT], n: 40, spread: 380, size: 11, dur: .9 });
    }
    M.headline(g, t, M.letters('Protected.', P + .02), { y: 850, size: 170, font: M.SERIF, weight: 400, italic: true, color: HERO, gap: 0, rise: 50 });
  }

  window.SCENE = { duration: END, draw, cues: [
    { t: .05, type: 'pop' }, { t: A, type: 'pop' }, { t: A + .4, type: 'rip' }, { t: A + .55, type: 'thud' }, { t: heal[0], type: 'pop' }, { t: A + 1.6, type: 'whoosh', gain: .4 },
    { t: B, type: 'whoosh', gain: .5 }, { t: B + .4, type: 'tick' }, { t: B + .55, type: 'thud' }, { t: B + .95, type: 'whoosh', gain: .6 }, { t: heal[1], type: 'pop' },
    { t: C + .2, type: 'thud', gain: .6 }, { t: C + .55, type: 'tick' }, { t: C + .7, type: 'thud' }, { t: C + .94, type: 'thud', gain: .6 }, { t: C + 1.24, type: 'tick' }, { t: C + 1.28, type: 'rip', gain: .4 }, { t: C + 1.7, type: 'whoosh' },
    { t: N + .12, type: 'whoosh' }, ...Array.from({ length: 8 }, (_, i) => ({ t: N + .5 + i * .08, type: 'tick' })), { t: S - .28, type: 'whoosh' },
    { t: S + .5, type: 'whoosh', gain: .7 }, { t: S + .7, type: 'thud', gain: .7 }, { t: P + .1, type: 'pop' }, { t: K + .18, type: 'chime' } ] };
})();
