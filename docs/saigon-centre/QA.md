# Saigon Centre verification

## Baseline

Measured on clean main `fbc99a94cdda1156252861261834654ec89c2810` before mall integration. Linux, Intel Xeon Platinum 8573C, Chromium 158.0.8127.0, SwiftShader, 800 × 450 at DPR 1. The native scripts/benchmark-saigon.mjs cold run on Vite development server reported a target crash after 39.914 seconds with 243 asset requests started, 215 completed and 53,469,195 bytes received. No valid steady FPS or GPU timings resulted. On a separate single-process diagnostic run, the first expansion frame occurred but the screenshot failed. Peak sampled Chromium RSS was about 3.06 GiB. Image source estimates are cumulative decoded pixels and must not be read as live GPU memory.

Measure production and development separately. Retain failed runs. Keep repeat count, browser flags and viewport fixed between matched runs. No hardware GPU has been measured.

## Acceptance still open

- Source export round trip, native props, pavement subtraction, traffic and pedestrian graph, visible and physical site clearance.
- Real game entry through /saigon and Chapter 1, outdoor save and return, bus, phone, missions, minimap and city view.
- Every public floor and every vertical transition. Check the atrium at several eye heights, movement and doors, storefronts, collision, atmosphere and sound.
- Cold entry, approach, crossing a door, floor and store transitions, exit, revisit and resume. Report times, resident detail, memory and renderer counters.
- Compare dated views and temporal motion with the walkthroughs. Record remaining errors before further production passes.
