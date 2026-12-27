const canvas = document.getElementById("gameCanvas");
const context = canvas.getContext("2d");
const welcomeScreen = document.getElementById("welcomeScreen");
const gamePanel = document.getElementById("gamePanel");
const playGameButton = document.getElementById("playGameButton");
const instructionsButton = document.getElementById("instructionsButton");
const instructionsScreen = document.getElementById("instructionsScreen");
const instructionsBackButton = document.getElementById("instructionsBackButton");
const instructionsStartButton = document.getElementById("instructionsStartButton");
const eventCardDeck = document.getElementById("eventCardDeck");
const timelineSlots = document.getElementById("timelineSlots");
const eventStatus = document.getElementById("eventStatus");
const eventScore = document.getElementById("eventScore");
const eventLevel = document.getElementById("eventLevel");
const eventTimer = document.getElementById("eventTimer");
const eventTime = document.getElementById("eventTime");
const levelActionButton = document.getElementById("levelActionButton");
const eventTutorial = document.getElementById("eventTutorial");
const eventBoardEyebrow = document.getElementById("eventBoardEyebrow");
const eventBoardTitle = document.getElementById("eventBoardTitle");
const eventProgress = document.getElementById("eventProgress");
const eventTotalScore = document.getElementById("eventTotalScore");
const winScreen = document.getElementById("winScreen");
const loseScreen = document.getElementById("loseScreen");
const finalScore = document.getElementById("finalScore");
const loseScore = document.getElementById("loseScore");
const winRestartButton = document.getElementById("winRestartButton");
const loseRestartButton = document.getElementById("loseRestartButton");
const audioControl = document.getElementById("audioControl");
const audioControlText = document.getElementById("audioControlText");

const questions = [
  {
    era: "Ancient Egypt",
    question: "Which river was central to ancient Egyptian civilization?",
    options: ["The Nile", "The Tigris", "The Thames", "The Danube"],
    answer: 0
  },
  {
    era: "Ancient Rome",
    question: "Which city was buried by Mount Vesuvius in 79 CE?",
    options: ["Athens", "Pompeii", "Sparta", "Alexandria"],
    answer: 1
  },
  {
    era: "The Renaissance",
    question: "Which artist painted the Mona Lisa?",
    options: ["Michelangelo", "Raphael", "Leonardo da Vinci", "Donatello"],
    answer: 2
  }
];

let currentQuestion = 0;
let score = 0;
let gameState = "question";
let feedback = "";
let timelineScore = 0;
let levelMistakes = 0;
let perfectBonusAwarded = false;
let currentLevel = 1;
let levelState = "playing";
let timeRemaining = 60;
let timerIntervalId = null;
let stagePhase = 0;
let selectedEventCard = null;
let dragState = null;
let currentLevelEvents = [];
const progressStorageKey = "historyQuestProgress";
let levelProgress = loadLevelProgress();
let audioContext = null;
let audioMasterGain = null;
let audioMusicGain = null;
let audioEffectGain = null;
let audioEnabled = false;
let musicIntervalId = null;
let musicNoteIndex = 0;
const movementKeys = new Set();
const player = {
  x: 105,
  y: 275,
  width: 56,
  height: 71,
  velocity: 0,
  direction: 1,
  walkPhase: 0,
  moving: false
};
let lastFrameTime = performance.now();

function updateAudioControl() {
  audioControl.setAttribute("aria-pressed", String(audioEnabled));
  audioControl.setAttribute("aria-label", audioEnabled ? "Mute sound" : "Enable sound");
  audioControlText.textContent = audioEnabled ? "Sound On" : "Sound Off";
  audioControl.querySelector("span").textContent = audioEnabled ? "🔊" : "🔇";
}

function ensureAudioContext() {
  if (audioContext) {
    return audioContext;
  }

  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    throw new Error("Web Audio is not supported by this browser.");
  }

  audioContext = new AudioContextConstructor();
  audioMasterGain = audioContext.createGain();
  audioMusicGain = audioContext.createGain();
  audioEffectGain = audioContext.createGain();

  audioMasterGain.gain.value = 0;
  audioMusicGain.gain.value = 0.12;
  audioEffectGain.gain.value = 0.22;
  audioMusicGain.connect(audioMasterGain);
  audioEffectGain.connect(audioMasterGain);
  audioMasterGain.connect(audioContext.destination);
  return audioContext;
}

function scheduleMusicNote() {
  if (!audioEnabled || !audioContext) {
    return;
  }

  const pattern = [220, 261.63, 329.63, 392, 329.63, 261.63, 196, 246.94];
  const frequency = pattern[musicNoteIndex % pattern.length];
  musicNoteIndex += 1;
  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const envelope = audioContext.createGain();

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(frequency, now);
  envelope.gain.setValueAtTime(0.0001, now);
  envelope.gain.exponentialRampToValueAtTime(0.09, now + 0.03);
  envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
  oscillator.connect(envelope);
  envelope.connect(audioMusicGain);
  oscillator.start(now);
  oscillator.stop(now + 0.5);
}

