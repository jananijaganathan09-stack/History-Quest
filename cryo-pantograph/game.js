const canvas = document.getElementById("gameCanvas");
const context = canvas.getContext("2d");
const startButton = document.getElementById("startButton");
const secondaryButton = document.getElementById("secondaryButton");
const mainMenuButton = document.getElementById("mainMenuButton");
const levelOneButton = document.getElementById("levelOneButton");
const levelTwoButton = document.getElementById("levelTwoButton");
const startOverlay = document.getElementById("startOverlay");
const stateActions = document.getElementById("stateActions");
const levelSelectActions = document.getElementById("levelSelectActions");
const overlayKicker = document.getElementById("overlayKicker");
const overlayTitle = document.getElementById("overlayTitle");
const overlayDescription = document.getElementById("overlayDescription");
const scoreValue = document.getElementById("scoreValue");
const stabilityValue = document.getElementById("stabilityValue");
const sequenceValue = document.getElementById("sequenceValue");
const timingValue = document.getElementById("timingValue");
const messageElement = document.getElementById("message");
const tutorialPanel = document.getElementById("tutorialPanel");
const tutorialStep = document.getElementById("tutorialStep");
const tutorialTitle = document.getElementById("tutorialTitle");
const tutorialInstruction = document.getElementById("tutorialInstruction");
const tutorialContinueButton = document.getElementById("tutorialContinueButton");

const PLAYFIELD_WIDTH = 960;
const PLAYFIELD_HEIGHT = 540;
const laneKeys = ["d", "f", "j", "k"];
const laneColors = ["#62e9ff", "#8bf5d2", "#d8ff72", "#a98cff"];
const lanePositions = [250, 370, 590, 710];
const targetY = 420;
const pantographModels = window.CryoPantographModels;
const BEAT_CONFIGS = Object.freeze({
  1: Object.freeze({
    bpm: 96,
    beatIntervalMs: 625,
    earlyWindowMs: 210,
    onTimeWindowMs: 75,
    lateWindowMs: 210
  }),
  2: Object.freeze({
    bpm: 112,
    beatIntervalMs: 536,
    earlyWindowMs: 180,
    onTimeWindowMs: 60,
    lateWindowMs: 180
  })
});
const bumperSegments = Object.freeze([
  Object.freeze(pantographModels.createBumperSegment({
    start: { x: 67, y: 352 },
    end: { x: 183, y: 313 },
    thickness: 24
  })),
  Object.freeze(pantographModels.createBumperSegment({
    start: { x: 777, y: 313 },
    end: { x: 893, y: 352 },
    thickness: 24
  }))
]);
const FRACTURE_CONFIGS = Object.freeze({
  1: Object.freeze({
    warningMs: 1800,
    activeMs: 1100,
    cooldownMs: 2600,
    initialWarningDelayMs: 2600
  }),
  2: Object.freeze({
    warningMs: 1200,
    activeMs: 900,
    cooldownMs: 1700,
    initialWarningDelayMs: 1500
  })
});
const MOVEMENT_CONFIGS = Object.freeze({
  1: Object.freeze({ horizontalSpeed: 170, verticalSpeed: 120 }),
  2: Object.freeze({ horizontalSpeed: 210, verticalSpeed: 150 })
});
const FRACTURE_STABILITY_DAMAGE = 25;
let fractureZones = [];
let fracturePauseAt = null;

function createTraceWorkflowConfig(levelNumber) {
  const patternPoints = [];
  const reboundRoutes = [];
  for (let phase = 0; phase <= 30; phase += 1) {
    const progress = phase / 30;
    const x = levelNumber === 1
      ? -70 + progress * 140
      : Math.sin(progress * Math.PI * 4) * 62;
    const y = levelNumber === 1
      ? Math.sin(progress * Math.PI * 2) * 28
      : -72 + progress * 144;
    patternPoints.push(Object.freeze({ x, y }));
  }

  for (let phase = 0; phase < 30; phase += 1) {
    const phaseProgress = phase / 29;
    const source = {
      x: 270 + phaseProgress * 420,
      y: 180 + Math.sin(phaseProgress * Math.PI * 2) * 24
    };
    const bumper = {
      x: phase % 2 === 0 ? 165 : 795,
      y: 300 + (phase % 3) * 18
    };
    const target = {
      x: 270 + ((phase + 1) / 30) * 420,
      y: 180 + Math.sin(((phase + 1) / 30) * Math.PI * 2) * 24
    };
    const normal = phase % 2 === 0
      ? { x: Math.cos(0.35), y: Math.sin(0.35) }
      : { x: Math.cos(-0.35), y: Math.sin(-0.35) };

    const incoming = { x: bumper.x - source.x, y: bumper.y - source.y };
    const normalLength = Math.hypot(normal.x, normal.y);
    const normalUnit = { x: normal.x / normalLength, y: normal.y / normalLength };
    const dot = incoming.x * normalUnit.x + incoming.y * normalUnit.y;
    const reflected = {
      x: incoming.x - 2 * dot * normalUnit.x,
      y: incoming.y - 2 * dot * normalUnit.y
    };
    const toTarget = { x: target.x - bumper.x, y: target.y - bumper.y };
    const reflectedLength = Math.hypot(reflected.x, reflected.y);
    const targetLength = Math.hypot(toTarget.x, toTarget.y);
    const alignment = (
      reflected.x / reflectedLength * (toTarget.x / targetLength)
      + reflected.y / reflectedLength * (toTarget.y / targetLength)
    );
    if (alignment < 0.999) {
      throw new Error("Rebound route must reach its target after reflection.");
    }

    reboundRoutes.push(Object.freeze({
      source: Object.freeze(source),
      bumper: Object.freeze(bumper),
      target: Object.freeze(target),
      normal: Object.freeze(normal)
    }));
  }

  return Object.freeze({
    phaseCount: 30,
    completionTolerance: levelNumber === 1 ? 30 : 22,
    reboundRoutes: Object.freeze(reboundRoutes),
    blueprintPattern: Object.freeze({
      points: Object.freeze(patternPoints)
    })
  });
}

const GAME_STATES = Object.freeze({
  TITLE: "TITLE",
  LEVEL_SELECT: "LEVEL_SELECT",
  TUTORIAL: "TUTORIAL",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  LEVEL_COMPLETE: "LEVEL_COMPLETE",
  GAME_OVER: "GAME_OVER",
  VICTORY: "VICTORY"
});

const LEVEL_LINKAGE_CONFIGS = Object.freeze({
  1: Object.freeze({
    anchor: Object.freeze({ x: 480, y: 300, targetX: 480, targetY: 300 }),
    arms: Object.freeze([
      Object.freeze({ id: "left", length: 82, angle: -44, side: -1 }),
      Object.freeze({ id: "right", length: 82, angle: 44, side: 1 })
    ]),
    joints: Object.freeze([
      Object.freeze({ id: "left", x: 0, y: 0, radius: 6 }),
      Object.freeze({ id: "right", x: 0, y: 0, radius: 6 })
    ]),
    tracingPoint: Object.freeze({ x: 480, y: 300 }),
    projectedPoint: Object.freeze({ x: 480, y: 300 }),
    scaleRatio: Object.freeze({ value: 1, min: 0.8, max: 1.2, step: 0.2 }),
    armExtension: 1.35,
    armSpread: 44,
    traceWorkflow: createTraceWorkflowConfig(1),
    movementBounds: Object.freeze({ minX: 170, maxX: 790, minY: 255, maxY: 390 })
  }),
  2: Object.freeze({
    anchor: Object.freeze({ x: 480, y: 300, targetX: 480, targetY: 300 }),
    arms: Object.freeze([
      Object.freeze({ id: "left", length: 92, angle: -52, side: -1 }),
      Object.freeze({ id: "right", length: 92, angle: 52, side: 1 })
    ]),
    joints: Object.freeze([
      Object.freeze({ id: "left", x: 0, y: 0, radius: 7 }),
      Object.freeze({ id: "right", x: 0, y: 0, radius: 7 })
    ]),
    tracingPoint: Object.freeze({ x: 480, y: 300 }),
    projectedPoint: Object.freeze({ x: 480, y: 300 }),
    scaleRatio: Object.freeze({ value: 1, min: 0.85, max: 1.25, step: 0.1 }),
    armExtension: 1.42,
    armSpread: 52,
    traceWorkflow: createTraceWorkflowConfig(2),
    movementBounds: Object.freeze({ minX: 155, maxX: 805, minY: 245, maxY: 400 })
  })
});

