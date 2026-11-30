# Loder — Recovery & Quality (INT-2)

English translation of the proposed Recovery & Quality execution prompts. Read COMMON-REGULATIONS.md before each task and prepend its contents to the assigned prompt.

Repository: https://github.com/maxcraftsman/Loder

## Execution plan

| Package | Scope | Branch | Priority |
|---|---|---|---|
| WP-02.1 | Camera and smooth movement | recovery/WP-02.1 | P0 |
| WP-03.1 | Physics, collision and navigation | recovery/WP-03.1 | P0 |
| WP-04.1 | Continuous 3D world | recovery/WP-04.1 | P0 |
| WP-05 | Materials and textures | feature/WP-05 | P1 |
| WP-06 | Environment models and design | feature/WP-06 | P1 |
| WP-07 | Monster model and animation | feature/WP-07 | P1 |
| WP-08 | Lighting and atmosphere | feature/WP-08 | P1 |
| WP-09 | Player capture, carry and rescue | feature/WP-09 | P1 |

Start WP-02.1 and WP-03.1 in parallel; agree on camera and physics interfaces before integration. WP-04.1 depends on the physics foundation. Integrate these three packages as INT-02. Start WP-05 through WP-08 in isolated modules after INT-02 is accepted. WP-09 depends on the accepted foundation and WP-07. Integrate the visual and gameplay packages as INT-03.

Suggested visual direction: realistic low-budget indie horror rather than AAA. Artistic references: Amnesia: The Bunker (materials and environment), Visage (lighting and atmosphere), Outlast (interior architecture), SCP (industrial aesthetic). These are references, not instructions to copy copyrighted game assets.

## Owner acceptance checklist

### Gameplay foundation
- [ ] Camera is smooth and responsive.
- [ ] No movement through walls.
- [ ] Staircase is physically continuous.
- [ ] Monster and bot navigate around obstacles.

### Visual quality
- [ ] Full textures and materials.
- [ ] Detailed environment.
- [ ] Full monster model.
- [ ] Natural animations.
- [ ] High-quality lighting.

### Gameplay
- [ ] Capture and carry without camera penetration into objects.
- [ ] Rescue and restoration of controls.
- [ ] Solo and Coop work correctly.

### Technical quality
- [ ] Target 60 FPS verified on a real GPU.
- [ ] No critical frametime spikes.
- [ ] All automated tests pass.
- [ ] No browser errors.
- [ ] Video reviewed by the owner.

## Pending owner approval

Rapier, 1920×1080 acceptance resolution, artistic references, new package numbering and test durations are proposals, not approved changes. The existing backlog already contains WP-05 (Companion AI) and WP-06 (Textures & Materials). The translated recovery prompts intentionally preserve their proposed numbering within this directory; existing backlog entries remain unchanged. Resolve numbering and branch-name conflicts before assigning overlapping packages. No game code is changed by this documentation.