function startMusic() {
  if (musicIntervalId !== null) {
    return;
  }

  scheduleMusicNote();
  musicIntervalId = window.setInterval(scheduleMusicNote, 560);
}

function stopMusic() {
  if (musicIntervalId !== null) {
    window.clearInterval(musicIntervalId);
    musicIntervalId = null;
  }
}

function playTone(frequency, duration, delay = 0, waveform = "sine", volume = 0.13) {
  if (!audioEnabled || !audioContext) {
    return;
  }

  const startTime = audioContext.currentTime + delay;
  const oscillator = audioContext.createOscillator();
  const envelope = audioContext.createGain();
  oscillator.type = waveform;
  oscillator.frequency.setValueAtTime(frequency, startTime);
  envelope.gain.setValueAtTime(0.0001, startTime);
  envelope.gain.exponentialRampToValueAtTime(volume, startTime + 0.012);
  envelope.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  oscillator.connect(envelope);
  envelope.connect(audioEffectGain);
  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.02);
}

function playEffect(effectName) {
  if (!audioEnabled) {
    return;
  }

  if (effectName === "select") {
    playTone(520, 0.09, 0, "sine", 0.11);
  } else if (effectName === "correct") {
    playTone(523.25, 0.14, 0, "sine", 0.14);
    playTone(659.25, 0.16, 0.11, "sine", 0.14);
    playTone(783.99, 0.2, 0.22, "sine", 0.14);
  } else if (effectName === "incorrect") {
    playTone(220, 0.17, 0, "sawtooth", 0.12);
    playTone(174.61, 0.22, 0.12, "sawtooth", 0.11);
  } else if (effectName === "levelComplete") {
    [392, 523.25, 659.25, 783.99].forEach((frequency, index) => {
      playTone(frequency, 0.28, index * 0.12, "triangle", 0.13);
    });
  } else if (effectName === "gameOver") {
    [261.63, 196, 146.83].forEach((frequency, index) => {
      playTone(frequency, 0.32, index * 0.18, "triangle", 0.14);
    });
  }
}

async function toggleAudio() {
  try {
    const context = ensureAudioContext();
    if (context.state === "suspended") {
      await context.resume();
    }

    audioEnabled = !audioEnabled;
    if (audioEnabled) {
      audioMasterGain.gain.cancelScheduledValues(context.currentTime);
      audioMasterGain.gain.setTargetAtTime(0.22, context.currentTime, 0.02);
      startMusic();
    } else {
      audioMasterGain.gain.cancelScheduledValues(context.currentTime);
      audioMasterGain.gain.setTargetAtTime(0, context.currentTime, 0.02);
      stopMusic();
    }
    updateAudioControl();
  } catch (error) {
    console.error("Unable to initialize audio:", error);
    audioControl.disabled = true;
    audioControlText.textContent = "Audio Unavailable";
    audioControl.setAttribute("aria-label", "Audio unavailable");
  }
}

function loadLevelProgress() {
  const defaultProgress = {
    unlockedLevel: 1,
    level1Completed: false,
    level2Completed: false,
    level1Score: 0,
    level2Score: 0
  };

  try {
    const storedProgress = window.localStorage.getItem(progressStorageKey);
    return storedProgress ? { ...defaultProgress, ...JSON.parse(storedProgress) } : defaultProgress;
  } catch (error) {
    return defaultProgress;
  }
}

function saveLevelProgress() {
  try {
    window.localStorage.setItem(progressStorageKey, JSON.stringify(levelProgress));
  } catch (error) {
    setEventStatus("Progress could not be saved in this browser.", "error");
  }
}

function getTotalScore() {
  return levelProgress.level1Score + levelProgress.level2Score;
}

function updateProgressDisplay() {
  eventTotalScore.textContent = String(getTotalScore());
  if (levelProgress.level2Completed) {
    eventProgress.textContent = "Progress: Level 1 complete · Level 2 complete";
  } else if (levelProgress.level1Completed) {
    eventProgress.textContent = "Progress: Level 1 complete · Level 2 unlocked";
  } else {
    eventProgress.textContent = "Progress: Level 1 available · Level 2 locked";
  }
}

function getPlatformRects() {
  return [205, 390, 575, 760].map((baseX, index) => {
    const platformShift = currentLevel === 2
      ? Math.sin(stagePhase + index * 1.15) * 14
      : 0;
    const platformLift = currentLevel === 2
      ? Math.sin(stagePhase * 0.8 + index) * 5
      : 0;
    const x = baseX + platformShift;
    const platformY = 276 + platformLift;
    return {
      left: x - 42,
      right: x + 42,
      top: platformY - 1,
      bottom: platformY + 29
    };
  });
}

function updateEventScore() {
  eventScore.textContent = String(timelineScore);
  eventScore.classList.remove("score-updated");
  void eventScore.offsetWidth;
  eventScore.classList.add("score-updated");
}

function roundedRect(x, y, width, height, radius, fillColor) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
  context.fillStyle = fillColor;
  context.fill();
}

