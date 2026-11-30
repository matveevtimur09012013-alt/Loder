# WP-06 — Environment Design & 3D Assets

Branch: `feature/WP-06`

Base branch: the accepted INT-02 result.

## Goal

Transform primitive rooms into visually convincing horror-game environments.

## Implementation

1. Study the map layout and purpose of each room.
2. Establish a coherent artistic style for the abandoned building.
3. Use fully featured, optimized GLTF/GLB models of doors, windows, furniture, pipes, cabinets, equipment and environmental elements.
4. Use available licensed assets instead of complex assemblies of primitives.
5. Add room details according to each room's function.
6. Maintain realistic object proportions relative to character height.
7. Add door and window frames, baseboards, pipes, mountings and architectural details.
8. Ensure that visual geometry matches WP-03.1 physical colliders.
9. Do not obstruct gameplay routes with decorative objects.
10. Use InstancedMesh, static geometry merging, LOD and invisible-object culling wherever they provide measurable benefits.
11. Create an AssetRegistry and environment loading modules.
12. Integrate materials through the MaterialRegistry interface without overwriting the WP-05 implementation.

## Acceptance criteria

- Rooms are visually distinct according to their purpose.
- Furniture and equipment look like complete objects.
- No intersecting models or floating objects.
- Object scale matches human proportions.
- Visual geometry matches colliders.
- All existing gameplay routes remain traversable.
- Screenshots of every room and a map walkthrough video are provided.
- Draw calls, triangle count and asset size are recorded.

Do not change the gameplay layout unnecessarily. Do not create an open world or additional locations. Focus on the quality of the existing map.
