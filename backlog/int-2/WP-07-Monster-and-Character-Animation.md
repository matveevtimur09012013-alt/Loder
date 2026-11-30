# WP-07 — Monster & Character Animation

Branch: `feature/WP-07`

Base branch: the accepted INT-02 result.

## Goal

Replace the current monster, composed of a capsule, sphere and cones, with a fully animated horror-game character.

## Implementation

1. Prepare a visual concept for the monster "Stezhok" (Стежок), preserving its existing gameplay identity.
2. Use a licensed or original optimized skeletal GLTF/GLB model.
3. The monster must have a recognizable silhouette, torso, head and limbs.
4. Prepare separate animation clips: Idle, Walk, Run, Attack, Grab, Carry and Release.
5. Use THREE.AnimationMixer and smooth animation blending.
6. Synchronize animation speed with actual movement speed.
7. Minimize foot sliding.
8. Connect animation states to the existing server-side monster FSM.
9. Prepare named attachment points for the captured player and items required by WP-09.
10. Match the visual model to the monster's physical dimensions.
11. Replace primitive models of other players with fully animated models that visually distinguish roles.
12. Optimize bone count, polygon count, materials and animation data.

## Acceptance criteria

- The monster does not look like a collection of geometric primitives.
- Fully formed limbs and a readable silhouette are present.
- Walking and running are visually distinct.
- Movement speed matches animation.
- Animation transitions are smooth.
- No obvious foot sliding or chaotic body rotation.
- The monster visually traverses stairs and doorways correctly.
- All animation states are demonstrated.
- A video of the monster pursuing the player is provided.

Do not change monster AI logic, attack rules or capture conditions. Full integration of the player carrying mechanic is performed in WP-09.