function drawAdventureScene() {
  const sky = context.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, "#8ab7b5");
  sky.addColorStop(0.48, "#d9b875");
  sky.addColorStop(1, "#5c3d28");
  context.fillStyle = sky;
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.fillStyle = "rgba(255, 224, 157, 0.55)";
  context.beginPath();
  context.arc(790, 82, 52, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#6f6b60";
  context.beginPath();
  context.moveTo(0, 220);
  context.lineTo(120, 120);
  context.lineTo(230, 220);
  context.lineTo(360, 95);
  context.lineTo(510, 220);
  context.lineTo(655, 108);
  context.lineTo(785, 220);
  context.lineTo(960, 105);
  context.lineTo(960, 300);
  context.lineTo(0, 300);
  context.closePath();
  context.fill();

  context.fillStyle = "#8c7859";
  context.fillRect(0, 245, canvas.width, 95);

  context.fillStyle = "#cab17f";
  context.fillRect(40, 155, 135, 105);
  context.fillRect(65, 130, 85, 25);
  context.fillRect(50, 119, 115, 12);
  context.fillStyle = "#8c7552";
  for (let x = 55; x <= 145; x += 30) {
    context.fillRect(x, 164, 14, 96);
  }
  context.fillStyle = "#d5bd8b";
  context.fillRect(53, 154, 110, 12);

  context.fillStyle = "#d0ae72";
  context.beginPath();
  context.moveTo(840, 250);
  context.lineTo(875, 158);
  context.lineTo(910, 250);
  context.closePath();
  context.fill();
  context.fillStyle = "#9d7d50";
  context.beginPath();
  context.moveTo(875, 158);
  context.lineTo(910, 250);
  context.lineTo(875, 250);
  context.closePath();
  context.fill();

  const geometryShift = currentLevel === 2 ? Math.sin(stagePhase) * 12 : 0;
  context.strokeStyle = "#f3d184";
  context.lineWidth = 7;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(150, 283);
  context.bezierCurveTo(290, 238 + geometryShift, 410, 305 - geometryShift, 525, 270);
  context.bezierCurveTo(660, 228 + geometryShift, 735, 280 - geometryShift, 835, 252);
  context.stroke();

  context.strokeStyle = "#4d3728";
  context.lineWidth = 2;
  context.setLineDash([8, 11]);
  context.beginPath();
  context.moveTo(150, 283);
  context.bezierCurveTo(290, 238 + geometryShift, 410, 305 - geometryShift, 525, 270);
  context.bezierCurveTo(660, 228 + geometryShift, 735, 280 - geometryShift, 835, 252);
  context.stroke();
  context.setLineDash([]);

  getPlatformRects().forEach((platform, index) => {
    const x = (platform.left + platform.right) / 2;
    const platformY = platform.top + 1;
    context.fillStyle = "#60452f";
    context.fillRect(x - 48, platformY + 10, 96, 18);
    context.fillStyle = index % 2 === 0 ? "#d5b06f" : "#b98c50";
    context.fillRect(x - 42, platformY, 84, 12);
    context.beginPath();
    context.arc(x, platformY - 1, 8, 0, Math.PI * 2);
    context.fill();
  });

  drawExplorer(player.x, player.y, player.direction, player.walkPhase, player.moving);
  drawTorch(318, 244);
  drawVase(690, 254);
  drawScroll(745, 268);

  context.fillStyle = "#3d2d24";
  context.fillRect(0, 305, canvas.width, 235);
  context.fillStyle = "#6b4a33";
  context.fillRect(0, 305, canvas.width, 16);
}

