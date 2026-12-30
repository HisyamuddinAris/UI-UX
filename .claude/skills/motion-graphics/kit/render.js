#!/usr/bin/env node
// node render.js scene.js out.mp4 [--fps 60] [--samples 6] [--workers 4]
// node render.js scene.js sheet.png --sheet 0,0.5,1.2,...   contact sheet for checking
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process'), { pathToFileURL } = require('url');
const { chromium } = require('playwright'), sfx = require('./sfx');
const [scene, out, ...rest] = process.argv.slice(2);
if (!scene || !out) { console.error('usage: render.js scene.js out.mp4|sheet.png [--fps n] [--samples n] [--workers n] [--sheet t,t,...]'); process.exit(1); }
const opt = (k, d) => { const i = rest.indexOf('--' + k); return i < 0 ? d : rest[i + 1]; };
const fps = +opt('fps', 60), samples = +opt('samples', 6), workers = +opt('workers', Math.max(1, os.cpus().length)), sheet = opt('sheet');
const ff = a => { const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...a], { stdio: 'inherit' }); if (r.status !== 0) throw new Error('ffmpeg failed'); };
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'motion-')), browser = await chromium.launch();
  try {
    const url = pathToFileURL(path.join(__dirname, 'player.html')) + '?render=1&scene=' + encodeURIComponent(pathToFileURL(path.resolve(scene)));
    const open = async () => { const p = await browser.newPage(); p.on('pageerror', e => { console.error(e); process.exitCode = 1; }); await p.goto(url); await p.evaluate(() => ready); return p; };
    const first = await open(), { duration, cues } = await first.evaluate(() => ({ duration: SCENE.duration, cues: SCENE.cues || [] }));
    const times = sheet ? sheet.split(',').map(Number) : Array.from({ length: Math.round(duration * fps) }, (_, i) => i / fps);
    let next = 0;
    const work = async p => { while (next < times.length) { const i = next++; const b = await p.evaluate(([t, o]) => grab(t, o), [times[i], { fps, samples }]); fs.writeFileSync(path.join(dir, String(i).padStart(5, '0') + '.jpg'), b, 'base64'); if (!sheet && i % 60 === 0) console.log(`${i}/${times.length}`); } };
    await Promise.all([work(first), ...Array.from({ length: Math.min(workers, times.length) - 1 }, async () => work(await open()))]);
    const frames = path.join(dir, '%05d.jpg');
    if (sheet) { const cols = Math.min(4, times.length); ff(['-i', frames, '-vf', `scale=640:-1,tile=${cols}x${Math.ceil(times.length / cols)}:padding=6`, '-frames:v', '1', out]); }
    else { const wav = path.join(dir, 'sfx.wav'); fs.writeFileSync(wav, sfx(cues, duration)); ff(['-framerate', String(fps), '-i', frames, '-i', wav, '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out]); }
    console.log('wrote', out);
  } finally { await browser.close(); fs.rmSync(dir, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
