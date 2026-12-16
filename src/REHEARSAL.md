# Gallery rehearsal

Adapted Stageshow’s staggered-bento example. The gallery retains the 110 ms stagger, individual one-shot stages, and a finished still for reduced motion. A wide sunrise anchors the desktop grid. Each scene fills a single column on phones. Real playback and navigation controls sit outside the decorative stages.

## Checks

- Captured the gallery in isolation at 1120 and 390 CSS pixels. Both Stageshow runs ended with `rehearsal passed (necessary, not sufficient: references/verify.md and the fresh eye in review.md still stand)`. The recorder also reported gaps in its frame sampling at both widths. It could not verify every motion frame.
- Checked the production page in Chrome at 1280, 958, 768, 390 and 320 CSS pixels. Tested navigation, keyboard or touch browsing, playing from 0:29, pausing, Escape, and the share dialog. No visible element had a nonzero computed border width in the tested states. Keyboard focus cues remain available.
- Checked the gallery reveal separately with requestAnimationFrame at 1120 and 390 pixels. The first scene rose from 52% to full opacity without a reversal at either width. Verified that reduced motion stops the viewer animation.
- Visual review found gaps above and below narrow artwork and an overlap between the platform strip and floating navigation after jumping to Gallery. Sized stages to their actual slots and moved the anchor to clear the strip. Rechecked both layouts.

Physical devices, native share sheets, VoiceOver, and browser engines other than Chromium were not tested.