function drawExplorer(x, y, direction, phase, moving) {
  const bob = moving ? Math.sin(phase * 2) * 2 : Math.sin(phase) * 0.8;
  const legSwing = moving ? Math.sin(phase) * 7 : 0;
  const armSwing = moving ? Math.sin(phase + Math.PI) * 5 : 0;

  context.save();
  context.translate(x, y);
  context.scale(direction, 1);
  context.translate(0, bob);

  context.fillStyle = "#75502f";
  context.fillRect(-25, -42, 10, 32);
  context.fillStyle = "#2b1d16";
  context.fillRect(-13, -42, 26, 46);
  context.fillStyle = "#d6a66c";
  context.beginPath();
  context.arc(0, -57, 14, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#513823";
  context.beginPath();
  context.arc(0, -61, 15, Math.PI, Math.PI * 2);
  context.fill();
  context.fillRect(-21, -62, 42, 7);
  context.fillStyle = "#b58a50";
  context.fillRect(-17, -29, 34, 10);
  context.fillStyle = "#263c3f";
  context.save();
  context.translate(-9, -17);
  context.rotate(legSwing * Math.PI / 180);
  context.fillRect(-6, 0, 12, 20);
  context.restore();
  context.save();
  context.translate(9, -17);
  context.rotate(-legSwing * Math.PI / 180);
  context.fillRect(-6, 0, 12, 20);
  context.restore();
  context.fillStyle = "#d6a66c";
  context.save();
  context.translate(-28, -35);
  context.rotate(armSwing * Math.PI / 180);
  context.fillRect(-4, 0, 9, 32);
  context.restore();
  context.save();
  context.translate(28, -35);
  context.rotate(-armSwing * Math.PI / 180);
  context.fillRect(-5, 0, 9, 32);
  context.restore();
  context.restore();
}

function drawTorch(x, y) {
  context.fillStyle = "#6f4428";
  context.fillRect(x - 4, y, 8, 48);
  context.fillStyle = "#f59e0b";
  context.beginPath();
  context.moveTo(x, y - 18);
  context.bezierCurveTo(x + 18, y, x + 12, y + 19, x, y + 10);
  context.bezierCurveTo(x - 12, y + 19, x - 18, y, x, y - 18);
  context.fill();
  context.fillStyle = "#fde68a";
  context.beginPath();
  context.arc(x, y + 3, 6, 0, Math.PI * 2);
  context.fill();
}

function drawVase(x, y) {
  context.fillStyle = "#b75c35";
  context.beginPath();
  context.moveTo(x - 14, y - 24);
  context.quadraticCurveTo(x - 22, y, x - 10, y + 17);
  context.lineTo(x + 10, y + 17);
  context.quadraticCurveTo(x + 22, y, x + 14, y - 24);
  context.closePath();
  context.fill();
  context.fillStyle = "#e6b763";
  context.fillRect(x - 17, y - 28, 34, 7);
}

function drawScroll(x, y) {
  context.fillStyle = "#e6c27d";
  context.fillRect(x - 24, y - 8, 48, 17);
  context.beginPath();
  context.arc(x - 24, y, 9, 0, Math.PI * 2);
  context.arc(x + 24, y, 9, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#765536";
  context.fillRect(x - 13, y - 2, 26, 2);
}

function drawBackground() {
  drawAdventureScene();
}

function drawText(text, x, y, size, color, align = "left") {
  context.fillStyle = color;
  context.font = `700 ${size}px Georgia`;
  context.textAlign = align;
  context.fillText(text, x, y);
}

function drawQuestionPanel() {
  const question = questions[currentQuestion];

  roundedRect(35, 325, 890, 190, 18, "rgba(14, 31, 38, 0.94)");
  context.strokeStyle = "#efc56e";
  context.lineWidth = 2;
  context.strokeRect(36, 326, 888, 188);

  drawText(`ERA ${currentQuestion + 1} / ${questions.length}`, 60, 354, 16, "#efc56e");
  drawText(question.era, 900, 354, 16, "#efc56e", "right");
  drawText(question.question, 480, 387, 23, "#fef3c7", "center");

  question.options.forEach((option, index) => {
    const column = index % 2;
    const row = Math.floor(index / 2);
    const x = 60 + column * 445;
    const y = 410 + row * 54;
    roundedRect(x, y, 405, 42, 9, "#fef3c7");
    drawText(`${index + 1}. ${option}`, x + 18, y + 28, 18, "#451a03");
  });

  drawText(`Knowledge: ${score}`, 900, 505, 16, "#cbd5e1", "right");
}

function drawResultPanel() {
  roundedRect(215, 185, 530, 225, 18, "rgba(14, 31, 38, 0.94)");
  context.strokeStyle = "#efc56e";
  context.lineWidth = 2;
  context.strokeRect(216, 186, 528, 223);
  drawText("QUEST COMPLETE", canvas.width / 2, 245, 46, "#fde68a", "center");
  drawText(`You collected ${score} of ${questions.length} knowledge points`, canvas.width / 2, 287, 22, "#fef3c7", "center");
  roundedRect(canvas.width / 2 - 145, 325, 290, 65, 12, "#f59e0b");
  drawText("PLAY AGAIN", canvas.width / 2, 366, 23, "#451a03", "center");
}

function drawWelcome() {
  drawBackground();
  drawText("HISTORY QUEST", canvas.width / 2, 150, 66, "#fde68a", "center");
  drawText("A journey through the ages", canvas.width / 2, 205, 27, "#fef3c7", "center");
  roundedRect(canvas.width / 2 - 135, 300, 270, 76, 12, "#f59e0b");
  drawText("BEGIN THE QUEST", canvas.width / 2, 349, 25, "#451a03", "center");
  drawText("G0379", canvas.width / 2, 460, 18, "#cbd5e1", "center");
}

function drawQuestion() {
  drawBackground();
  drawQuestionPanel();
}

function drawResult() {
  drawBackground();
  drawResultPanel();
}

function render() {
  if (gameState === "welcome") {
    drawWelcome();
  } else if (gameState === "question") {
    drawQuestion();
  } else {
    drawResult();
  }

  if (feedback) {
    drawText(feedback, canvas.width / 2, 508, 22, "#ffffff", "center");
  }
}

function canvasCoordinates(event) {
  const bounds = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - bounds.left) * (canvas.width / bounds.width),
    y: (event.clientY - bounds.top) * (canvas.height / bounds.height)
  };
}

