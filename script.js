// ==========================================
// Web Audio API Sound Effects (Generative)
// ==========================================
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function createNoiseBuffer() {
  const bufferSize = audioCtx.sampleRate * 2; // 2 seconds
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const output = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    output[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function playCheer() {
  if(audioCtx.state === 'suspended') audioCtx.resume();
  const noiseSource = audioCtx.createBufferSource();
  noiseSource.buffer = createNoiseBuffer();
  
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1000;
  
  const gainNode = audioCtx.createGain();
  gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
  gainNode.gain.linearRampToValueAtTime(1, audioCtx.currentTime + 0.2);
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 1.5);
  
  noiseSource.connect(filter);
  filter.connect(gainNode);
  gainNode.connect(audioCtx.destination);
  
  noiseSource.start();
  noiseSource.stop(audioCtx.currentTime + 1.5);
}

function playBooing() {
  if(audioCtx.state === 'suspended') audioCtx.resume();
  const noiseSource = audioCtx.createBufferSource();
  noiseSource.buffer = createNoiseBuffer();
  
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 300; // Lower frequency for a rumble/booing sound
  
  const gainNode = audioCtx.createGain();
  gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
  gainNode.gain.linearRampToValueAtTime(1, audioCtx.currentTime + 0.5);
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 2);
  
  noiseSource.connect(filter);
  filter.connect(gainNode);
  gainNode.connect(audioCtx.destination);
  
  noiseSource.start();
  noiseSource.stop(audioCtx.currentTime + 2);
}

// ==========================================
// Game Logic
// ==========================================
const AREAS = ['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'];
const MAX_ROUNDS = 5;

let currentRound = 1;
let isPlayerTurn = true; // true = Player is kicking, false = CPU is kicking
let playerScore = 0;
let cpuScore = 0;
let playerHistory = [];
let cpuHistory = [];
let isAnimating = false;

const ballEl = document.getElementById('ball');
const keeperEl = document.getElementById('goalkeeper');
const pScoreEl = document.getElementById('player-score');
const cScoreEl = document.getElementById('cpu-score');
const turnInd = document.getElementById('turn-indicator');
const roundInd = document.getElementById('round-indicator');
const targetAreas = document.querySelectorAll('.target-area');

const startOverlay = document.getElementById('start-overlay');
const startBtn = document.getElementById('start-btn');
const msgOverlay = document.getElementById('message-overlay');
const msgText = document.getElementById('result-message');
const nextBtn = document.getElementById('next-btn');

startBtn.addEventListener('click', () => {
  if(audioCtx.state === 'suspended') audioCtx.resume();
  startOverlay.classList.add('hidden');
  resetPositions();
});

nextBtn.addEventListener('click', () => {
  msgOverlay.classList.add('hidden');
  resetPositions();
  
  if (isPlayerTurn) {
    // Player just kicked, now it's CPU's turn to kick
    isPlayerTurn = false;
  } else {
    // CPU just kicked, round is over
    isPlayerTurn = true;
    currentRound++;
  }
  
  if (currentRound > MAX_ROUNDS) {
    endGame();
    return;
  }
  
  updateUI();
  isAnimating = false;
});

targetAreas.forEach(area => {
  area.addEventListener('click', () => {
    if (isAnimating) return;
    const selectedArea = area.getAttribute('data-area');
    playTurn(selectedArea);
  });
});

function getRandomArea() {
  return AREAS[Math.floor(Math.random() * AREAS.length)];
}

function playTurn(playerSelectedArea) {
  isAnimating = true;
  const cpuSelectedArea = getRandomArea();
  
  let kickArea, diveArea;
  
  if (isPlayerTurn) {
    kickArea = playerSelectedArea;
    diveArea = cpuSelectedArea;
  } else {
    kickArea = cpuSelectedArea; // CPU random kick
    diveArea = playerSelectedArea; // Player selected dive area
  }
  
  // Trigger Animations
  ballEl.className = `kick-${kickArea}`;
  keeperEl.className = `dive-${diveArea}`;
  
  // Wait for animation to finish
  setTimeout(() => {
    evaluateResult(kickArea, diveArea);
  }, 600); // Wait 0.6s
}

function evaluateResult(kickArea, diveArea) {
  const isGoal = (kickArea !== diveArea);
  
  if (isPlayerTurn) {
    if (isGoal) {
      playerScore++;
      playerHistory.push('goal');
      playCheer();
      showResult("GOAL!", "var(--primary-color)");
    } else {
      playerHistory.push('miss');
      playBooing();
      showResult("SAVED!", "var(--danger-color)");
    }
  } else {
    if (isGoal) {
      cpuScore++;
      cpuHistory.push('goal');
      playBooing(); // Player failed to save
      showResult("CPU GOAL!", "var(--danger-color)");
    } else {
      cpuHistory.push('miss');
      playCheer(); // Player successfully saved
      showResult("NICE SAVE!", "var(--primary-color)");
    }
  }
  
  updateHistoryDots();
}

function showResult(text, color) {
  msgText.textContent = text;
  msgText.style.color = color;
  msgText.style.textShadow = `0 0 20px ${color}`;
  
  // Only show button if game isn't completely over yet, else button handles it
  msgOverlay.classList.remove('hidden');
}

function updateUI() {
  pScoreEl.textContent = playerScore;
  cScoreEl.textContent = cpuScore;
  roundInd.textContent = `ROUND ${Math.min(currentRound, MAX_ROUNDS)} / ${MAX_ROUNDS}`;
  
  if (isPlayerTurn) {
    turnInd.textContent = "YOUR TURN (KICK)";
    turnInd.style.color = "var(--primary-color)";
  } else {
    turnInd.textContent = "DEFEND! (DIVE)";
    turnInd.style.color = "#ffaa00";
  }
}

function updateHistoryDots() {
  pScoreEl.textContent = playerScore;
  cScoreEl.textContent = cpuScore;

  const pDots = document.querySelectorAll('#player-history .dot');
  playerHistory.forEach((res, idx) => {
    if (idx < pDots.length) {
      pDots[idx].className = `dot ${res}`;
    }
  });
  
  const cDots = document.querySelectorAll('#cpu-history .dot');
  cpuHistory.forEach((res, idx) => {
    if (idx < cDots.length) {
      cDots[idx].className = `dot ${res}`;
    }
  });
}

function resetPositions() {
  ballEl.className = '';
  keeperEl.className = '';
}

function endGame() {
  let finalMsg = "DRAW!";
  let color = "#fff";
  if (playerScore > cpuScore) {
    finalMsg = "YOU WIN!";
    color = "var(--primary-color)";
    playCheer();
  } else if (playerScore < cpuScore) {
    finalMsg = "YOU LOSE!";
    color = "var(--danger-color)";
    playBooing();
  }
  
  showResult(finalMsg, color);
  nextBtn.textContent = "PLAY AGAIN";
  nextBtn.onclick = () => {
    location.reload();
  };
}

// Initial Setup
updateUI();
