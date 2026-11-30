# WP-05 — PBR Materials & Textures

Branch: `feature/WP-05`

Base branch: the accepted INT-02 result.

## Goal

Completely eliminate the flat, monochrome plastic-surface and graybox appearance.

## Implementation

1. Create a centralized MaterialRegistry.
2. Use high-quality existing PBR materials from Poly Haven, ambientCG or other suitably licensed sources.
3. Prepare materials for concrete, brick, aged plaster, wood, metal, rust, soil and fabric.
4. Use the necessary Base Color, Normal, Roughness, Ambient Occlusion and Metalness maps.
5. Configure correct color spaces, UV mapping and texture scale.
6. Eliminate stretching, incorrect orientation and excessively noticeable texture repetition.
7. Add surface variation: dirt, wear, damage and signs of aging.
8. Implement material caching and reuse.
9. Use mipmaps and optimized texture formats. Consider KTX2/Basis Universal and verify compatibility.
10. Provide Low, Medium and High texture quality profiles.
11. Store required assets locally. The game must not depend on third-party CDNs at runtime.

## Acceptance criteria

- Major visible surfaces have detailed materials.
- Materials are distinguishable under the flashlight.
- No missing textures, obvious stretching or incorrect UVs.
- Concrete looks like concrete, metal like metal and wood like wood.
- Flat-colored materials are not used as substitutes for the promised textures.
- Asset size, texture count and memory consumption are recorded.
- Gameplay foundation performance is preserved.
- At least 10 before/after screenshot pairs are provided.

Do not modify physics, navigation, level geometry or lighting. Change only materials and their infrastructure.
