# Opening: he gathers, then codes at a laptop

Branch `opening-laptop`, cut from main at ca784c8. Nothing here goes to the live test page until the parent says so.

## What Oda asked for
- Distant trees and flowers in the background.
- He runs fast, left and right, gathering things.
- He comes back to her.
- He sits at a laptop and types.
- The old full-width code panel goes away entirely. A small panel appears beside the laptop, the code types into that, and the bouquet grows out of it the way it does now.

## What has to stay
- The readable typing pace set on main today: 14-26ms per character (about 50 chars/s), and a real hold on every completed line (1000ms floor, median 1096ms, longest 1704ms).
- The eleven-step ending, unchanged.
- One pixel font on the page; no plates behind mid-screen copy.
- Nothing in the real `tulips` repo.

## Bands at 390x844 (the same band logic as main)
- 0-500: night sky
- 500-560: distant tree line and flower clusters, dark silhouettes against the sky
- 560-844: near ground, where the characters stand
- feet line 805, countdown 805-844 as on main

## Opening beats
1. Sky, distant trees, distant flowers. Her already on the ground, waiting.
2. He runs in from the left, fast, gathers (three pickups, left and right), each pickup a small pop.
3. He comes back to her, stops, turns.
4. A laptop is set down between them (or he sits and it opens). He sits: needs a seated pose drawn in the same sprite style (him-sit).
5. A small panel appears beside the laptop: about 170x110, pixel window, `bouquet.js` title, the same code lines typing at the same pace.
6. The bouquet grows out of the panel, as now.
7. Then the act continues exactly as on main from the wilt onward.

## Code shape
- `index.html`: the full-width `.panel` is replaced by `.mini` (small window) in the opening. The ending keeps whatever the ending needs - to be decided with the parent, not by me.
- `app2.js`: new `opening()` state machine before `startSequence()`; `typeLine` reused unchanged so the pace carries over; `layout()` gets a laptop/mini-panel band.
- New art: `him-sit.png` (seated, side view), `laptop.png` (open laptop, pixel), tree and flower silhouettes drawn on the sky canvas.

## Open questions for the parent
1. Does the small panel replace the full-width panel for the ending too, or only for the opening?
2. Does the laptop stay on stage through the ending, or does it leave after the bouquet is grown?
3. Does the gathering have a sound (footsteps are already capped at 4s)?
