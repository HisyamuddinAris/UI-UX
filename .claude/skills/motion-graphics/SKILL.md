---
name: motion-graphics
description: Create product-launch style motion graphics videos (MP4) from code, with kinetic captions, a hero object that morphs through every scene, slams, slices, liquid wipes, motion blur and synced sound effects. Use when asked for a motion graphic, animated explainer, launch or promo video, kinetic typography, a TikTok/Reels-style animation, or "the style from the reference video".
---

# Motion graphics

Learned from a 9 s screen recording of a 53 s TikTok (Damianodesu, "Claude cooked"). Timings
marked (m) were measured from its frames, to about ±0.05 s. The rest is judgement.
Reuse the technique, not that video's brand: its orange coin, copy and characters are its own.

## Workflow

1. Write the script as short lines, one idea each, and give each line one physical action.
2. Choose ONE hero object that can carry the message through every scene.
3. Put the beat times in constants at the top of the scene file and hang everything off them.
4. Build the scene from `kit/motion.js`. `examples/demo.js` shows every technique in use.
5. Check stills before a full render, sampling *inside* transitions, not just the holds:
   `node kit/render.js scene.js sheet.png --sheet 0.4,1.7,1.95,2.08`
6. Render: `node kit/render.js scene.js out.mp4` (1080p60 with sound effects).
   Preview by serving the folder and opening `kit/player.html?scene=../examples/demo.js`.
   Needs Node, `playwright` with Chromium, and `ffmpeg`.

A scene file sets `window.SCENE = { duration, draw(g, t), cues }`. `draw` must be a pure function
of `t`: no accumulated state, no `Math.random` (use `M.rnd(seed)`).
For another size or font, call `M.setup({ w, h, font })` first and list the files in `SCENE.fonts`.

When the video is for a real product, learn its look, terms and true features before writing the
script. Never put real customers, staff names, locations or amounts in it, and never publish or commit
a private product's material to a public repository.

## The rules that make it work

**One hero, no hard cuts.** The coin is never replaced. It is bitten, sliced, moved, then becomes a
clock face. Every scene change is a morph, an exit, or a wipe *behind* the hero.

**Verb = action.** The noun appears and holds ("Refunds"); the verb lands ("took") on the frame the
thing happens. The pause between them is the anticipation.

**Each beat repeats one structure, with a new gag.** Enter, hold, hit, number, heal, exit. Fire bites,
a vortex swallows, a box ships. Same grammar, different physics, so it never feels like a template.

**Numbers behave like objects.** The label counts down while the piece leaves. The hero then heals
into a smaller whole, so its size shows what is left (`radiusFor` scales by area).

**One colour per idea.** The hero owns the brand colour. Each villain has its own colour, shared by its
body, tag and delta number. Everything else is near-white and grey.

**One dark moment.** A single flip to dark marks the emotional low; returning to light is the relief.

**Contrast in type.** Bold grotesque for narration. A large coloured serif italic only for the payoff.

**Never fully still, never busy.** During holds only edge droplets drift. One main action at a time.

## Timing

| Move | Duration |
|---|---|
| Full beat, enter to exit | 1.8-2.0 s (m) |
| Word reveal: rise + unblur + fade | ~0.2 s, words ~0.07 s apart (m) |
| Letter reveal on the payoff word | ~0.035 s apart (m) |
| Noun to verb | 0.4-0.7 s (m: "Refunds" to "took" ~0.65) |
| Verb to action | same moment, within ~0.05 s (m) |
| Action to number slam | ~0.15 s (m) |
| Slam: ~1.5x and blurred down to 1x | 0.12-0.16 s (m) |
| Number countdown | ~0.4 s (m) |
| Text exit: blur + drift up | ~0.15 s (m) |
| Empty gap between beats | 0.05-0.1 s (m) |
| Full-screen liquid wipe | ~0.3 s (m) |
| Icon morph (bar to pause to check) | 0.2-0.3 s (m) |
| Swipe on the slider | ~0.35 s (m) |

Enter with ease-out, exit with ease-in, and give physical objects a small overshoot (`E.back`).
Text does not bounce. Entrances are slower than exits.

## Techniques and where they live

| Technique | Kit call |
|---|---|
| Captions, with space reserved so earlier words never shift | `headline` |
| Payoff word by letter | `headline` + `letters`, `SERIF`, `italic` |
| Delta number slam | `slam` |
| Burning bite with a glowing ragged edge | `coin({ bite })` + `burst` |
| Slice pops out, hesitates, arcs and spins into the vortex | `coin({ cut })` + `slice` + `vortex` |
| Heal: animate `cut.half` to 0, shrink radius, add `kick` | `coin`, `kick` |
| Box: lid opens, catches, tapes, hops, leaves | `box` + `speedlines` |
| Character villain with eyes that look at its target | `flame`, `eyes` |
| Dark or light flip with a soft tinted edge | `liquidWipe` |
| Object becomes another: crossfade the face, keep the silhouette | `coin({ face })`, `mix` |
| Icon to icon: draw both with the same number of strokes | `capsules`, `morph` |
| Impact accents, under 0.9 s | `ring`, `burst`, `smoke` |
| Fake UI with a cursor driving it, knob stretching with speed | `cursor`, see `control()` in the demo |
| Motion blur on everything, by averaging sub-frames | `renderFrame` |
| Sound on the exact hit frame | `SCENE.cues` (`kit/sfx.js`) |

## Social packaging

The reference is not posted as a raw export. It plays full screen on a laptop, filmed by phone at a
slight angle in a dark room with a purple light, vertical. A short static hook ("Claude cooked" + emoji)
sits above the laptop throughout. It reads as someone showing you something rather than as an ad.
Keep the hook in the upper third, clear of the app's buttons on the right and caption at the bottom.
Do not claim how a video was made unless it is true.

## Check before delivering

- Can you follow the story with sound off?
- Pause on any hold: is there one clear focal point, with nothing overlapping by accident?
  (In the reference the "refunds" tag collides with "-$96". Leave room for the number.)
- Do the numbers add up?
- Do all exits finish before the next beat begins?
- Fast spinning lines strobe even with motion blur. Slow them, or raise `--samples`.

## Limits of what was observed

The recording covers roughly 0:13-0:21 and 0:34-0:37 of the original. The opening, 0:21-0:34 and the
ending were not seen. Its audio has not been listened to: only loudness was measured, so the sound
design here is original. The tool used to build the original is unknown.