let gameState = GAME_STATES.TITLE;
let score = 0;
let stability = 100;
let currentLevel = 1;
let tutorialStepIndex = 0;
let tutorialCompleted = false;
let nextPulseAt = 0;
let activePulse = null;
let messageTimeout = null;
let previousFrameTime = performance.now();
const pressedKeys = new Set();
let linkageConfiguration = pantographModels.createLinkageConfiguration(LEVEL_LINKAGE_CONFIGS[1]);
let level2SecondaryConfiguration = null;
let beatTimingSystem = pantographModels.createBeatTimingSystem(BEAT_CONFIGS[1]);
let signalMarker = {
  x: 480,
  y: 300,
  velocityX: 0,
  velocityY: 0,
  reboundTimer: 0,
  radius: 7
};
let level2SecondaryMarker = null;
let level2SecondaryFractureZones = [];

function resizeCanvas() {
  const bounds = canvas.getBoundingClientRect();
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  const backingWidth = Math.round(bounds.width * pixelRatio);
  const backingHeight = Math.round(bounds.height * pixelRatio);

  if (canvas.width !== backingWidth || canvas.height !== backingHeight) {
    canvas.width = backingWidth;
    canvas.height = backingHeight;
  }

  context.setTransform(
    backingWidth / PLAYFIELD_WIDTH,
    0,
    0,
    backingHeight / PLAYFIELD_HEIGHT,
    0,
    0
  );
}

function roundedRect(x, y, width, height, radius) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
}

function drawBlueprintWalls() {
  context.save();
  context.strokeStyle = "rgba(114, 233, 247, 0.25)";
  context.lineWidth = 2;
  context.setLineDash([10, 8]);

  context.strokeRect(28, 82, 160, 210);
  context.strokeRect(772, 82, 160, 210);
  context.beginPath();
  context.moveTo(28, 152);
  context.lineTo(188, 152);
  context.moveTo(28, 222);
  context.lineTo(188, 222);
  context.moveTo(772, 152);
  context.lineTo(932, 152);
  context.moveTo(772, 222);
  context.lineTo(932, 222);
  context.stroke();

  context.setLineDash([]);
  context.fillStyle = "rgba(114, 233, 247, 0.09)";
  context.font = "700 11px Courier New";
  context.textAlign = "left";
  context.fillText("COLD STORAGE WALL A", 40, 104);
  context.fillText("COLD STORAGE WALL B", 784, 104);
  context.restore();
}

function drawSourcePanels() {
  const panelGroups = [
    { x: 45, y: 118, label: "SOURCE 01" },
    { x: 789, y: 118, label: "SOURCE 02" }
  ];

  panelGroups.forEach((panel) => {
    context.save();
    context.fillStyle = "rgba(3, 20, 28, 0.9)";
    context.strokeStyle = "rgba(114, 233, 247, 0.42)";
    context.lineWidth = 1.5;
    roundedRect(panel.x, panel.y, 126, 118, 8);
    context.fill();
    context.stroke();

    context.fillStyle = "rgba(114, 233, 247, 0.12)";
    context.fillRect(panel.x + 12, panel.y + 24, 102, 2);
    context.fillRect(panel.x + 12, panel.y + 58, 102, 2);
    context.fillRect(panel.x + 12, panel.y + 92, 102, 2);

    for (let index = 0; index < 3; index += 1) {
      context.fillStyle = index === 1 ? "#72e9f7" : "rgba(114, 233, 247, 0.28)";
      context.beginPath();
      context.arc(panel.x + 24 + index * 38, panel.y + 42, 5, 0, Math.PI * 2);
      context.fill();
    }

    context.fillStyle = "#72e9f7";
    context.font = "700 9px Courier New";
    context.textAlign = "left";
    context.fillText(panel.label, panel.x + 12, panel.y + 16);
    context.restore();
  });
}

function drawPantographArrays() {
  const leftBase = 190;
  const rightBase = 770;

  context.save();
  context.strokeStyle = "rgba(114, 233, 247, 0.45)";
  context.lineWidth = 3;

  [0, 1, 2].forEach((index) => {
    const y = 306 + index * 32;
    context.beginPath();
    context.moveTo(leftBase, y);
    context.lineTo(leftBase - 46, y + 24);
    context.lineTo(leftBase - 80, y);
    context.moveTo(rightBase, y);
    context.lineTo(rightBase + 46, y + 24);
    context.lineTo(rightBase + 80, y);
    context.stroke();

    context.fillStyle = "#72e9f7";
    context.beginPath();
    context.arc(leftBase, y, 5, 0, Math.PI * 2);
    context.arc(rightBase, y, 5, 0, Math.PI * 2);
    context.fill();
  });
  context.restore();
}

function drawPantographLinkage() {
  drawPantographLinkageFor(linkageConfiguration);
  if (currentLevel === 2 && level2SecondaryConfiguration) {
    drawPantographLinkageFor(level2SecondaryConfiguration);
  }
}

