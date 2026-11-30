# WP-08 — Lighting & Horror Atmosphere

Branch: `feature/WP-08`

Base branch: the accepted INT-02 result.

## Goal

Create an expressive, readable horror atmosphere without excessive darkness or an artificial circular flashlight spot.

## Implementation

1. Rework lighting with respect to the scene's physical scale and PBR materials.
2. Configure correct tone mapping and exposure.
3. Implement a realistic flashlight with a central light region, soft periphery and natural falloff.
4. Use a textured light-beam mask if necessary.
5. Ensure that the space outside the main flashlight beam remains readable.
6. Place justified local light sources: windows, emergency lights and dim utility-room lighting.
7. Configure soft, stable shadows without noticeable flickering.
8. Add moderate fog, spatial depth and visual accents.
9. Consider low-cost screen-space ambient occlusion, vignette and color grading.
10. Avoid excessive bloom, motion blur and overly dark imagery.
11. Implement different lighting quality profiles.
12. Preserve WP-01 shadow refresh optimization or replace it with a more efficient, measured solution.

## Acceptance criteria

- The player can orient themselves in the environment.
- Textures and objects are distinguishable under the flashlight.
- The flashlight beam has a natural light distribution.
- No harsh light spots, flickering or noticeable shadow artifacts.
- The monster looks threatening but remains visually readable.
- The atmosphere matches the selected horror references.
- The exterior, rooms, staircase and basement are tested.
- GPU frametime and shadow/post-processing costs are recorded.
- Before/after screenshots at identical camera positions are provided.

Do not change gameplay logic or level geometry. Do not use darkness to conceal poor-quality models or textures.