function chooseAnswer(index) {
  const question = questions[currentQuestion];

  if (index === question.answer) {
    score += 1;
    feedback = "Correct!";
    playEffect("correct");
  } else {
    feedback = `The answer was ${question.options[question.answer]}.`;
    playEffect("incorrect");
  }

  currentQuestion += 1;
  if (currentQuestion >= questions.length) {
    gameState = "result";
  }

  render();
  window.setTimeout(() => {
    feedback = "";
    render();
  }, 900);
}

function startGame() {
  currentQuestion = 0;
  score = 0;
  feedback = "";
  timelineScore = 0;
  levelMistakes = 0;
  perfectBonusAwarded = false;
  movementKeys.clear();
  gameState = "question";
  welcomeScreen.hidden = true;
  instructionsScreen.hidden = true;
  gamePanel.hidden = false;
  winScreen.hidden = true;
  loseScreen.hidden = true;
  startLevel(1);
  render();
}

function startLevel(levelNumber) {
  if (levelNumber > levelProgress.unlockedLevel) {
    setEventStatus("Level 2 is locked. Complete Level 1 to unlock it.", "error");
    return false;
  }

  stopTimer();
  currentLevel = levelNumber;
  stagePhase = 0;
  levelState = "playing";
  timelineScore = 0;
  levelMistakes = 0;
  perfectBonusAwarded = false;
  movementKeys.clear();
  initializeEventCards(levelNumber);
  levelActionButton.hidden = true;

  if (levelNumber === 2) {
    eventBoardEyebrow.textContent = "Shifting Time Bridge";
    eventBoardTitle.textContent = "Cross the Moving Bridge";
    eventTimer.hidden = false;
    eventTutorial.hidden = true;
    startTimer();
  } else {
    eventBoardEyebrow.textContent = "Beginner's Timeline Hall";
    eventBoardTitle.textContent = "Order the Events";
    eventTimer.hidden = true;
    eventTutorial.hidden = false;
  }
  updateProgressDisplay();
  return true;
}

function updateTimerDisplay() {
  const minutes = Math.floor(timeRemaining / 60);
  const seconds = timeRemaining % 60;
  eventTime.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  eventTimer.classList.toggle("is-warning", timeRemaining <= 10);
}

function stopTimer() {
  if (timerIntervalId !== null) {
    window.clearInterval(timerIntervalId);
    timerIntervalId = null;
  }
}

function startTimer() {
  stopTimer();
  timeRemaining = 60;
  updateTimerDisplay();
  timerIntervalId = window.setInterval(() => {
    timeRemaining -= 1;
    updateTimerDisplay();
    if (timeRemaining <= 0) {
      triggerLoseState();
    }
  }, 1000);
}

function triggerLoseState() {
  if (levelState !== "playing") {
    return;
  }

  stopTimer();
  levelState = "lost";
  playEffect("gameOver");
  timeRemaining = 0;
  updateTimerDisplay();
  eventCardDeck.querySelectorAll(".event-card").forEach((card) => {
    card.disabled = true;
  });
  timelineSlots.querySelectorAll(".timeline-slot").forEach((slot) => {
    slot.setAttribute("aria-disabled", "true");
  });
  levelActionButton.hidden = true;
  showLoseScreen();
}

function shuffle(items) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]];
  }
  return shuffled;
}

function setEventStatus(message, state = "") {
  eventStatus.textContent = message;
  eventStatus.classList.toggle("is-success", state === "success");
  eventStatus.classList.toggle("is-error", state === "error");
}

function validateChronologicalSequence() {
  const slots = Array.from(timelineSlots.querySelectorAll(".timeline-slot"));
  const placedCards = slots.map((slot) => slot.querySelector(".event-card"));
  if (placedCards.some((card) => !card)) {
    return false;
  }

  const playerSequence = placedCards.map((card) => Number(card.dataset.levelPosition));
  const correctSequence = currentLevelEvents
    .map((event) => event.levelPosition)
    .sort((first, second) => first - second);
  const sequenceIsCorrect = playerSequence.every(
    (position, index) => position === correctSequence[index]
  );

  slots.forEach((slot, index) => {
    const card = placedCards[index];
    const cardIsCorrect = playerSequence[index] === correctSequence[index];
    slot.classList.toggle("is-correct", cardIsCorrect);
    slot.classList.toggle("is-incorrect", !cardIsCorrect);
    card.classList.toggle("is-correct", cardIsCorrect);
    card.classList.toggle("is-incorrect", !cardIsCorrect);
  });

  if (sequenceIsCorrect) {
    if (levelMistakes === 0 && !perfectBonusAwarded) {
      timelineScore += 100;
      perfectBonusAwarded = true;
      updateEventScore();
      completeLevel("Perfect level! Chronological order correct with no mistakes. +100 bonus!");
    } else {
      completeLevel("Timeline complete! Your event order is chronologically correct.");
    }
  } else {
    setEventStatus("The sequence is not correct. Move the highlighted event card to its correct slot.", "error");
  }
  return sequenceIsCorrect;
}

