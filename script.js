const canvas = document.getElementById("gameCanvas");
const context = canvas.getContext("2d");
const welcomeScreen = document.getElementById("welcomeScreen");
const gamePanel = document.getElementById("gamePanel");
const playGameButton = document.getElementById("playGameButton");
const instructionsButton = document.getElementById("instructionsButton");
const instructionsScreen = document.getElementById("instructionsScreen");
const instructionsBackButton = document.getElementById("instructionsBackButton");
const instructionsStartButton = document.getElementById("instructionsStartButton");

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

  context.strokeStyle = "#f3d184";
  context.lineWidth = 7;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(150, 283);
  context.bezierCurveTo(290, 238, 410, 305, 525, 270);
  context.bezierCurveTo(660, 228, 735, 280, 835, 252);
  context.stroke();

  context.strokeStyle = "#4d3728";
  context.lineWidth = 2;
  context.setLineDash([8, 11]);
  context.beginPath();
  context.moveTo(150, 283);
  context.bezierCurveTo(290, 238, 410, 305, 525, 270);
  context.bezierCurveTo(660, 228, 735, 280, 835, 252);
  context.stroke();
  context.setLineDash([]);

  [205, 390, 575, 760].forEach((x, index) => {
    context.fillStyle = "#60452f";
    context.fillRect(x - 48, 286, 96, 18);
    context.fillStyle = index % 2 === 0 ? "#d5b06f" : "#b98c50";
    context.fillRect(x - 42, 276, 84, 12);
    context.beginPath();
    context.arc(x, 275, 8, 0, Math.PI * 2);
    context.fill();
  });

  drawExplorer(105, 275);
  drawTorch(318, 244);
  drawVase(690, 254);
  drawScroll(745, 268);

  context.fillStyle = "#3d2d24";
  context.fillRect(0, 305, canvas.width, 235);
  context.fillStyle = "#6b4a33";
  context.fillRect(0, 305, canvas.width, 16);
}

function drawExplorer(x, y) {
  context.save();
  context.translate(x, y);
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
  context.fillRect(-15, -17, 12, 20);
  context.fillRect(3, -17, 12, 20);
  context.fillStyle = "#d6a66c";
  context.fillRect(-28, -35, 9, 32);
  context.fillRect(19, -35, 9, 32);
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
  } else {
    feedback = `The answer was ${question.options[question.answer]}.`;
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
  gameState = "question";
  welcomeScreen.hidden = true;
  instructionsScreen.hidden = true;
  gamePanel.hidden = false;
  render();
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
  if (gameState !== "question" || !["1", "2", "3", "4"].includes(event.key)) {
    return;
  }

  chooseAnswer(Number(event.key) - 1);
});

render();
