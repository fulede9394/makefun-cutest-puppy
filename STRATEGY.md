# Strategy — Draw the Cutest Puppy: "Biscuit in the Garden"

## The idea

One clear subject, nothing competing with it: Biscuit, a big-eyed
golden-retriever puppy, fills the frame. The judge ranks cuteness first,
then charm of the moment, picture quality, originality and warmth — every
choice below is aimed at one of those, in that order.

## Cuteness

- Oversized round eyes (dark brown with a white sparkle), a shiny nose,
  blush cheeks and a pink tongue hanging out: the classic cute-puppy
  proportions, exaggerated just enough to read at thumbnail size.
- Long floppy ears on both sides of the head and a wagging tail, so the
  puppy reads as a puppy from the silhouette alone, not just the face.

## Charm of the moment

- The puppy is not posed — he is sitting in a sunny garden waiting for
  the red ball by his paw to be thrown, with a butterfly drifting above
  his nose. A small story in one frame: play, waiting, curiosity.
- Daisies and grass blades anchor the garden; the sun and clouds keep
  the mood warm and bright.

## Picture quality

- Painted at 2048x2048 (2x supersampling) and averaged down to
  1024x1024, so edges are smooth and the picture is sharp.
- Warm, high-key palette: golden fur against sky blue and lawn green,
  with a cream muzzle and soft highlights so the puppy pops off the
  background.
- The program is fully deterministic and self-contained (Node standard
  library only, hand-rolled PNG encoder): the same code always produces
  the same 1024x1024 picture, under the 1 MiB cap.

## Originality

- No photo, no stock asset, no downloaded image: every pixel is drawn
  in code by `main.ts` — the puppy, the garden, the butterfly and the
  ball are all original shapes built from discs, ellipses, triangles
  and gradients.