function selectEventCard(card) {
  if (card.disabled) {
    return;
  }

  if (selectedEventCard) {
    selectedEventCard.classList.remove("is-selected");
    selectedEventCard.setAttribute("aria-pressed", "false");
  }

  selectedEventCard = card;
  selectedEventCard.classList.add("is-selected");
  selectedEventCard.setAttribute("aria-pressed", "true");
  playEffect("select");
  setEventStatus(`${card.dataset.title} selected. Choose a timeline slot.`);
}

function clearSelectedEventCard() {
  if (selectedEventCard) {
    selectedEventCard.classList.remove("is-selected");
    selectedEventCard.setAttribute("aria-pressed", "false");
  }
  selectedEventCard = null;
}

function createEventCard(event) {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "event-card";
  card.dataset.position = String(event.position);
  card.dataset.levelPosition = String(event.levelPosition);
  card.dataset.title = event.title;
  card.setAttribute("aria-label", `${event.title}. ${event.explanation}`);
  card.setAttribute("aria-pressed", "false");
  card.innerHTML = `
    <span class="event-card-era">${event.era}</span>
    <span class="event-card-title">${event.title}</span>
    <span class="event-card-description">${event.explanation}</span>
  `;

  card.addEventListener("pointerdown", (eventObject) => beginCardDrag(eventObject, card));
  card.addEventListener("pointermove", moveCardDrag);
  card.addEventListener("pointerup", endCardDrag);
  card.addEventListener("pointercancel", cancelCardDrag);
  card.addEventListener("keydown", (eventObject) => {
    if (eventObject.key === "Enter" || eventObject.key === " ") {
      eventObject.preventDefault();
      selectEventCard(card);
    }
  });
  return card;
}

function createTimelineSlot(position) {
  const slot = document.createElement("div");
  slot.className = "timeline-slot";
  slot.dataset.position = String(position);
  slot.dataset.label = position === 1 ? "1 · Earliest" : position === 4 ? "4 · Latest" : `Slot ${position}`;
  slot.setAttribute("role", "button");
  slot.setAttribute("tabindex", "0");
  slot.setAttribute("aria-label", `Timeline slot ${position}`);
  slot.setAttribute("aria-disabled", "false");
  slot.addEventListener("click", () => {
    if (selectedEventCard) {
      placeEventCard(selectedEventCard, slot);
    }
  });
  slot.addEventListener("keydown", (event) => {
    if ((event.key === "Enter" || event.key === " ") && selectedEventCard) {
      event.preventDefault();
      placeEventCard(selectedEventCard, slot);
    }
  });
  return slot;
}

function initializeEventCards(levelNumber = 1) {
  const database = window.HistoryQuestEventDatabase;
  if (!database) {
    setEventStatus("The event database could not be loaded.", "error");
    return;
  }

  const levelPositions = levelNumber === 1
    ? [23, 24, 29, 30]
    : [9, 10, 11, 12];
  currentLevelEvents = levelPositions
    .map((position) => database.getByPosition(position))
    .filter(Boolean)
    .sort((first, second) => first.position - second.position)
    .map((event, index) => ({ ...event, levelPosition: index + 1 }));
  eventCardDeck.replaceChildren();
  timelineSlots.replaceChildren();
  clearSelectedEventCard();
  timelineScore = 0;
  levelMistakes = 0;
  perfectBonusAwarded = false;
  eventScore.textContent = "0";
  eventLevel.textContent = levelNumber === 1 ? "Level 1 · Timeline Hall" : "Level 2 · Challenge";
  setEventStatus(levelNumber === 1
    ? "Welcome to the Timeline Hall. Select a familiar event card, then choose a slot."
    : "The bridge shifts gently. Place all four challenging events in the correct order.");

  for (let position = 1; position <= 4; position += 1) {
    timelineSlots.append(createTimelineSlot(position));
  }
  shuffle(currentLevelEvents).forEach((event) => {
    eventCardDeck.append(createEventCard(event));
  });
}

function beginCardDrag(event, card) {
  if (card.disabled || event.button !== 0) {
    return;
  }

  event.preventDefault();
  selectEventCard(card);
  card.setPointerCapture(event.pointerId);
  dragState = {
    card,
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    dragging: false,
    ghost: null
  };
}

function moveCardDrag(event) {
  if (!dragState || dragState.pointerId !== event.pointerId) {
    return;
  }

  const distance = Math.hypot(event.clientX - dragState.startX, event.clientY - dragState.startY);
  if (!dragState.dragging && distance > 8) {
    dragState.dragging = true;
    dragState.card.classList.add("is-dragging");
    dragState.ghost = dragState.card.cloneNode(true);
    dragState.ghost.className = "event-card event-card-ghost";
    dragState.ghost.removeAttribute("aria-pressed");
    dragState.ghost.style.width = `${dragState.card.offsetWidth}px`;
    document.body.append(dragState.ghost);
  }

  if (!dragState.dragging) {
    return;
  }

  event.preventDefault();
  dragState.ghost.style.left = `${event.clientX - dragState.ghost.offsetWidth / 2}px`;
  dragState.ghost.style.top = `${event.clientY - dragState.ghost.offsetHeight / 2}px`;

  timelineSlots.querySelectorAll(".timeline-slot").forEach((slot) => {
    slot.classList.remove("is-drop-target");
  });
  const target = document.elementFromPoint(event.clientX, event.clientY)?.closest(".timeline-slot");
  if (target && !target.dataset.occupied) {
    target.classList.add("is-drop-target");
  }
}

