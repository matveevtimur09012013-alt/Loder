# WP-09 — Capture, Carry & Rescue Recovery

Branch: `feature/WP-09`

Dependencies: accepted WP-02.1, WP-03.1, WP-04.1 and WP-07.

## Goal

Deliver a high-quality, visually understandable sequence in which the monster captures the player, carries them to the basement, places them in a cocoon and the teammate rescues them.

## Known defects

- Upon capture, the player is assigned the monster's coordinates.
- The camera ends up inside or too close to the monster model.
- Full capture and carry animations are missing.
- Movement of the captured player looks unnatural.

## Implementation

1. Analyze the existing capture and rescue FSM.
2. Preserve capture rules, rescue duration and defeat conditions.
3. Implement the visual state sequence FREE → GRABBED → CARRIED → COCOONED → RESCUED → FREE, aligned with authoritative server states.
4. Attach the captured player's visual position to a dedicated monster skeleton attachment point.
5. Implement a separate safe camera rig for the CARRIED state.
6. Prevent camera penetration into the monster, walls, ceilings and furniture.
7. Synchronize capture, carry and release actions with WP-07 animations.
8. Carry the player through the staircase without teleportation.
9. Implement a complete visual cocoon model.
10. Ensure correct player positioning inside the cocoon and camera movement restrictions appropriate to the gameplay state.
11. Make the rescue process visually readable for both participants.
12. Rework contextual HUD hints, retaining only necessary information.
13. Handle player disconnection, network latency and reconnection during capture.
14. Verify that the bot can independently rescue a captured player.

## Acceptance criteria

- Player capture has a readable visual sequence.
- The camera does not enter the monster model.
- Carrying the player across the map and staircase is smooth.
- No hanging in intermediate states.
- The player is correctly placed inside the cocoon.
- Rescue works in Solo and Coop.
- Controls are fully restored after release.
- No immediate recapture during the active invulnerability period.
- At least 20 complete capture and rescue cycles are performed.
- An uninterrupted video of the full cycle is provided.

Do not replace gameplay with a cutscene or hide camera problems behind a black screen.
