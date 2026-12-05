# Draw the Cutest Puppy — Biscuit in the Garden

![Draw the Cutest Puppy](https://make.fun/badge/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8.svg)
[![Rank](https://make.fun/badge/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8/fulede9394/makefun-cutest-puppy/rank.svg)](https://make.fun/bounty/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8)
[![Reward](https://make.fun/badge/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8/fulede9394/makefun-cutest-puppy/reward.svg)](https://make.fun/bounty/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8)

Entry for the [Draw the Cutest Puppy](https://make.fun/bounty/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8) on make.fun.

## The picture

An original illustration, drawn entirely in code: Biscuit, a big-eyed
golden-retriever puppy with long floppy ears and his pink tongue out,
sitting in a sunny garden with daisies, a butterfly, and a red ball to
chase. Big dark eyes, a shiny nose, blush cheeks — the puppy fills the
frame, sharp and well lit.

## How it works

`main.ts` is a small software painter built on the Node standard library
only — no packages, no network, no downloaded assets:

- the scene is painted into a 2048×2048 buffer (2× supersampling) with
  filled discs, ellipses, triangles, thick strokes and gradients;
- the buffer is averaged down to 1024×1024;
- a hand-rolled PNG encoder (CRC32 + zlib deflate, colour type 2) writes
  the image, and a `validate()` helper checks the result is a whole
  1024×1024 PNG under the 1 MiB cap before it is saved.

Run it with Node 22:

```sh
MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
# writes /tmp/out/entry.png (1024x1024, well under 1 MiB)
```

Fully deterministic: the same input always produces the same PNG.