function finishCardDrag(event, cancelled = false) {
  if (!dragState || dragState.pointerId !== event.pointerId) {
    return;
  }

  const { card, dragging, ghost } = dragState;
  const target = dragging
    ? document.elementFromPoint(event.clientX, event.clientY)?.closest(".timeline-slot")
    : null;

  if (ghost) {
    ghost.remove();
  }
  card.classList.remove("is-dragging");
  timelineSlots.querySelectorAll(".timeline-slot").forEach((slot) => {
    slot.classList.remove("is-drop-target");
  });

  if (!cancelled && dragging && target) {
    placeEventCard(card, target);
  } else if (!cancelled && !dragging) {
    selectEventCard(card);
  }

  dragState = null;
}

function endCardDrag(event) {
  finishCardDrag(event);
}

function cancelCardDrag(event) {
  finishCardDrag(event, true);
}

function placeEventCard(card, slot) {
  if (!card || card.disabled || !slot) {
    setEventStatus("That timeline slot is already filled.", "error");
    return;
  }

  const sourceSlot = card.closest(".timeline-slot");
  if (sourceSlot === slot) {
    setEventStatus("Choose a different timeline slot for this event.", "error");
    return;
  }
  if (slot.dataset.occupied) {
    setEventStatus("That timeline slot is already filled.", "error");
    return;
  }

  const correct = Number(card.dataset.levelPosition) === Number(slot.dataset.position);
  if (sourceSlot) {
    delete sourceSlot.dataset.occupied;
    sourceSlot.setAttribute("aria-disabled", "false");
    sourceSlot.classList.remove("is-correct", "is-incorrect");
  }

  if (correct) {
    slot.dataset.occupied = "true";
    slot.setAttribute("aria-disabled", "true");
    slot.classList.add("is-correct");
    card.classList.add("is-correct");
    card.classList.remove("is-incorrect");
    slot.append(card);
    card.disabled = true;
    card.setAttribute("aria-disabled", "true");
    clearSelectedEventCard();
    timelineScore += 25;
    updateEventScore();
    playEffect("correct");
    setEventStatus(`${card.dataset.title} is in the correct chronological position.`, "success");
  } else {
    levelMistakes += 1;
    slot.dataset.occupied = "true";
    slot.setAttribute("aria-disabled", "true");
    slot.classList.add("is-incorrect");
    card.classList.add("is-incorrect");
    card.classList.remove("is-correct");
    slot.append(card);
    card.setAttribute("aria-disabled", "false");
    clearSelectedEventCard();
    playEffect("incorrect");
    setEventStatus(`${card.dataset.title} is in the wrong position. Drag or tap it to a different slot.`, "error");
  }

  validateChronologicalSequence();
}

function completeLevel(message) {
  if (levelState !== "playing") {
    return;
  }

  stopTimer();
  levelState = "won";
  playEffect("levelComplete");
  eventCardDeck.querySelectorAll(".event-card").forEach((card) => {
    card.disabled = true;
  });
  setEventStatus(message, "success");

  if (currentLevel === 1) {
    levelProgress.level1Completed = true;
    levelProgress.level1Score = Math.max(levelProgress.level1Score, timelineScore);
    levelProgress.unlockedLevel = 2;
    saveLevelProgress();
    updateProgressDisplay();
    levelActionButton.textContent = "Start Challenge";
    setEventStatus("Level 1 complete! Timeline Hall mastered. Level 2 unlocked.", "success");
  } else {
    levelProgress.level2Completed = true;
    levelProgress.level2Score = Math.max(levelProgress.level2Score, timelineScore);
    saveLevelProgress();
    updateProgressDisplay();
    levelActionButton.textContent = "Play Challenge Again";
    setEventStatus("Level 2 complete! The Shifting Time Bridge has been mastered.", "success");
    showWinScreen();
  }
  levelActionButton.hidden = false;
}

function showWinScreen() {
  gamePanel.hidden = true;
  loseScreen.hidden = true;
  winScreen.hidden = false;
  finalScore.textContent = String(getTotalScore());
}

function showLoseScreen() {
  gamePanel.hidden = true;
  winScreen.hidden = true;
  loseScreen.hidden = false;
  loseScore.textContent = String(levelProgress.level1Score + timelineScore);
}

function restartGame() {
  stopTimer();
  levelProgress = {
    unlockedLevel: 1,
    level1Completed: false,
    level2Completed: false,
    level1Score: 0,
    level2Score: 0
  };
  try {
    window.localStorage.removeItem(progressStorageKey);
  } catch (error) {
    setEventStatus("Progress could not be reset in this browser.", "error");
  }
  winScreen.hidden = true;
  loseScreen.hidden = true;
  gamePanel.hidden = false;
  startLevel(1);
}

