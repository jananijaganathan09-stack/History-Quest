# Cryo Pantograph

A single-screen HTML5 Canvas rhythm puzzle set inside a cryogenic vault.
Synchronize four channel pulses with the vault's cyan target line before
stability reaches zero.

The vault scene uses Canvas-drawn blueprint walls, miniature source panels,
frost-valve pantograph arrays, angled bumper walls, split-lane floor markings,
and brittle frost fracture zones. Gameplay pulses and the synchronization line
remain visually distinct from the environmental details.

## Page 8 G0870 Cryo Pantograph – 30 Phase Workflow

Each level includes a 30-segment miniature blueprint pattern and a corresponding
giant-wall target path. The current tracing point advances through a segment
when it reaches the required line within the completion tolerance. The next
segment is previewed in yellow, while the active segment is bright cyan.

- **Level 1 completion tolerance:** 26 logical pixels
- **Level 2 completion tolerance:** 22 logical pixels
- **Workflow length:** 30 phases / 31 path points
- **Completion:** The trace is complete after all 30 segments are accepted

The tolerance is intentionally forgiving enough to allow a smooth, responsive
trace without pixel-perfect cursor control.

## Indirect Rebound Mechanic

Each workflow segment must travel from its source to the blueprint target via
an angled bumper. Direct shortcuts are rejected. The model computes the
incoming direction, reflects it across the bumper normal, and verifies that the
reflected direction reaches the target. Every accepted rebound is visualized
with an incoming leg, bumper contact marker, reflected leg, and direction arcs.

## Page 10 G0870 Cryo Pantograph – Collision Workflow

The moving tracing signal uses continuous swept-circle collision against the
two angled bumper segments. Collision normals are derived from each segment's
tangent, and reflection preserves the signal's speed:

```text
reflectedVelocity = velocity - 2 * (velocity · normal) * normal
```

Thin bumper tunnelling is prevented by testing the entire movement sweep,
including segment endpoints for safe corner contacts. A collision is accepted
only when the normal is finite and valid. Rebound acknowledgment is required
before the current 30-phase trace segment can advance.

## Level 1 Controlled Tutorial Room

Level 1 introduces one concept at a time:

1. Linkage alignment - move the anchor to the cyan target.
2. Scale adjustment - set the linkage to 120%.
3. Indirect rebound - contact the angled bumper and reach the yellow target.
4. Blueprint tracing - follow the 30-phase miniature pattern onto the giant wall.

Each step displays a focused instruction and waits for a verified completion
before revealing the next concept. The tutorial does not advance by a timer.

During the initial tutorial, brittle frost fractures remain inactive. The
fourth step tracks 30-phase blueprint progress and provides gentle accuracy
feedback. Level 1 enters its completion state only after the full required
blueprint path has been traced successfully.

## Level 2 Split-Lane Vault

Level 2 uses two independent lanes in the same cryogenic vault:

- Left lane: its own pantograph configuration, bumper, fracture state, marker,
  and 30-phase trace
- Right lane: a separate pantograph configuration, bumper, fracture state,
  marker, and 30-phase trace
- Both lanes share the same beat clock, rhythm input, stability, and objective
- Level 2 is complete only when both lane traces finish successfully

Use Arrow keys for the left lane and `N/M` plus `Y/H` for the right lane.
Use `Q/E` for left scale and `R/T` for right scale. Mouse movement and wheel
input select the lane by pointer position.

The left and right lanes have separate configurations and trace progress.
Their hazards are independent, while the beat clock and overall objective remain
shared. Level 2 completes only after both lanes finish their 30-phase traces.

The pantograph model uses a fixed tracing origin and projection origin. Its
giant-wall output is calculated as:

```text
output = projectionOrigin + (tracingPoint - tracingOrigin) * scaleRatio
```

## Level 1 Fair-Timing Tuning

Level 1 uses slower movement and a more forgiving trace tolerance than Level 2:

- Linkage movement: 170 horizontal / 120 vertical logical units per second
- Trace completion tolerance: 30 logical pixels
- Fracture warning: 1.8 seconds
- Fracture active window: 1.1 seconds
- Fracture cooldown: 2.6 seconds

The fracture cycle begins only after the tutorial's four concepts are complete.
The warning telegraph provides enough time to leave the zone before it becomes
dangerous.

## Page 14 G0870 Cryo Pantograph – Fracture Workflow

Brittle frost fractures cycle through warning, active, and cooldown states.
The warning phase displays a countdown telegraph before the active zone becomes
dangerous. Entering an active fracture removes 25 stability points and reflects
the signal away from the zone. A zero-stability result triggers GAME_OVER.

Fracture timing pauses with the game, uses elapsed wall-clock time, and has a
cooldown to keep repeated collisions fair. The initial Level 1 tutorial keeps
fractures inactive until the tutorial has completed.

This keeps input movement and scale changes mathematically consistent. Invalid
arm lengths, scale bounds, movement bounds, or linkage proportions are rejected
before they can enter the game state.

## Objective

Start the sequence, watch each pulse descend through one of four channels, and
press the matching control as it crosses the synchronization line. Accurate
hits increase the score and restore stability; misses reduce stability.

## Controls

- Arrow keys steer the pantograph linkage
- `Q` / `E` reduce or increase its scale
- `D`, `F`, `J`, `K` trigger the four rhythm channels
- `Space` or `Enter` starts a rhythm pulse
- Mouse/pointer movement steers the linkage
- Mouse wheel adjusts scale
- Click a lane to trigger its rhythm action
- Click the central core to start a pulse
- `Esc` pauses or resumes the active sequence
- `Start`, `Resume`, `Restart`, `Continue`, and `Main Menu` controls appear
  as needed by the current game state

## Beat Timing

Each level has a configurable BPM, beat interval, and input windows:

- **Level 1:** 96 BPM, 625 ms beat interval
- **Level 2:** 112 BPM, 536 ms beat interval
- **Early window:** 210 ms / 180 ms
- **On-time window:** 75 ms / 60 ms
- **Late window:** 210 ms / 180 ms

The beat scheduler uses elapsed wall-clock time, not frame counts. Player
actions are judged as early, on-time, or late, and the HUD plus Canvas beat
track show the current beat progress.

The game uses explicit TITLE, LEVEL_SELECT, TUTORIAL, PLAYING, PAUSED,
LEVEL_COMPLETE, GAME_OVER, and VICTORY states. State changes reuse the same
animation loop and the same static event listeners.

Opposing steering keys, simultaneous scale keys, simultaneous lane keys, and
simultaneous start keys are ignored to prevent invalid commands.

## Technologies

- HTML5 Canvas
- CSS3
- Vanilla JavaScript

No packages or external assets are required.

## Run

Open `index.html` directly in a modern browser, or serve this folder with a
local static server:

```text
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Files

- `index.html` - game shell, HUD, and Canvas
- `style.css` - responsive cryogenic visual theme
- `models.js` - reusable pantograph anchors, arms, joints, points, scale ratios, and level configuration
- `game.js` - Canvas rendering, rhythm timing, controls, and scoring
- `README.md` - project documentation