function drawPantographLinkageFor(configuration) {
  const snapshot = configuration.getSnapshot();
  const { anchor, arms, joints, tracingPoint, projectedPoint, scaleRatio, configuration } = snapshot;
  const armSpread = configuration.armSpread * scaleRatio.value;

  context.save();
  context.translate(anchor.x, anchor.y);
  context.strokeStyle = "rgba(221, 253, 255, 0.82)";
  context.lineWidth = 3;
  context.shadowColor = "#72e9f7";
  context.shadowBlur = 10;

  arms.forEach((arm) => {
    const direction = arm.side;
    const armLength = arm.length * scaleRatio.value;
    const elbowY = Math.sin(arm.angle * Math.PI / 180) * armLength;
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(direction * armLength, elbowY);
    context.lineTo(direction * armLength * configuration.armExtension, armSpread * 0.5);
    context.stroke();
  });

  context.fillStyle = "#72e9f7";
  context.beginPath();
  context.arc(0, 0, 10 * scaleRatio.value, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#eaffff";
  joints.forEach((joint) => {
    context.beginPath();
    context.arc(
      joint.x - anchor.x,
      joint.y - anchor.y,
      joint.radius * scaleRatio.value,
      0,
      Math.PI * 2
    );
    context.fill();
  });

  context.fillStyle = "#d8ff72";
  context.beginPath();
  context.arc(tracingPoint.x - anchor.x, tracingPoint.y - anchor.y, 4, 0, Math.PI * 2);
  context.fill();

  context.strokeStyle = "rgba(216, 255, 114, 0.5)";
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(tracingPoint.x - anchor.x, tracingPoint.y - anchor.y);
  context.lineTo(projectedPoint.x - anchor.x, projectedPoint.y - anchor.y);
  context.stroke();

  context.fillStyle = "#d8ff72";
  context.beginPath();
  context.arc(
    projectedPoint.x - anchor.x,
    projectedPoint.y - anchor.y,
    7 * scaleRatio.value,
    0,
    Math.PI * 2
  );
  context.fill();
  context.restore();
}

function drawSignalMarker() {
  drawSignalMarkerFor(signalMarker);
  if (currentLevel === 2 && level2SecondaryMarker) {
    drawSignalMarkerFor(level2SecondaryMarker);
  }
}

function drawSignalMarkerFor(marker) {
  context.save();
  context.fillStyle = "#d8ff72";
  context.shadowColor = "#d8ff72";
  context.shadowBlur = 14;
  context.beginPath();
  context.arc(marker.x, marker.y, marker.radius, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawBeatIndicators(now) {
  const beatState = beatTimingSystem.getBeatState(now);
  const trackStart = 115;
  const trackEnd = 845;
  const trackWidth = trackEnd - trackStart;
  const targetX = trackStart + trackWidth * 0.5;
  const trackY = targetY - 34;
  const earlyWidth = (beatTimingSystem.earlyWindowMs / beatTimingSystem.beatIntervalMs) * trackWidth;
  const onTimeWidth = (beatTimingSystem.onTimeWindowMs / beatTimingSystem.beatIntervalMs) * trackWidth;
  const lateWidth = (beatTimingSystem.lateWindowMs / beatTimingSystem.beatIntervalMs) * trackWidth;

  context.save();
  context.lineCap = "round";
  context.strokeStyle = "rgba(114, 233, 247, 0.18)";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(trackStart, trackY);
  context.lineTo(trackEnd, trackY);
  context.stroke();

  context.strokeStyle = "rgba(216, 255, 114, 0.42)";
  context.lineWidth = 8;
  context.beginPath();
  context.moveTo(targetX - earlyWidth * 0.5, trackY);
  context.lineTo(targetX - onTimeWidth * 0.5, trackY);
  context.stroke();

  context.strokeStyle = "#72e9f7";
  context.lineWidth = 10;
  context.beginPath();
  context.moveTo(targetX - onTimeWidth * 0.5, trackY);
  context.lineTo(targetX + onTimeWidth * 0.5, trackY);
  context.stroke();

  context.strokeStyle = "rgba(169, 140, 255, 0.42)";
  context.lineWidth = 8;
  context.beginPath();
  context.moveTo(targetX + onTimeWidth * 0.5, trackY);
  context.lineTo(targetX + lateWidth * 0.5, trackY);
  context.stroke();

  const markerX = trackStart + trackWidth * beatState.beatProgress;
  context.fillStyle = "#eaffff";
  context.shadowColor = "#72e9f7";
  context.shadowBlur = 12;
  context.beginPath();
  context.arc(markerX, trackY, 7, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "rgba(114, 233, 247, 0.72)";
  context.shadowBlur = 0;
  context.font = "700 10px Courier New";
  context.textAlign = "left";
  context.fillText(`BEAT ${beatState.beatIndex + 1} · ${beatState.bpm} BPM`, trackStart, trackY - 14);
  context.restore();
}

function drawTraceWorkflow() {
  drawTraceWorkflowFor(linkageConfiguration);
  if (currentLevel === 2 && level2SecondaryConfiguration) {
    drawTraceWorkflowFor(level2SecondaryConfiguration);
  }
}

function drawTraceWorkflowFor(configuration) {
  const traceState = configuration.getTraceState();
  const miniaturePoints = traceState.blueprintPattern.points;
  const targetPoints = traceState.giantWallTargetPath.points;
  const currentIndex = Math.min(traceState.phaseIndex, targetPoints.length - 2);
  const reboundRoute = traceState.reboundRoutes[currentIndex];

  context.save();
  context.lineCap = "round";
  context.lineJoin = "round";

  context.strokeStyle = "rgba(114, 233, 247, 0.28)";
  context.lineWidth = 1.5;
  context.beginPath();
  miniaturePoints.forEach((point, index) => {
    const x = 108 + point.x * 0.34;
    const y = 176 + point.y * 0.34;
    if (index === 0) {
      context.moveTo(x, y);
    } else {
      context.lineTo(x, y);
    }
  });
  context.stroke();

  targetPoints.forEach((point, index) => {
    if (index === targetPoints.length - 1) {
      return;
    }

    const start = point;
    const end = targetPoints[index + 1];
    context.beginPath();
    context.moveTo(start.x, start.y);
    context.lineTo(end.x, end.y);

    if (index < currentIndex) {
      context.strokeStyle = "rgba(139, 245, 210, 0.42)";
      context.lineWidth = 2;
      context.setLineDash([]);

      if (reboundRoute) {
        context.strokeStyle = "#d8ff72";
        context.lineWidth = 3;
        context.beginPath();
        context.moveTo(reboundRoute.source.x, reboundRoute.source.y);
        context.lineTo(reboundRoute.bumper.x, reboundRoute.bumper.y);
        context.lineTo(reboundRoute.target.x, reboundRoute.target.y);
        context.stroke();

        context.fillStyle = "#d8ff72";
        context.beginPath();
        context.arc(reboundRoute.bumper.x, reboundRoute.bumper.y, 8, 0, Math.PI * 2);
        context.fill();

        const incomingAngle = Math.atan2(
          reboundRoute.bumper.y - reboundRoute.source.y,
          reboundRoute.bumper.x - reboundRoute.source.x
        );
        const reflectedAngle = Math.atan2(
          reboundRoute.reflected.y,
          reboundRoute.reflected.x
        );
        context.strokeStyle = "rgba(216, 255, 114, 0.55)";
        context.lineWidth = 1.5;
        context.beginPath();
        context.arc(reboundRoute.bumper.x, reboundRoute.bumper.y, 21, incomingAngle - 0.25, incomingAngle + 0.25);
        context.stroke();
        context.beginPath();
        context.arc(reboundRoute.bumper.x, reboundRoute.bumper.y, 21, reflectedAngle - 0.25, reflectedAngle + 0.25);
        context.stroke();
      }
    } else if (index === currentIndex) {
      context.strokeStyle = "#72e9f7";
      context.lineWidth = 5;
      context.setLineDash([]);
    } else if (index === currentIndex + 1) {
      context.strokeStyle = "#d8ff72";
      context.lineWidth = 3;
      context.setLineDash([10, 8]);
    } else {
      context.strokeStyle = "rgba(114, 233, 247, 0.12)";
      context.lineWidth = 1.5;
      context.setLineDash([4, 8]);
    }
    context.stroke();
  });
  context.setLineDash([]);

  const currentTarget = targetPoints[currentIndex];
  const nextTarget = targetPoints[Math.min(currentIndex + 1, targetPoints.length - 1)];
  context.fillStyle = "#72e9f7";
  context.beginPath();
  context.arc(currentTarget.x, currentTarget.y, 7, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#d8ff72";
  context.beginPath();
  context.arc(nextTarget.x, nextTarget.y, 9, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "rgba(114, 233, 247, 0.75)";
  context.font = "700 10px Courier New";
  context.textAlign = "left";
  context.fillText("BLUEPRINT PATH", 54, 278);
  context.fillText("GIANT-WALL TARGET", 610, 186);
  context.restore();
}

function drawBumperWalls() {
  context.save();
  context.fillStyle = "rgba(26, 79, 87, 0.86)";
  context.strokeStyle = "rgba(114, 233, 247, 0.48)";
  context.lineWidth = 2;

  context.save();
  context.translate(125, 332);
  context.rotate(-0.35);
  roundedRect(-58, -12, 116, 24, 8);
  context.fill();
  context.stroke();
  context.restore();

  context.save();
  context.translate(835, 332);
  context.rotate(0.35);
  roundedRect(-58, -12, 116, 24, 8);
  context.fill();
  context.stroke();
  context.restore();

  context.restore();
}

function drawSplitLaneFloor() {
  context.save();
  context.fillStyle = "rgba(114, 233, 247, 0.045)";
  context.beginPath();
  context.moveTo(185, 324);
  context.lineTo(480, 324);
  context.lineTo(455, 540);
  context.lineTo(90, 540);
  context.closePath();
  context.fill();
  context.beginPath();
  context.moveTo(480, 324);
  context.lineTo(775, 324);
  context.lineTo(870, 540);
  context.lineTo(505, 540);
  context.closePath();
  context.fill();

  context.strokeStyle = "rgba(114, 233, 247, 0.26)";
  context.lineWidth = 2;
  context.setLineDash([14, 10]);
  context.beginPath();
  context.moveTo(480, 324);
  context.lineTo(480, 540);
  context.stroke();
  context.setLineDash([]);
  context.restore();
}

function drawFractureZones() {
  drawFractureZonesFor(fractureZones);
  if (currentLevel === 2) {
    drawFractureZonesFor(level2SecondaryFractureZones);
  }
}

function drawFractureZonesFor(zones) {
  zones.forEach((zone) => {
    context.save();
    context.translate(zone.x, zone.y);
    context.scale(zone.flip, 1);
    const phaseColors = {
      warning: "#d8ff72",
      active: "#fb7185",
      cooldown: "rgba(188, 245, 255, 0.32)"
    };
    context.strokeStyle = phaseColors[zone.state];
    context.fillStyle = zone.state === "active"
      ? "rgba(251, 113, 133, 0.16)"
      : "rgba(188, 245, 255, 0.04)";
    context.lineWidth = zone.state === "active" ? 4 : 2;
    context.shadowColor = phaseColors[zone.state];
    context.shadowBlur = zone.state === "active" ? 18 : 8;
    context.beginPath();
    context.arc(0, 0, zone.radius, 0, Math.PI * 2);
    context.fill();
    context.stroke();

    context.shadowBlur = 0;
    context.strokeStyle = phaseColors[zone.state];
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(28, 18);
    context.lineTo(18, 42);
    context.lineTo(48, 60);
    context.moveTo(28, 18);
    context.lineTo(52, 10);
    context.moveTo(18, 42);
    context.lineTo(0, 70);
    context.stroke();

    context.fillStyle = phaseColors[zone.state];
    context.font = "700 9px Courier New";
    context.textAlign = "center";
    const label = zone.state === "warning"
      ? "WARNING"
      : zone.state === "active" ? "DANGER" : "COOLDOWN";
    context.fillText(label, 0, -zone.radius - 10);
    context.restore();
  });
}

function drawFractureZonesForState(now) {
  const fracturesActive = currentLevel !== 1 || tutorialCompleted;
  if (fracturesActive) {
    drawFractureZones(now);
  }
}

function drawFractureTelegraph(zone, now) {
  if (zone.state === "warning") {
    const elapsed = now - zone.stateStartedAt;
    const remaining = Math.max(0, FRACTURE_CONFIGS[currentLevel].warningMs - elapsed);
    const pulse = 1 + Math.sin(elapsed / 90) * 0.08;
    context.save();
    context.translate(zone.x, zone.y);
    context.strokeStyle = "#d8ff72";
    context.lineWidth = 3;
    context.setLineDash([8, 7]);
    context.beginPath();
    context.arc(0, 0, zone.radius * pulse, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([]);
    context.fillStyle = "#d8ff72";
    context.font = "700 11px Courier New";
    context.textAlign = "center";
    context.fillText(`FRACTURE IN ${(remaining / 1000).toFixed(1)}s`, 0, zone.radius + 22);
    context.restore();
  }
}

function resetFractureZones(now) {
  const fractureConfig = FRACTURE_CONFIGS[currentLevel];
  fracturePauseAt = null;
  fractureZones = [
    {
      x: 62,
      y: 426,
      flip: 1,
      radius: 48,
      state: "cooldown",
      stateStartedAt: now,
      warningAt: now + fractureConfig.initialWarningDelayMs,
      activeHit: false
    },
    {
      x: 898,
      y: 426,
      flip: -1,
      radius: 48,
      state: "cooldown",
      stateStartedAt: now,
      warningAt: now + fractureConfig.initialWarningDelayMs + 900,
      activeHit: false
    }
  ];
}

function createLevel2SecondaryConfig() {
  const base = LEVEL_LINKAGE_CONFIGS[2];
  return {
    ...base,
    anchor: { x: 630, y: 300, targetX: 630, targetY: 300 },
    tracingPoint: { x: 630, y: 300 },
    projectedPoint: { x: 630, y: 300 },
    movementBounds: { minX: 510, maxX: 790, minY: 245, maxY: 400 },
    traceWorkflow: createTraceWorkflowConfig(2)
  };
}

function createLevel2PrimaryConfig() {
  const base = LEVEL_LINKAGE_CONFIGS[2];
  return {
    ...base,
    anchor: { x: 330, y: 300, targetX: 330, targetY: 300 },
    tracingPoint: { x: 330, y: 300 },
    projectedPoint: { x: 330, y: 300 },
    movementBounds: { minX: 170, maxX: 450, minY: 245, maxY: 400 },
    traceWorkflow: createTraceWorkflowConfig(2)
  };
}

function createLevel2SecondaryMarker(config) {
  return {
    x: config.projectedPoint.x,
    y: config.projectedPoint.y,
    velocityX: 0,
    velocityY: 0,
    reboundTimer: 0,
    radius: 7
  };
}

function pauseFractureZones(now) {
  if (fracturePauseAt === null) {
    fracturePauseAt = now;
  }
}

function resumeFractureZones(now) {
  if (fracturePauseAt === null) {
    return;
  }

  const pausedDuration = now - fracturePauseAt;
  fractureZones.forEach((zone) => {
    zone.stateStartedAt += pausedDuration;
    zone.warningAt += pausedDuration;
  });
  level2SecondaryFractureZones.forEach((zone) => {
    zone.stateStartedAt += pausedDuration;
    zone.warningAt += pausedDuration;
  });
  fracturePauseAt = null;
}

function updateFractureZones(now, zones = fractureZones) {
  if (currentLevel === 1 && !tutorialCompleted) {
    return;
  }

  zones.forEach((zone) => {
    if (zone.state === "cooldown" && now >= zone.warningAt) {
      zone.state = "warning";
      zone.stateStartedAt = now;
      zone.activeHit = false;
    } else if (zone.state === "warning"
      && now >= zone.stateStartedAt + FRACTURE_CONFIGS[currentLevel].warningMs) {
      zone.state = "active";
      zone.stateStartedAt = now;
      zone.activeHit = false;
    } else if (zone.state === "active"
      && now >= zone.stateStartedAt + FRACTURE_CONFIGS[currentLevel].activeMs) {
      zone.state = "cooldown";
      zone.stateStartedAt = now;
      zone.warningAt = now + FRACTURE_CONFIGS[currentLevel].cooldownMs;
      zone.activeHit = false;
    }
  });
}

function resolveFractureCollision(marker = signalMarker, zones = fractureZones) {
  if (currentLevel === 1 && !tutorialCompleted) {
    return;
  }

  zones.forEach((zone) => {
    if (zone.state !== "active" || zone.activeHit) {
      return;
    }

    const offsetX = marker.x - zone.x;
    const offsetY = marker.y - zone.y;
    const distance = Math.hypot(offsetX, offsetY);
    const dangerRadius = zone.radius + marker.radius;
    if (distance > dangerRadius) {
      return;
    }

    const normalLength = distance > 0 ? distance : 1;
    const normal = distance > 0
      ? { x: offsetX / normalLength, y: offsetY / normalLength }
      : { x: 1, y: 0 };
    if (!Number.isFinite(normal.x) || !Number.isFinite(normal.y)) {
      return;
    }

    zone.activeHit = true;
    marker.x = zone.x + normal.x * (dangerRadius + 2);
    marker.y = zone.y + normal.y * (dangerRadius + 2);
    const reflected = pantographModels.reflectDirection(
      { x: marker.velocityX, y: marker.velocityY },
      normal
    );
    marker.velocityX = reflected.x;
    marker.velocityY = reflected.y;
    marker.reboundTimer = 0.22;
    stability = Math.max(0, stability - FRACTURE_STABILITY_DAMAGE);
    showMessage("Brittle frost fracture!");
    updateHud();

    if (stability <= 0) {
      setState(GAME_STATES.GAME_OVER);
    }
  });
}

function drawVault(now) {
  const background = context.createLinearGradient(0, 0, 0, PLAYFIELD_HEIGHT);
  background.addColorStop(0, "#071620");
  background.addColorStop(0.55, "#092832");
  background.addColorStop(1, "#02070d");
  context.fillStyle = background;
  context.fillRect(0, 0, PLAYFIELD_WIDTH, PLAYFIELD_HEIGHT);

  context.strokeStyle = "rgba(117, 239, 255, 0.08)";
  context.lineWidth = 1;
  for (let x = 0; x <= PLAYFIELD_WIDTH; x += 40) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, PLAYFIELD_HEIGHT);
    context.stroke();
  }
  for (let y = 0; y <= PLAYFIELD_HEIGHT; y += 40) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(PLAYFIELD_WIDTH, y);
    context.stroke();
  }

  drawBlueprintWalls();
  drawSourcePanels();

  context.save();
  context.translate(PLAYFIELD_WIDTH / 2, 255);
  context.strokeStyle = "rgba(117, 239, 255, 0.22)";
  context.lineWidth = 18;
  context.beginPath();
  context.arc(0, 0, 122, 0, Math.PI * 2);
  context.stroke();
  context.lineWidth = 3;
  context.beginPath();
  context.arc(0, 0, 86, 0, Math.PI * 2);
  context.stroke();

  context.fillStyle = "rgba(114, 233, 247, 0.12)";
  context.beginPath();
  context.arc(0, 0, 65, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#a9f7ff";
  context.beginPath();
  context.arc(0, 0, 22, 0, Math.PI * 2);
  context.fill();
  context.restore();

  context.fillStyle = "rgba(4, 18, 25, 0.76)";
  context.fillRect(0, 324, PLAYFIELD_WIDTH, 216);

  drawSplitLaneFloor();
  drawPantographArrays();
  drawBumperWalls();
  fractureZones.forEach((zone) => drawFractureTelegraph(zone, now));
  if (currentLevel === 2) {
    level2SecondaryFractureZones.forEach((zone) => drawFractureTelegraph(zone, now));
  }
  drawFractureZonesForState(now);
  drawPantographLinkage();

  context.strokeStyle = "rgba(114, 233, 247, 0.55)";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(115, targetY);
  context.lineTo(845, targetY);
  context.stroke();

  context.fillStyle = "rgba(114, 233, 247, 0.08)";
  context.font = "700 13px Arial";
  context.textAlign = "left";
  context.fillText("SYNC LINE", 115, targetY - 12);
}

function drawLanes() {
  lanePositions.forEach((x, index) => {
    context.strokeStyle = "rgba(114, 233, 247, 0.14)";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(x, 150);
    context.lineTo(x, 500);
    context.stroke();

    context.fillStyle = "rgba(5, 21, 29, 0.9)";
    context.strokeStyle = laneColors[index];
    context.lineWidth = 2;
    roundedRect(x - 38, 458, 76, 48, 10);
    context.fill();
    context.stroke();

    context.fillStyle = laneColors[index];
    context.font = "800 18px Courier New";
    context.textAlign = "center";
    context.fillText(laneKeys[index].toUpperCase(), x, 489);
  });
}

function drawPulse(pulse) {
  const progress = pulse.elapsedMs / pulse.durationMs;
  const y = 150 + progress * (targetY - 150);
  const lane = pulse.lane;
  const x = lanePositions[lane];

  context.save();
  context.shadowColor = laneColors[lane];
  context.shadowBlur = 18;
  context.fillStyle = laneColors[lane];
  context.beginPath();
  context.arc(x, y, 19, 0, Math.PI * 2);
  context.fill();
  context.restore();

  context.strokeStyle = "rgba(255, 255, 255, 0.7)";
  context.lineWidth = 2;
  context.beginPath();
  context.arc(x, y, 10, 0, Math.PI * 2);
  context.stroke();
}

function drawIdleCore(now) {
  const phase = now / 800;
  const radius = 23 + Math.sin(phase) * 3;
  context.fillStyle = "rgba(114, 233, 247, 0.13)";
  context.beginPath();
  context.arc(PLAYFIELD_WIDTH / 2, 255, radius + 18, 0, Math.PI * 2);
  context.fill();
}

function render(now) {
  drawVault(now);
  drawTraceWorkflow();
  drawSignalMarker();
  drawBeatIndicators(now);
  drawLanes();
  drawIdleCore(now);
  if (activePulse) {
    drawPulse(activePulse);
  }
}

function updateHud() {
  scoreValue.textContent = String(score).padStart(4, "0");
  stabilityValue.textContent = `${stability}%`;
  const beatState = beatTimingSystem.getBeatState(performance.now());
  timingValue.textContent = `${beatState.bpm} BPM · ${Math.round(beatState.beatProgress * 100)}%`;
  if (gameState === GAME_STATES.PLAYING) {
    const traceState = linkageConfiguration.getTraceState();
    const primaryProgress = `L ${Math.min(traceState.phaseIndex + 1, traceState.phaseCount)}/${traceState.phaseCount}`;
    if (currentLevel === 2 && level2SecondaryConfiguration) {
      const secondaryTraceState = level2SecondaryConfiguration.getTraceState();
      const secondaryProgress = `R ${Math.min(secondaryTraceState.phaseIndex + 1, secondaryTraceState.phaseCount)}/${secondaryTraceState.phaseCount}`;
      sequenceValue.textContent = `${primaryProgress} · ${secondaryProgress}`;
    } else {
      sequenceValue.textContent = `PHASE ${Math.min(traceState.phaseIndex + 1, traceState.phaseCount)}/${traceState.phaseCount}`;
    }
    return;
  }

  const stateLabels = {
    [GAME_STATES.TITLE]: "READY",
    [GAME_STATES.LEVEL_SELECT]: "SELECT",
    [GAME_STATES.TUTORIAL]: "GUIDE",
    [GAME_STATES.PAUSED]: "PAUSED",
    [GAME_STATES.LEVEL_COMPLETE]: "CLEARED",
    [GAME_STATES.GAME_OVER]: "FAULT",
    [GAME_STATES.VICTORY]: "VICTORY"
  };
  sequenceValue.textContent = stateLabels[gameState];
}

function showMessage(text) {
  messageElement.textContent = text;
  messageElement.classList.add("is-visible");
  window.clearTimeout(messageTimeout);
  messageTimeout = window.setTimeout(() => {
    messageElement.classList.remove("is-visible");
  }, 850);
}

function setState(nextState) {
  const now = performance.now();
  if (nextState === GAME_STATES.PAUSED && gameState === GAME_STATES.PLAYING) {
    beatTimingSystem.pause(now);
    pauseFractureZones(now);
  } else if (nextState === GAME_STATES.PLAYING && gameState === GAME_STATES.PAUSED) {
    beatTimingSystem.resume(now);
    resumeFractureZones(now);
  }
  gameState = nextState;
  pressedKeys.clear();
  previousFrameTime = performance.now();
  const isPlaying = nextState === GAME_STATES.PLAYING;
  startOverlay.classList.toggle("is-hidden", isPlaying);
  stateActions.hidden = nextState === GAME_STATES.LEVEL_SELECT || isPlaying;
  levelSelectActions.hidden = nextState !== GAME_STATES.LEVEL_SELECT;
  mainMenuButton.hidden = true;
  startButton.hidden = false;
  secondaryButton.hidden = false;

  const overlayContent = {
    [GAME_STATES.TITLE]: {
      kicker: "Cryogenic Rhythm Puzzle",
      title: "Awaken the Pantograph",
      description: "Match the four vault pulses as they reach the synchronization line.",
      primary: "Start",
      secondary: "Tutorial"
    },
    [GAME_STATES.LEVEL_SELECT]: {
      kicker: "Vault Select",
      title: "Choose a Level",
      description: "Level 1 is a short calibration. Level 2 is a longer vault sequence.",
      primary: "",
      secondary: ""
    },
    [GAME_STATES.TUTORIAL]: {
      kicker: "Pantograph Guide",
      title: "How to Synchronize",
      description: "Press D, F, J, or K when a pulse reaches the cyan line. Use arrows as alternate controls.",
      primary: "Start Level 1",
      secondary: "Main Menu"
    },
    [GAME_STATES.PAUSED]: {
      kicker: "Sequence Suspended",
      title: "Game Paused",
      description: "The vault clock is frozen. Resume when ready.",
      primary: "Resume",
      secondary: "Restart"
    },
    [GAME_STATES.LEVEL_COMPLETE]: {
      kicker: "Vault Synchronized",
      title: "Level Complete",
      description: currentLevel === 1
        ? "Calibration complete. Continue to the longer Shifting Vault sequence."
        : "The vault sequence is stable.",
      primary: "Continue",
      secondary: "Main Menu"
    },
    [GAME_STATES.GAME_OVER]: {
      kicker: "Vault Failure",
      title: "Game Over",
      description: "Stability reached zero. Restart this level or return to the main menu.",
      primary: "Restart",
      secondary: "Main Menu"
    },
    [GAME_STATES.VICTORY]: {
      kicker: "All Vaults Stable",
      title: "Victory",
      description: "Every cryogenic sequence has been synchronized successfully.",
      primary: "Restart",
      secondary: "Main Menu"
    }
  };

  const content = overlayContent[nextState];
  if (content) {
    overlayKicker.textContent = content.kicker;
    overlayTitle.textContent = content.title;
    overlayDescription.textContent = content.description;
    startButton.textContent = content.primary;
    secondaryButton.textContent = content.secondary;
  }

  if (nextState === GAME_STATES.LEVEL_SELECT) {
    stateActions.hidden = false;
    startButton.hidden = true;
    secondaryButton.hidden = true;
    mainMenuButton.hidden = false;
  }

  if (nextState === GAME_STATES.PAUSED) {
    mainMenuButton.hidden = false;
  }

  updateHud();
}

const TUTORIAL_STEPS = Object.freeze([
  Object.freeze({
    title: "Align the Linkage",
    instruction: "Move the pantograph anchor to the cyan alignment target.",
    target: Object.freeze({ x: 480, y: 300 }),
    tolerance: 14
  }),
  Object.freeze({
    title: "Adjust the Scale",
    instruction: "Press Q or E, or use the mouse wheel, until the scale is 120%.",
    targetScale: 1.2
  }),
  Object.freeze({
    title: "Use an Indirect Rebound",
    instruction: "Move the tracing marker toward the angled bumper, then let it rebound to the yellow target.",
    target: Object.freeze({ x: 690, y: 320 }),
    tolerance: 22
  }),
  Object.freeze({
    title: "Trace the Blueprint",
    instruction: "Follow the miniature blueprint onto the giant wall. The next segment is shown in yellow.",
    trace: true
  })
]);

function showTutorialStep(stepIndex) {
  tutorialStepIndex = Math.max(0, Math.min(TUTORIAL_STEPS.length - 1, stepIndex));
  const step = TUTORIAL_STEPS[tutorialStepIndex];
  tutorialStep.textContent = `Step ${tutorialStepIndex + 1} of ${TUTORIAL_STEPS.length}`;
  tutorialTitle.textContent = step.title;
  tutorialInstruction.textContent = step.instruction;
  tutorialContinueButton.hidden = true;
  tutorialPanel.hidden = false;
  showMessage(step.title);
}

function hideTutorialPanel() {
  tutorialPanel.hidden = true;
  tutorialContinueButton.hidden = true;
}

function completeTutorialStep() {
  const step = TUTORIAL_STEPS[tutorialStepIndex];
  if (tutorialStepIndex >= TUTORIAL_STEPS.length - 1) {
    tutorialCompleted = true;
    hideTutorialPanel();
    const now = performance.now();
    resetFractureZones(now);
    linkageConfiguration.reset(LEVEL_LINKAGE_CONFIGS[1]);
    const projected = linkageConfiguration.projectedPoint;
    signalMarker = {
      x: projected.x,
      y: projected.y,
      velocityX: 0,
      velocityY: 0,
      reboundTimer: 0,
      radius: 7
    };
    activePulse = null;
    nextPulseAt = beatTimingSystem.getNextBeatTime(now);
    showMessage("Tutorial complete — fracture cycle active");
    return;
  }

  tutorialContinueButton.hidden = false;
  tutorialContinueButton.textContent = `Continue to ${TUTORIAL_STEPS[tutorialStepIndex + 1].title}`;
  showMessage(`${step.title} complete`);
}

function updateTutorialProgress() {
  if (currentLevel !== 1 || gameState !== GAME_STATES.PLAYING || tutorialCompleted) {
    return;
  }

  const step = TUTORIAL_STEPS[tutorialStepIndex];
  const anchor = linkageConfiguration.anchor;
  let completed = false;

  if (tutorialStepIndex === 0) {
    completed = Math.hypot(anchor.x - step.target.x, anchor.y - step.target.y) <= step.tolerance;
  } else if (tutorialStepIndex === 1) {
    completed = Math.abs(linkageConfiguration.scaleRatio.value - step.targetScale) <= 0.001;
  } else if (tutorialStepIndex === 2) {
    const traceState = linkageConfiguration.getTraceState();
    const reboundAcknowledged = traceState.reboundAcknowledged[0];
    completed = reboundAcknowledged
      && Math.hypot(signalMarker.x - step.target.x, signalMarker.y - step.target.y) <= step.tolerance;
  } else if (step.trace) {
    const traceState = linkageConfiguration.getTraceState();
    const percent = Math.round(traceState.progress * 100);
    tutorialInstruction.textContent =
      `${step.instruction} Progress: ${percent}% · ${traceState.withinTolerance
        ? "Nice alignment"
        : traceState.distanceToSegment <= traceState.completionTolerance * 2
          ? "Almost aligned — move closer"
          : "Follow the yellow preview"}`;
    completed = traceState.completed;
  }

  if (completed && tutorialContinueButton.hidden) {
    completeTutorialStep();
  }
}

function startLevel(levelNumber) {
  currentLevel = levelNumber;
  beatTimingSystem = pantographModels.createBeatTimingSystem(BEAT_CONFIGS[levelNumber]);
  const now = performance.now();
  beatTimingSystem.reset(now);
  score = 0;
  stability = 100;
  activePulse = null;
  tutorialCompleted = false;
  tutorialStepIndex = 0;
  resetFractureZones(now);
  linkageConfiguration.reset(levelNumber === 2
    ? createLevel2PrimaryConfig()
    : LEVEL_LINKAGE_CONFIGS[levelNumber]);
  level2SecondaryConfiguration = levelNumber === 2
    ? pantographModels.createLinkageConfiguration(createLevel2SecondaryConfig())
    : null;
  level2SecondaryMarker = level2SecondaryConfiguration
    ? createLevel2SecondaryMarker(createLevel2SecondaryConfig())
    : null;
  level2SecondaryFractureZones = levelNumber === 2
    ? [
        { ...fractureZones[1], x: 898, y: 426, flip: -1, state: "cooldown", stateStartedAt: now, warningAt: now + 2400 },
        { ...fractureZones[1], x: 898, y: 426, flip: -1, state: "cooldown", stateStartedAt: now, warningAt: now + 3300 }
      ]
    : [];
  if (levelNumber === 2) {
    fractureZones = [{ ...fractureZones[0], x: 62, y: 426, flip: 1 }];
  }
  const projected = linkageConfiguration.projectedPoint;
  signalMarker = {
    x: projected.x,
    y: projected.y,
    velocityX: 0,
    velocityY: 0,
    reboundTimer: 0,
    radius: 7
  };
  nextPulseAt = beatTimingSystem.getNextBeatTime(now);
  setState(GAME_STATES.PLAYING);
  if (levelNumber === 1) {
    showTutorialStep(0);
  } else {
    hideTutorialPanel();
  }
  updateHud();
  showMessage("Sequence engaged");
}

function spawnPulse(now) {
  const targetAt = beatTimingSystem.getNextBeatTime(now);
  activePulse = {
    lane: Math.floor(Math.random() * lanePositions.length),
    startedAt: now,
    targetAt,
    durationMs: Math.max(1, targetAt - now),
    elapsedMs: 0
  };
  nextPulseAt = targetAt + beatTimingSystem.beatIntervalMs;
  updateHud();
}

function resolveHit(lane) {
  if (gameState !== GAME_STATES.PLAYING || !activePulse) {
    return;
  }

  const now = performance.now();
  const timing = beatTimingSystem.judgeInput(now, activePulse.targetAt);

  if (lane === activePulse.lane && timing.accepted) {
    const timingScore = timing.label === "on-time"
      ? 250
      : timing.label === "early" ? 170 : 140;
    score += timingScore;
    stability = Math.min(100, stability + 2);
    showMessage(timing.label === "on-time"
      ? "On-time sync"
      : timing.label === "early" ? "Early sync" : "Late sync");
  } else {
    stability = Math.max(0, stability - 12);
    if (!timing.accepted) {
      showMessage(timing.direction === "early" ? "Too early" : "Too late");
    } else {
      showMessage(`Wrong channel · ${timing.label}`);
    }
  }

  activePulse = null;
  updateHud();

  if (stability <= 0) {
    setState(GAME_STATES.GAME_OVER);
  }
}

function updateSignalLane(configuration, marker, segments, zones, deltaSeconds, now, steeringX, steeringY) {
  const anchor = configuration.anchor;
  const movementConfig = MOVEMENT_CONFIGS[currentLevel];
  configuration.setTarget(
    anchor.targetX + steeringX * movementConfig.horizontalSpeed * deltaSeconds,
    anchor.targetY + steeringY * movementConfig.verticalSpeed * deltaSeconds
  );
  configuration.update(deltaSeconds);

  const projected = configuration.projectedPoint;
  const previousMarker = { x: marker.x, y: marker.y };
  const desiredVelocityX = (projected.x - marker.x) * 8;
  const desiredVelocityY = (projected.y - marker.y) * 8;
  if (marker.reboundTimer <= 0) {
    const velocitySmoothing = Math.min(1, deltaSeconds * 8);
    marker.velocityX += (desiredVelocityX - marker.velocityX) * velocitySmoothing;
    marker.velocityY += (desiredVelocityY - marker.velocityY) * velocitySmoothing;
  } else {
    marker.reboundTimer -= deltaSeconds;
  }

  const currentMarker = {
    x: marker.x + marker.velocityX * deltaSeconds,
    y: marker.y + marker.velocityY * deltaSeconds
  };
  let collisionResult = null;
  segments.forEach((segment) => {
    const result = pantographModels.resolveSweptSegmentCollision({
      previousPosition: previousMarker,
      currentPosition: currentMarker,
      velocity: { x: marker.velocityX, y: marker.velocityY },
      radius: marker.radius,
      segment
    });
    if (result && (!collisionResult || result.time < collisionResult.time)) {
      collisionResult = result;
    }
  });

  if (collisionResult) {
    marker.x = collisionResult.point.x + collisionResult.normal.x * (marker.radius + 1);
    marker.y = collisionResult.point.y + collisionResult.normal.y * (marker.radius + 1);
    marker.velocityX = collisionResult.reflectedVelocity.x;
    marker.velocityY = collisionResult.reflectedVelocity.y;
    marker.reboundTimer = 0.22;
    const traceState = configuration.getTraceState();
    configuration.recordRebound(traceState.phaseIndex);
    showMessage("Bumper rebound");
  } else {
    marker.x = currentMarker.x;
    marker.y = currentMarker.y;
  }

  const traceState = configuration.updateTracePoint(marker);
  updateFractureZones(now, zones);
  resolveFractureCollision(marker, zones);
  return traceState;
}

function update(deltaSeconds, now) {
  if (gameState === GAME_STATES.PLAYING) {
    const horizontal = (pressedKeys.has("ArrowRight") ? 1 : 0) - (pressedKeys.has("ArrowLeft") ? 1 : 0);
    const vertical = (pressedKeys.has("ArrowDown") ? 1 : 0) - (pressedKeys.has("ArrowUp") ? 1 : 0);
    const hasOpposingHorizontal = pressedKeys.has("ArrowLeft") && pressedKeys.has("ArrowRight");
    const hasOpposingVertical = pressedKeys.has("ArrowUp") && pressedKeys.has("ArrowDown");
    const steeringX = hasOpposingHorizontal ? 0 : horizontal;
    const steeringY = hasOpposingVertical ? 0 : vertical;

    const primaryTraceState = updateSignalLane(
      linkageConfiguration,
      signalMarker,
      [bumperSegments[0]],
      fractureZones,
      deltaSeconds,
      now,
      steeringX,
      steeringY
    );
    let secondaryTraceState = null;
    if (currentLevel === 2 && level2SecondaryConfiguration) {
      const secondaryHorizontal = (pressedKeys.has("m") ? 1 : 0) - (pressedKeys.has("n") ? 1 : 0);
      const secondaryVertical = (pressedKeys.has("h") ? 1 : 0) - (pressedKeys.has("y") ? 1 : 0);
      secondaryTraceState = updateSignalLane(
        level2SecondaryConfiguration,
        level2SecondaryMarker,
        [bumperSegments[1]],
        level2SecondaryFractureZones,
        deltaSeconds,
        now,
        secondaryHorizontal,
        secondaryVertical
      );
    }

    updateTutorialProgress();
    updateHud();

    if (primaryTraceState.completed
      && (currentLevel === 1 || secondaryTraceState?.completed)) {
      setState(currentLevel === 1 ? GAME_STATES.LEVEL_COMPLETE : GAME_STATES.VICTORY);
      return;
    }

    if (!activePulse && now >= nextPulseAt) {
      spawnPulse(now);
    }

    if (activePulse) {
      activePulse.elapsedMs += deltaSeconds * 1000;
      if (now > activePulse.targetAt + beatTimingSystem.lateWindowMs) {
        activePulse = null;
        stability = Math.max(0, stability - 12);
        showMessage("Pulse missed");
        updateHud();
        if (stability <= 0) {
          setState(GAME_STATES.GAME_OVER);
        }
      }
    }
  }
}

function gameLoop(now) {
  const deltaSeconds = Math.min((now - previousFrameTime) / 1000, 0.05);
  previousFrameTime = now;

  update(deltaSeconds, now);
  render(now);
  window.requestAnimationFrame(gameLoop);
}

function keyToLane(key) {
  const normalized = key.toLowerCase();
  return laneKeys.indexOf(normalized);
}

function adjustScale(direction, configuration = linkageConfiguration) {
  const value = configuration.adjustScale(direction);
  showMessage(`Scale ${Math.round(value * 100)}%`);
}

function startRhythmAction() {
  if (gameState !== GAME_STATES.PLAYING) {
    return;
  }

  if (!activePulse) {
    spawnPulse(performance.now());
    showMessage("Pulse launched");
  } else {
    showMessage("Pulse already active");
  }
}

function canvasCoordinates(event) {
  const bounds = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - bounds.left) * (PLAYFIELD_WIDTH / bounds.width),
    y: (event.clientY - bounds.top) * (PLAYFIELD_HEIGHT / bounds.height)
  };
}

function pointerLane(x, y) {
  if (y < 405 || y > 515) {
    return -1;
  }

  return lanePositions.findIndex((laneX) => Math.abs(laneX - x) <= 48);
}

function handlePointerMove(event) {
  if (gameState !== GAME_STATES.PLAYING) {
    return;
  }

  const { x, y } = canvasCoordinates(event);
  const configuration = currentLevel === 2 && x >= PLAYFIELD_WIDTH / 2
    ? level2SecondaryConfiguration
    : linkageConfiguration;
  configuration.setTarget(x, y);
}

function handlePointerDown(event) {
  if (gameState !== GAME_STATES.PLAYING || event.button !== 0) {
    return;
  }

  event.preventDefault();
  canvas.setPointerCapture(event.pointerId);
  const { x, y } = canvasCoordinates(event);
  const lane = pointerLane(x, y);

  if (lane >= 0) {
    resolveHit(lane);
  } else if (Math.hypot(
    x - (currentLevel === 2 && x >= PLAYFIELD_WIDTH / 2
      ? level2SecondaryConfiguration.anchor.x
      : linkageConfiguration.anchor.x),
    y - (currentLevel === 2 && x >= PLAYFIELD_WIDTH / 2
      ? level2SecondaryConfiguration.anchor.y
      : linkageConfiguration.anchor.y)
  ) <= 58) {
    startRhythmAction();
  } else {
    const configuration = currentLevel === 2 && x >= PLAYFIELD_WIDTH / 2
      ? level2SecondaryConfiguration
      : linkageConfiguration;
    configuration.setTarget(x, y);
  }
}

function handlePointerUp(event) {
  if (canvas.hasPointerCapture(event.pointerId)) {
    canvas.releasePointerCapture(event.pointerId);
  }
}

function handleWheel(event) {
  if (gameState !== GAME_STATES.PLAYING) {
    return;
  }

  event.preventDefault();
  const { x } = canvasCoordinates(event);
  const configuration = currentLevel === 2 && x >= PLAYFIELD_WIDTH / 2
    ? level2SecondaryConfiguration
    : linkageConfiguration;
  adjustScale(event.deltaY < 0 ? 1 : -1, configuration);
}

function handlePrimaryAction() {
  if (gameState === GAME_STATES.TITLE) {
    setState(GAME_STATES.LEVEL_SELECT);
  } else if (gameState === GAME_STATES.TUTORIAL) {
    startLevel(1);
  } else if (gameState === GAME_STATES.PAUSED) {
    setState(GAME_STATES.PLAYING);
  } else if (gameState === GAME_STATES.LEVEL_COMPLETE) {
    if (currentLevel === 1) {
      startLevel(2);
    } else {
      setState(GAME_STATES.VICTORY);
    }
  } else if (gameState === GAME_STATES.GAME_OVER || gameState === GAME_STATES.VICTORY) {
    startLevel(currentLevel);
  }
}

function handleSecondaryAction() {
  if (gameState === GAME_STATES.TITLE) {
    setState(GAME_STATES.TUTORIAL);
  } else if (gameState === GAME_STATES.TUTORIAL || gameState === GAME_STATES.LEVEL_COMPLETE
    || gameState === GAME_STATES.GAME_OVER || gameState === GAME_STATES.VICTORY) {
    setState(GAME_STATES.TITLE);
  } else if (gameState === GAME_STATES.PAUSED) {
    startLevel(currentLevel);
  }
}

function handleMainMenu() {
  setState(GAME_STATES.TITLE);
}

startButton.addEventListener("click", handlePrimaryAction);
secondaryButton.addEventListener("click", handleSecondaryAction);
mainMenuButton.addEventListener("click", handleMainMenu);
levelOneButton.addEventListener("click", () => startLevel(1));
levelTwoButton.addEventListener("click", () => startLevel(2));
tutorialContinueButton.addEventListener("click", () => {
  if (tutorialStepIndex < TUTORIAL_STEPS.length - 1) {
    showTutorialStep(tutorialStepIndex + 1);
  }
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (gameState === GAME_STATES.PLAYING) {
      setState(GAME_STATES.PAUSED);
    } else if (gameState === GAME_STATES.PAUSED) {
      setState(GAME_STATES.PLAYING);
    }
    return;
  }

  if (event.target instanceof Element && event.target.closest("button")) {
    return;
  }

  const normalizedKey = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "n", "m", "y", "h", "q", "e", "r", "t", " ", "Enter"].includes(normalizedKey)) {
    event.preventDefault();
    if (event.repeat) {
      return;
    }

    if (normalizedKey === "q" || normalizedKey === "e" || normalizedKey === "r" || normalizedKey === "t") {
      pressedKeys.add(normalizedKey);
      const scaleConflict = normalizedKey === "q" || normalizedKey === "e"
        ? pressedKeys.has("q") && pressedKeys.has("e")
        : pressedKeys.has("r") && pressedKeys.has("t");
      if (!scaleConflict) {
        const direction = normalizedKey === "e" || normalizedKey === "t" ? 1 : -1;
        const configuration = normalizedKey === "r" || normalizedKey === "t"
          ? level2SecondaryConfiguration || linkageConfiguration
          : linkageConfiguration;
        adjustScale(direction, configuration);
      }
    } else if (normalizedKey === " " || normalizedKey === "Enter") {
      pressedKeys.add(normalizedKey);
      const activeStartKeys = [" ", "Enter"].filter((key) => pressedKeys.has(key));
      if (activeStartKeys.length === 1) {
        startRhythmAction();
      }
    } else {
      pressedKeys.add(normalizedKey);
    }
    return;
  }

  const lane = keyToLane(event.key);
  if (lane >= 0) {
    event.preventDefault();
    if (event.repeat) {
      return;
    }

    pressedKeys.add(event.key.toLowerCase());
    const activeLaneKeys = laneKeys.filter((key) => pressedKeys.has(key));
    if (activeLaneKeys.length === 1) {
      resolveHit(lane);
    }
  }
});

window.addEventListener("keyup", (event) => {
  const normalizedKey = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  pressedKeys.delete(normalizedKey);
});

window.addEventListener("blur", () => pressedKeys.clear());

canvas.addEventListener("pointermove", handlePointerMove);
canvas.addEventListener("pointerdown", handlePointerDown);
canvas.addEventListener("pointerup", handlePointerUp);
canvas.addEventListener("pointercancel", handlePointerUp);
canvas.addEventListener("wheel", handleWheel, { passive: false });

resizeCanvas();
if ("ResizeObserver" in window) {
  new ResizeObserver(resizeCanvas).observe(canvas);
} else {
  window.addEventListener("resize", resizeCanvas);
}

beatTimingSystem.reset(performance.now());
setState(GAME_STATES.TITLE);
window.requestAnimationFrame(gameLoop);