winRestartButton.addEventListener("click", restartGame);
loseRestartButton.addEventListener("click", restartGame);
audioControl.addEventListener("click", toggleAudio);

levelActionButton.addEventListener("click", () => {
  if (currentLevel === 1) {
    startLevel(2);
  } else if (levelProgress.unlockedLevel >= 2) {
    startLevel(2);
  }
});

function updatePlayer(deltaSeconds) {
  const movingLeft = movementKeys.has("ArrowLeft") || movementKeys.has("a");
  const movingRight = movementKeys.has("ArrowRight") || movementKeys.has("d");
  const inputDirection = Number(movingRight) - Number(movingLeft);
  const targetVelocity = inputDirection * 220;
  const smoothing = Math.min(1, deltaSeconds * 14);
  const previousX = player.x;

  player.velocity += (targetVelocity - player.velocity) * smoothing;
  player.x += player.velocity * deltaSeconds;

  resolvePlatformCollisions(previousX);

  const minX = 38;
  const maxX = canvas.width - 38;
  if (player.x < minX) {
    player.x = minX;
    player.velocity = 0;
  } else if (player.x > maxX) {
    player.x = maxX;
    player.velocity = 0;
  }

  if (inputDirection !== 0) {
    player.direction = inputDirection;
  }

  player.moving = inputDirection !== 0 && Math.abs(player.velocity) > 8;
  if (player.moving) {
    player.walkPhase += deltaSeconds * 9;
  } else {
    player.walkPhase += deltaSeconds * 1.5;
  }
}

function resolvePlatformCollisions(previousX) {
  const playerHalfWidth = player.width / 2;
  const playerTop = player.y - player.height;
  const playerBottom = player.y + 1;
  const playerLeft = player.x - playerHalfWidth;
  const playerRight = player.x + playerHalfWidth;

  getPlatformRects().forEach((platform) => {
    const overlapsVertically = playerBottom > platform.top && playerTop < platform.bottom;
    const overlapsHorizontally = playerRight > platform.left && playerLeft < platform.right;

    if (!overlapsVertically || !overlapsHorizontally) {
      return;
    }

    const previousLeft = previousX - playerHalfWidth;
    const previousRight = previousX + playerHalfWidth;
    if (previousRight <= platform.left) {
      player.x = platform.left - playerHalfWidth;
    } else if (previousLeft >= platform.right) {
      player.x = platform.right + playerHalfWidth;
    } else {
      player.x = previousX;
    }
    player.velocity = 0;
  });
}

function gameLoop(time) {
  const deltaSeconds = Math.min((time - lastFrameTime) / 1000, 0.05);
  lastFrameTime = time;

  if (!gamePanel.hidden && gameState === "question" && levelState === "playing") {
    updatePlayer(deltaSeconds);
    if (currentLevel === 2) {
      stagePhase += deltaSeconds * 1.15;
    }
  }

  render();
  window.requestAnimationFrame(gameLoop);
}

playGameButton.addEventListener("click", startGame);
instructionsButton.addEventListener("click", () => {
  welcomeScreen.hidden = true;
  instructionsScreen.hidden = false;
});
instructionsBackButton.addEventListener("click", () => {
  instructionsScreen.hidden = true;
  welcomeScreen.hidden = false;
});
instructionsStartButton.addEventListener("click", startGame);

canvas.addEventListener("click", (event) => {
  const { x, y } = canvasCoordinates(event);

  if (gameState === "welcome") {
    if (x >= canvas.width / 2 - 135 && x <= canvas.width / 2 + 135 && y >= 300 && y <= 376) {
      gameState = "question";
      render();
    }
    return;
  }

  if (gameState === "result") {
    if (x >= canvas.width / 2 - 145 && x <= canvas.width / 2 + 145 && y >= 325 && y <= 390) {
      currentQuestion = 0;
      score = 0;
      feedback = "";
      gameState = "question";
      render();
    }
    return;
  }

  const column = x >= 60 && x <= 465 ? 0 : x >= 505 && x <= 910 ? 1 : -1;
  const row = y >= 410 && y <= 452 ? 0 : y >= 464 && y <= 506 ? 1 : -1;
  const answerIndex = row >= 0 && column >= 0 ? row * 2 + column : -1;
  if (answerIndex >= 0 && answerIndex < questions[currentQuestion].options.length) {
    chooseAnswer(answerIndex);
  }
});

window.addEventListener("keydown", (event) => {
  if (event.target instanceof Element && event.target.closest(".event-card, .timeline-slot, .button")) {
    return;
  }

  const movementKey = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (["ArrowLeft", "ArrowRight", "a", "d"].includes(movementKey)) {
    movementKeys.add(movementKey);
    event.preventDefault();
    return;
  }

  if (gameState !== "question" || !["1", "2", "3", "4"].includes(event.key)) {
    return;
  }

  chooseAnswer(Number(event.key) - 1);
});

window.addEventListener("keyup", (event) => {
  const movementKey = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  movementKeys.delete(movementKey);
});

window.addEventListener("blur", () => movementKeys.clear());

updateAudioControl();
window.requestAnimationFrame(gameLoop);
