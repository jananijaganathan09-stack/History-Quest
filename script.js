const canvas = document.getElementById("gameCanvas");
const context = canvas.getContext("2d");
const welcomeScreen = document.getElementById("welcomeScreen");
const gamePanel = document.getElementById("gamePanel");
const playGameButton = document.getElementById("playGameButton");
const instructionsButton = document.getElementById("instructionsButton");
const instructionsDialog = document.getElementById("instructionsDialog");
const closeInstructionsButton = document.getElementById("closeInstructionsButton");
const dialogPlayButton = document.getElementById("dialogPlayButton");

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

function drawBackground() {
  const gradient = context.createLinearGradient(0, 0, canvas.width, canvas.height);
  gradient.addColorStop(0, "#451a03");
  gradient.addColorStop(0.5, "#78350f");
  gradient.addColorStop(1, "#1e293b");
  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.fillStyle = "rgba(254, 243, 199, 0.08)";
  for (let i = 0; i < 18; i += 1) {
    context.beginPath();
    context.arc((i * 173) % canvas.width, (i * 97) % canvas.height, 2 + (i % 3), 0, Math.PI * 2);
    context.fill();
  }
}

function drawText(text, x, y, size, color, align = "left") {
  context.fillStyle = color;
  context.font = `700 ${size}px Georgia`;
  context.textAlign = align;
  context.fillText(text, x, y);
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
  const question = questions[currentQuestion];

  drawText(`ERA ${currentQuestion + 1} / ${questions.length}`, 55, 68, 19, "#fbbf24");
  drawText(question.era, 55, 108, 34, "#fde68a");
  drawText(question.question, 55, 172, 27, "#fef3c7");

  question.options.forEach((option, index) => {
    const y = 215 + index * 68;
    roundedRect(55, y, canvas.width - 110, 54, 10, "#fef3c7");
    drawText(`${index + 1}. ${option}`, 82, y + 36, 22, "#451a03");
  });

  drawText(`Knowledge: ${score}`, canvas.width - 55, 520, 20, "#cbd5e1", "right");
}

function drawResult() {
  drawBackground();
  drawText("QUEST COMPLETE", canvas.width / 2, 145, 54, "#fde68a", "center");
  drawText(`You collected ${score} of ${questions.length} knowledge points`, canvas.width / 2, 225, 28, "#fef3c7", "center");
  roundedRect(canvas.width / 2 - 145, 305, 290, 72, 12, "#f59e0b");
  drawText("PLAY AGAIN", canvas.width / 2, 353, 24, "#451a03", "center");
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
  gamePanel.hidden = false;
  render();
}

playGameButton.addEventListener("click", startGame);
instructionsButton.addEventListener("click", () => instructionsDialog.showModal());
closeInstructionsButton.addEventListener("click", () => instructionsDialog.close());
dialogPlayButton.addEventListener("click", () => {
  instructionsDialog.close();
  startGame();
});

instructionsDialog.addEventListener("click", (event) => {
  if (event.target === instructionsDialog) {
    instructionsDialog.close();
  }
});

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
    if (x >= canvas.width / 2 - 145 && x <= canvas.width / 2 + 145 && y >= 305 && y <= 377) {
      currentQuestion = 0;
      score = 0;
      feedback = "";
      gameState = "question";
      render();
    }
    return;
  }

  const answerIndex = Math.floor((y - 215) / 68);
  if (answerIndex >= 0 && answerIndex < questions[currentQuestion].options.length && y >= 215 && y <= 475) {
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
