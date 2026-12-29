// Splash Screen intro (5s auto-run, no skip button -> fade out to Home)
(function initSplash() {
  const splash = document.getElementById("splashScreen");
  const fill = document.getElementById("splashFill");
  const status = document.getElementById("splashStatus");
  if (!splash) return;

  const durationMs = 5000;
  const startTime = Date.now();
  let done = false;

  function finishSplash() {
    if (done) return;
    done = true;
    clearInterval(iv);
    if (fill) fill.style.width = "100%";
    if (status) status.textContent = "Ready!";
    setTimeout(() => {
      splash.classList.add("fade-out");
      setTimeout(() => { splash.style.display = "none"; }, 650);
    }, 180);
  }

  const iv = setInterval(() => {
    const elapsed = Date.now() - startTime;
    const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));
    if (fill) fill.style.width = `${pct}%`;
    if (status) status.textContent = pct >= 100 ? "Ready!" : `Loading ${pct}%`;
    if (elapsed >= durationMs) {
      finishSplash();
    }
  }, 100);

  setTimeout(finishSplash, durationMs + 400);
})();

// Floating golden & cyan royal sparkle particles
(function initParticles() {
  const canvas = document.getElementById("particlesCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const particles = Array.from({ length: 36 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 1.2 + Math.random() * 2.5,
    vy: 0.0004 + Math.random() * 0.0009,
    alpha: 0.25 + Math.random() * 0.65,
    color: Math.random() > 0.28 ? "#fde047" : "#ffffff"
  }));
  function resize() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
  resize();
  window.addEventListener("resize", resize);
  function loop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of particles) {
      p.y -= p.vy;
      if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x * canvas.width, p.y * canvas.height, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(loop);
  }
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) loop();
})();

const homeScreen = document.getElementById("homeScreen");
const gameScreen = document.getElementById("gameScreen");
const themeModal = document.getElementById("themeModal");
const winnerModal = document.getElementById("winnerModal");
const toast = document.getElementById("toast");
const boardEl = document.getElementById("ludoBoard");
const broadcastPopup = document.getElementById("broadcastPopup");
const specialMenu = document.getElementById("specialReactionMenu");
const specialTargetLabel = document.getElementById("specialTargetLabel");

const players = [
  { id: "red", name: "Rohit_99", color: "var(--red)", startIdx: 0, isBot: false },
  { id: "green", name: "Aman", color: "var(--green)", startIdx: 13, isBot: false },
  { id: "yellow", name: "Priya", color: "var(--yellow)", startIdx: 26, isBot: false },
  { id: "blue", name: "Bot_AI", color: "var(--blue)", startIdx: 39, isBot: true }
];

const MAIN_TRACK = [
  [6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],
  [1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],[8,14],
  [8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[14,6],
  [13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0],[6,0]
];

const HOME_STRETCH = {
  red:    [[7,1],[7,2],[7,3],[7,4],[7,5],[7,6.2]],
  green:  [[1,7],[2,7],[3,7],[4,7],[5,7],[6.2,7]],
  yellow: [[7,13],[7,12],[7,11],[7,10],[7,9],[7,7.8]],
  blue:   [[13,7],[12,7],[11,7],[10,7],[9,7],[7.8,7]]
};

const FINISH_TRIANGLE = {
  red:    [7, 6.2],
  green:  [6.2, 7],
  yellow: [7, 7.8],
  blue:   [7.8, 7]
};

const YARD_SLOTS = {
  red:    [[1.49,1.49],[1.49,3.51],[3.51,1.49],[3.51,3.51]],
  green:  [[1.49,10.49],[1.49,12.51],[3.51,10.49],[3.51,12.51]],
  yellow: [[10.49,10.49],[10.49,12.51],[12.51,10.49],[12.51,12.51]],
  blue:   [[10.49,1.49],[10.49,3.51],[12.51,1.49],[12.51,3.51]]
};

const SAFE_TRACK_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
const pipMap = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

let currentMode = "pass";
let currentTurn = 3;
let currentRoll = null;
let phase = "roll";
let timeLeft = 15;
let timerId = null;
let mainPlayerName = localStorage.getItem("lc_player_name") || "Rohit_99";
let notifOn = true;
let soundOn = true;
let musicOn = true;
let playerCount = 4;
let pendingMode = "bot";
let activePlayerIndices = [0, 1, 2, 3];
let musicTimer = null;
let musicStep = 0;

const ROYAL_MELODY = [
  523.25, 659.25, 783.99, 659.25, 880.00, 783.99, 659.25, 587.33,
  523.25, 587.33, 659.25, 783.99, 1046.50, 783.99, 659.25, 523.25
];

function startBgMusic() {
  if (!musicOn) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === "suspended") audioCtx.resume();
    if (musicTimer) return;
    musicTimer = setInterval(() => {
      if (!musicOn || !audioCtx || audioCtx.state !== "running") return;
      const now = audioCtx.currentTime;
      const freq = ROYAL_MELODY[musicStep % ROYAL_MELODY.length];
      musicStep++;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.032, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.38);
    }, 420);
  } catch (_) {}
}

function stopBgMusic() {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}

const RANDOM_NAMES = ["Aarav_77", "Vikram_Pro", "Neha_Star", "Kabir_99", "Ananya_X", "Rohan_King", "Meera_01", "Dev_Legend", "Tara_Champ", "Siddharth_21"];
function pickRandomNames(count) {
  const pool = [...RANDOM_NAMES];
  const out = [];
  for (let i = 0; i < count; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}
let vibOn = true;
function triggerVibe(ms = 35) {
  if (!vibOn) return;
  try { if (navigator.vibrate) navigator.vibrate(ms); } catch (_) {}
}
let selectedTargetPlayer = null;
let tokenLayerEl = null;

let tokens = {};

let audioCtx = null;
function playSfx(type) {
  if (!soundOn) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    if (type === "dice") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.12);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.start(now); osc.stop(now + 0.15);
    } else if (type === "step") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(520, now);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.start(now); osc.stop(now + 0.09);
    } else if (type === "six") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(587, now);
      osc.frequency.setValueAtTime(880, now + 0.09);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now); osc.stop(now + 0.26);
    } else if (type === "capture") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.24);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.start(now); osc.stop(now + 0.27);
    } else if (type === "win") {
      [523, 659, 784, 1046].forEach((freq, i) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.connect(g); g.connect(audioCtx.destination);
        o.type = "triangle";
        o.frequency.setValueAtTime(freq, now + i * 0.11);
        g.gain.setValueAtTime(0.1, now + i * 0.11);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.22);
        o.start(now + i * 0.11); o.stop(now + i * 0.11 + 0.24);
      });
    }
  } catch (_) {}
}

function showToast(msg) {
  if (!msg || /rolled|no move|captured|turn passed/i.test(msg)) return;
  toast.textContent = msg;
  toast.classList.remove("hidden");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.add("hidden"), 1800);
}

function initMatchState() {
  tokens = {
    red: [-1, -1, -1, -1],
    green: [-1, -1, -1, -1],
    yellow: [-1, -1, -1, -1],
    blue: [-1, -1, -1, -1]
  };
  currentTurn = 3;
  currentRoll = null;
  phase = "roll";
  winnerModal.classList.add("hidden");
}

function getGlobalTrackIndex(playerIdx, progress) {
  if (progress < 0 || progress > 50) return null;
  return (players[playerIdx].startIdx + progress) % 52;
}

function getTokenCoords(playerIdx, tokenIdx, progress) {
  const color = players[playerIdx].id;
  if (progress === -1) return YARD_SLOTS[color][tokenIdx];
  if (progress >= 0 && progress <= 50) return MAIN_TRACK[getGlobalTrackIndex(playerIdx, progress)];
  if (progress >= 51 && progress <= 55) return HOME_STRETCH[color][progress - 51];
  return FINISH_TRIANGLE[color];
}

function canTokenMove(playerIdx, progress, roll) {
  if (!roll) return false;
  if (progress === -1) return roll === 6;
  if (progress >= 56) return false;
  return progress + roll <= 56;
}

function getMovableTokens(playerIdx, roll) {
  const color = players[playerIdx].id;
  return tokens[color]
    .map((prog, idx) => ({ idx, prog }))
    .filter(t => canTokenMove(playerIdx, t.prog, roll));
}

function renderDicePips(playerIdx, val) {
  const face = document.getElementById(`diceFace-${playerIdx}`);
  if (!face) return;
  const active = pipMap[val] || pipMap[6];
  face.innerHTML = "";
  for (let i = 0; i < 9; i++) {
    const dot = document.createElement("span");
    if (active.includes(i)) dot.className = "pip";
    face.appendChild(dot);
  }
}

function buildBoard() {
  boardEl.innerHTML = "";
  for (let r = 0; r < 15; r++) {
    for (let c = 0; c < 15; c++) {
      const inYard = (r < 6 && c < 6) || (r < 6 && c > 8) || (r > 8 && c < 6) || (r > 8 && c > 8);
      const inCenter = r >= 6 && r <= 8 && c >= 6 && c <= 8;
      if (inYard || inCenter) continue;
      const cell = document.createElement("div");
      cell.className = "cell";
      cell.style.gridRow = r + 1;
      cell.style.gridColumn = c + 1;
      if (r === 7 && c > 0 && c < 6) cell.classList.add("path-red");
      else if (c === 7 && r > 0 && r < 6) cell.classList.add("path-green");
      else if (r === 7 && c > 8 && c < 14) cell.classList.add("path-yellow");
      else if (c === 7 && r > 8 && r < 14) cell.classList.add("path-blue");
      if ((r === 6 && c === 1) || (r === 1 && c === 8) || (r === 8 && c === 13) || (r === 13 && c === 6) || (r === 2 && c === 6) || (r === 6 && c === 12) || (r === 8 && c === 2) || (r === 12 && c === 8)) cell.classList.add("safe-star");
      if (r === 6 && c === 1) cell.classList.add("start-arrow", "start-red", "arrow-right");
      else if (r === 1 && c === 8) cell.classList.add("start-arrow", "start-green", "arrow-down");
      else if (r === 8 && c === 13) cell.classList.add("start-arrow", "start-yellow", "arrow-left");
      else if (r === 13 && c === 6) cell.classList.add("start-arrow", "start-blue", "arrow-up");
      boardEl.appendChild(cell);
    }
  }
  ["red", "green", "blue", "yellow"].forEach(color => {
    const yard = document.createElement("div");
    yard.className = `yard ${color}`;
    const inner = document.createElement("div");
    inner.className = "yard-inner";
    for (let i = 0; i < 4; i++) {
      const socket = document.createElement("div");
      socket.className = "socket";
      inner.appendChild(socket);
    }
    yard.appendChild(inner);
    boardEl.appendChild(yard);
  });
  const center = document.createElement("div");
  center.className = "center-home";
  center.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none">
    <polygon points="0,0 50,50 0,100" fill="var(--red)"></polygon>
    <polygon points="0,0 100,0 50,50" fill="var(--green)"></polygon>
    <polygon points="100,0 100,100 50,50" fill="var(--yellow)"></polygon>
    <polygon points="0,100 100,100 50,50" fill="var(--blue)"></polygon>
  </svg>`;
  boardEl.appendChild(center);

  tokenLayerEl = document.createElement("div");
  tokenLayerEl.className = "board-token-layer";
  boardEl.appendChild(tokenLayerEl);
}

function renderTokens() {
  if (!tokenLayerEl) return;
  const movableSet = new Set();
  if (phase === "move" && currentRoll) {
    getMovableTokens(currentTurn, currentRoll).forEach(t => movableSet.add(`${players[currentTurn].id}-${t.idx}`));
  }

  const cellGroups = {};
  players.forEach((p, pIdx) => {
    tokens[p.id].forEach((prog, tIdx) => {
      if (prog >= 0 && prog < 56) {
        const [r, c] = getTokenCoords(pIdx, tIdx, prog);
        const key = `${r},${c}`;
        cellGroups[key] = (cellGroups[key] || 0) + 1;
      }
    });
  });

  tokenLayerEl.innerHTML = "";
  const boardRect = boardEl.getBoundingClientRect();
  const cellSeen = {};
  players.forEach((p, pIdx) => {
    if (!activePlayerIndices.includes(pIdx)) return;
    const yardSockets = boardEl.querySelectorAll(`.yard.${p.id} .socket`);
    tokens[p.id].forEach((prog, tIdx) => {
      const [r, c] = getTokenCoords(pIdx, tIdx, prog);
      const key = `${r},${c}`;
      const stackCount = prog >= 0 && prog < 57 ? (cellGroups[key] || 1) : 1;
      const stackOrder = cellSeen[key] || 0;
      cellSeen[key] = stackOrder + 1;

      const wrap = document.createElement("div");
      wrap.className = "board-token";
      if (prog === -1) wrap.classList.add("in-yard");
      if (stackCount > 1) wrap.classList.add("stacked-2");
      if (movableSet.has(`${p.id}-${tIdx}`)) wrap.classList.add("movable");

      if (prog === -1 && yardSockets[tIdx] && boardRect.width > 0 && boardRect.height > 0) {
        const sRect = yardSockets[tIdx].getBoundingClientRect();
        wrap.style.left = `${((sRect.left - boardRect.left) / boardRect.width) * 100}%`;
        wrap.style.top = `${((sRect.top - boardRect.top) / boardRect.height) * 100}%`;
        wrap.style.width = `${(sRect.width / boardRect.width) * 100}%`;
        wrap.style.height = `${(sRect.height / boardRect.height) * 100}%`;
      } else {
        wrap.style.left = `${(c / 15) * 100}%`;
        wrap.style.top = `${(r / 15) * 100}%`;
      }
      const isMovable = movableSet.has(`${p.id}-${tIdx}`);
      wrap.style.zIndex = String(isMovable ? 100 + stackOrder : 10 + stackOrder);
      wrap.style.pointerEvents = (phase === "move" && !isMovable) ? "none" : "auto";

      const tok = document.createElement("div");
      tok.className = `token ${p.id}` + (stackCount > 1 && stackOrder % 2 === 1 ? " stack-b" : "");
      wrap.appendChild(tok);

      if (prog >= 0 && prog < 56 && cellGroups[`${r},${c}`] > 1) {
        const badge = document.createElement("span");
        badge.className = "token-stack-badge";
        badge.textContent = String(cellGroups[`${r},${c}`]);
        wrap.appendChild(badge);
      }

      wrap.addEventListener("click", () => {
        if (phase !== "move" || pIdx !== currentTurn) return;
        if (!movableSet.has(`${p.id}-${tIdx}`)) {
          showToast(prog === -1 ? "Need 6 to exit yard" : "Cannot move this token");
          return;
        }
        executeTokenMove(pIdx, tIdx, currentRoll);
      });
      tokenLayerEl.appendChild(wrap);
    });
  });
}

function syncActiveDiceAndCards() {
  document.querySelectorAll(".player-slot").forEach(slot => {
    const idx = Number(slot.dataset.player);
    slot.classList.toggle("active-turn", idx === currentTurn);
  });
  document.querySelectorAll(".player-dice").forEach(btn => {
    const idx = Number(btn.dataset.playerDice);
    const isActive = idx === currentTurn && phase === "roll" && !players[idx].isBot;
    btn.classList.toggle("active-dice", idx === currentTurn);
    btn.disabled = !isActive;
  });
  renderTokens();
}

function updateTurnUI() {
  timeLeft = 15;
  for (let i = 0; i < 4; i++) {
    const el = document.getElementById(`timer-${i}`);
    if (el) el.textContent = i === currentTurn ? `${timeLeft}s` : "";
  }
  syncActiveDiceAndCards();
  maybeRunBotTurn();
}

function advanceTurn(extraTurn = false) {
  currentRoll = null;
  phase = "roll";
  if (!extraTurn) {
    const pos = activePlayerIndices.indexOf(currentTurn);
    currentTurn = activePlayerIndices[(pos + 1) % activePlayerIndices.length];
  }
  updateTurnUI();
}

function checkWinner(playerIdx) {
  const color = players[playerIdx].id;
  if (tokens[color].every(p => p >= 56)) {
    phase = "over";
    clearInterval(timerId);
    playSfx("win"); triggerVibe([80, 50, 80, 50, 120]);
    document.getElementById("winnerTitle").textContent = `${players[playerIdx].name} Wins!`;
    winnerModal.classList.remove("hidden");
    return true;
  }
  return false;
}

function executeTokenMove(playerIdx, tokenIdx, steps) {
  const color = players[playerIdx].id;
  phase = "anim";
  syncActiveDiceAndCards();

  let curProg = tokens[color][tokenIdx];
  const targetProg = curProg === -1 ? 0 : curProg + steps;
  let stepCount = 0;
  const totalSteps = curProg === -1 ? 1 : steps;

  const stepIv = setInterval(() => {
    stepCount++;
    curProg = curProg === -1 ? 0 : curProg + 1;
    tokens[color][tokenIdx] = curProg;
    playSfx("step"); triggerVibe(18);
    renderTokens();

    if (stepCount >= totalSteps) {
      clearInterval(stepIv);
      let captured = false;

      let capturedList = [];
      if (targetProg >= 0 && targetProg <= 50) {
        const myGlobal = getGlobalTrackIndex(playerIdx, targetProg);
        if (!SAFE_TRACK_INDICES.has(myGlobal)) {
          players.forEach((op, opIdx) => {
            if (opIdx === playerIdx) return;
            tokens[op.id].forEach((opProg, opTIdx) => {
              if (opProg >= 0 && opProg <= 50) {
                const opGlobal = getGlobalTrackIndex(opIdx, opProg);
                if (opGlobal === myGlobal) {
                  capturedList.push({ color: op.id, tIdx: opTIdx });
                  captured = true;
                }
              }
            });
          });
        }
      }

      if (captured) {
        playSfx("capture"); triggerVibe([60, 40, 80]);
        // Smoothly return captured token(s) step-by-step back to yard (no instant jump)
        let pending = capturedList.length;
        capturedList.forEach(item => {
          const backIv = setInterval(() => {
            const cur = tokens[item.color][item.tIdx];
            if (cur <= 0) {
              clearInterval(backIv);
              tokens[item.color][item.tIdx] = -1;
              renderTokens();
              pending--;
              if (pending === 0) {
                if (checkWinner(playerIdx)) return;
                advanceTurn(true);
              }
            } else {
              tokens[item.color][item.tIdx] = cur - 1;
              renderTokens();
            }
          }, 55);
        });
        return;
      }

      renderTokens();
      if (checkWinner(playerIdx)) return;
      const earnedExtra = steps === 6 || targetProg >= 56;
      advanceTurn(earnedExtra);
    }
  }, 145);
}

function rollDiceForTurn(playerIdx) {
  if (phase !== "roll" || playerIdx !== currentTurn) return;
  const btn = document.querySelector(`.player-dice[data-player-dice="${playerIdx}"]`);
  phase = "anim";
  syncActiveDiceAndCards();
  if (btn) btn.classList.add("rolling");
  playSfx("dice");

  let roll = Math.floor(Math.random() * 6) + 1;
  // Boost 6 chance for Blue (main player Rohit_99) when tokens are stuck in yard so they exit quickly
  if (playerIdx === 3 && !players[playerIdx].isBot) {
    const allInYard = tokens[players[playerIdx].id].every(p => p === -1);
    const anyInYard = tokens[players[playerIdx].id].some(p => p === -1);
    if (allInYard && Math.random() < 0.65) {
      roll = 6;
    } else if (anyInYard && Math.random() < 0.30) {
      roll = 6;
    }
  }
  setTimeout(() => {
    if (btn) btn.classList.remove("rolling");
    renderDicePips(playerIdx, roll);
    currentRoll = roll;
    if (roll === 6) playSfx("six");

    const movable = getMovableTokens(playerIdx, roll);
    if (movable.length === 0) {
      
      setTimeout(() => advanceTurn(false), 550);
      return;
    }

    if (movable.length === 1 || players[playerIdx].isBot) {
      const chosen = players[playerIdx].isBot
        ? chooseBestBotMove(playerIdx, movable, roll)
        : movable[0];
      
      phase = "move";
      setTimeout(() => executeTokenMove(playerIdx, chosen.idx, roll), 240);
      return;
    }

    phase = "move";
    
    renderTokens();
  }, 450);
}


function chooseBestBotMove(playerIdx, movable, roll) {
  let best = movable[0];
  let bestScore = -9999;

  for (const m of movable) {
    const targetProg = m.prog === -1 ? 0 : m.prog + roll;
    let score = 0;

    // 1. Finishing triangle (highest priority)
    if (targetProg >= 56) score += 1000;

    // 2. Capture opponent token on non-safe cell
    if (targetProg >= 0 && targetProg <= 50) {
      const myGlobal = getGlobalTrackIndex(playerIdx, targetProg);
      if (!SAFE_TRACK_INDICES.has(myGlobal)) {
        for (let opIdx = 0; opIdx < 4; opIdx++) {
          if (opIdx === playerIdx) continue;
          const opColor = players[opIdx].id;
          for (const opProg of tokens[opColor]) {
            if (opProg >= 0 && opProg <= 50 && getGlobalTrackIndex(opIdx, opProg) === myGlobal) {
              score += 500;
            }
          }
        }
      } else {
        // 3. Safe star cell bonus
        score += 120;
      }
    }

    // 4. Exit yard on a 6
    if (m.prog === -1 && roll === 6) score += 220;

    // 5. Enter home stretch safety
    if (targetProg >= 51 && targetProg <= 55) score += 90;

    // 6. Prefer advancing further tokens slightly
    score += targetProg * 1.5;

    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

function maybeRunBotTurn() {
  if ((currentMode !== "bot" && currentMode !== "online") || phase !== "roll") return;
  const p = players[currentTurn];
  if (!p.isBot) return;
  setTimeout(() => {
    if (gameScreen.classList.contains("active") && (currentMode === "bot" || currentMode === "online") && phase === "roll" && players[currentTurn].isBot) {
      rollDiceForTurn(currentTurn);
    }
  }, 450);
}

function startTimer() {
  clearInterval(timerId);
  timerId = setInterval(() => {
    if (phase === "over") return;
    timeLeft--;
    if (timeLeft <= 0) {
      
      advanceTurn(false);
    } else {
      const el = document.getElementById(`timer-${currentTurn}`);
      if (el) el.textContent = `${timeLeft}s`;
    }
  }, 1000);
}

function syncPlayerCardsUI() {
  const pill = document.getElementById("roomPill");
  if (pill) {
    pill.textContent = currentMode === "bot" ? `VS COMPUTER (${playerCount}P)` : (currentMode === "online" ? `ONLINE (${playerCount}P)` : `ROOM (${playerCount}P)`);
  }
  players.forEach((p, idx) => {
    const slot = document.querySelector(`.player-slot[data-player="${idx}"]`);
    if (!slot) return;
    const nameEl = slot.querySelector(".player-name");
    const faceEl = slot.querySelector(".avatar-face");
    if (nameEl) nameEl.textContent = p.name;
    if (faceEl && p.avatar) faceEl.textContent = p.avatar;
  });
}

function applyModePlayers() {
  activePlayerIndices = playerCount === 2 ? [1, 3] : [0, 1, 2, 3];
  const rNames = pickRandomNames(3);
  if (currentMode === "bot") {
    players[0].name = "Computer 1"; players[0].avatar = "🤖"; players[0].isBot = true;
    players[1].name = playerCount === 2 ? "Computer 1" : "Computer 2"; players[1].avatar = "🤖"; players[1].isBot = true;
    players[2].name = "Computer 3"; players[2].avatar = "🤖"; players[2].isBot = true;
    players[3].name = mainPlayerName;   players[3].avatar = "👑"; players[3].isBot = false;
  } else if (currentMode === "online") {
    players[0].name = rNames[0]; players[0].avatar = "🔥"; players[0].isBot = true;
    players[1].name = rNames[1]; players[1].avatar = "🦁"; players[1].isBot = true;
    players[2].name = rNames[2]; players[2].avatar = "💎"; players[2].isBot = true;
    players[3].name = mainPlayerName; players[3].avatar = "👑"; players[3].isBot = false;
  } else {
    players[0].name = "Aman";     players[0].avatar = "🦁"; players[0].isBot = false;
    players[1].name = "Priya";    players[1].avatar = "💎"; players[1].isBot = false;
    players[2].name = "Bot_AI";   players[2].avatar = "🦅"; players[2].isBot = false;
    players[3].name = mainPlayerName; players[3].avatar = "👑"; players[3].isBot = false;
  }
  syncPlayerCardsUI();
  // Show/hide player slots for 2P vs 4P
  for (let i = 0; i < 4; i++) {
    const slot = document.querySelector(`.player-slot[data-player="${i}"]`);
    if (slot) slot.style.visibility = activePlayerIndices.includes(i) ? "visible" : "hidden";
  }
}

function openGame(modeLabel) {
  const ml = (modeLabel || "pass").toLowerCase();
  currentMode = ml.includes("bot") ? "bot" : (ml.includes("online") || ml.includes("quick") || ml.includes("tournament") ? "online" : "pass");
  startBgMusic();
  homeScreen.classList.remove("active");
  gameScreen.classList.add("active");
  initMatchState();
  applyModePlayers();
  buildBoard();
  for (let i = 0; i < 4; i++) renderDicePips(i, 6);
  updateTurnUI();
  startTimer();
  const emoteBarEl = document.querySelector(".emote-bar");
  if (emoteBarEl) emoteBarEl.style.display = currentMode === "bot" ? "none" : "flex";
  if (specialMenu) specialMenu.classList.add("hidden");
  showToast(currentMode === "bot" ? "VS Computer (1v3) Started!" : `Started ${modeLabel}`);
}

document.querySelectorAll(".player-dice").forEach(btn => {
  btn.addEventListener("click", () => {
    const idx = Number(btn.dataset.playerDice);
    rollDiceForTurn(idx);
  });
});

const playerCountModal = document.getElementById("playerCountModal");
const pcModalTitle = document.getElementById("pcModalTitle");
const closePlayerCountModal = document.getElementById("closePlayerCountModal");
const pc2Btn = document.getElementById("pc2Btn");
const pc4Btn = document.getElementById("pc4Btn");

if (closePlayerCountModal) closePlayerCountModal.addEventListener("click", () => playerCountModal.classList.add("hidden"));
if (pc2Btn) pc2Btn.addEventListener("click", () => {
  triggerVibe(28);
  playerCount = 2;
  playerCountModal.classList.add("hidden");
  openGame(`${pendingMode.toUpperCase()} mode`);
});
if (pc4Btn) pc4Btn.addEventListener("click", () => {
  triggerVibe(28);
  playerCount = 4;
  playerCountModal.classList.add("hidden");
  openGame(`${pendingMode.toUpperCase()} mode`);
});

document.querySelectorAll(".mode-card").forEach(btn => {
  btn.addEventListener("click", () => {
    triggerVibe(28);
    const mode = btn.dataset.mode;
    if (mode === "bot" || mode === "online" || mode === "quick") {
      pendingMode = mode;
      if (pcModalTitle) pcModalTitle.textContent = mode === "bot" ? "VS Computer Format" : "Online Multiplayer Format";
      playerCountModal.classList.remove("hidden");
    } else {
      playerCount = 4;
      openGame(`${mode.toUpperCase()} mode`);
    }
  });
});
document.getElementById("seasonBannerBtn").addEventListener("click", () => openGame("Royal Tournament"));
const gameSettingsBtn = document.getElementById("gameSettingsBtn");
const gameSettingsModal = document.getElementById("gameSettingsModal");
const closeGameSettingsModal = document.getElementById("closeGameSettingsModal");
const gsMusicBtn = document.getElementById("gsMusicBtn");
const gsMusicIcon = document.getElementById("gsMusicIcon");
const gsMusicLabel = document.getElementById("gsMusicLabel");
const gsSoundBtn = document.getElementById("gsSoundBtn");
const gsSoundIcon = document.getElementById("gsSoundIcon");
const gsSoundLabel = document.getElementById("gsSoundLabel");
const gsVibBtn = document.getElementById("gsVibBtn");
const gsVibIcon = document.getElementById("gsVibIcon");
const gsVibLabel = document.getElementById("gsVibLabel");
const gsExitBtn = document.getElementById("gsExitBtn");
const exitConfirmModal = document.getElementById("exitConfirmModal");
const exitYesBtn = document.getElementById("exitYesBtn");
const exitNoBtn = document.getElementById("exitNoBtn");

function syncGameSettingsUI() {
  if (gsMusicIcon) gsMusicIcon.textContent = musicOn ? "🎵" : "🔕";
  if (gsMusicLabel) gsMusicLabel.textContent = musicOn ? "Music: On" : "Music: Mute";
  if (gsMusicBtn) gsMusicBtn.classList.toggle("is-off", !musicOn);

  if (gsSoundIcon) gsSoundIcon.textContent = soundOn ? "🔊" : "🔇";
  if (gsSoundLabel) gsSoundLabel.textContent = soundOn ? "Sound: On" : "Sound: Mute";
  if (gsSoundBtn) gsSoundBtn.classList.toggle("is-off", !soundOn);

  if (gsVibIcon) gsVibIcon.textContent = vibOn ? "📳" : "📴";
  if (gsVibLabel) gsVibLabel.textContent = vibOn ? "Vibration: On" : "Vibration: Mute";
  if (gsVibBtn) gsVibBtn.classList.toggle("is-off", !vibOn);
}
syncGameSettingsUI();

if (gameSettingsBtn) {
  gameSettingsBtn.addEventListener("click", () => {
    syncGameSettingsUI();
    gameSettingsModal.classList.remove("hidden");
  });
}
if (closeGameSettingsModal) {
  closeGameSettingsModal.addEventListener("click", () => gameSettingsModal.classList.add("hidden"));
}
if (gsMusicBtn) {
  gsMusicBtn.addEventListener("click", () => {
    musicOn = !musicOn;
    if (musicOn) startBgMusic(); else stopBgMusic();
    syncGameSettingsUI();
  });
}
if (gsSoundBtn) {
  gsSoundBtn.addEventListener("click", () => {
    soundOn = !soundOn;
    if (typeof syncSoundUI === "function") syncSoundUI();
    syncGameSettingsUI();
  });
}
if (gsVibBtn) {
  gsVibBtn.addEventListener("click", () => {
    vibOn = !vibOn;
    if (vibOn) triggerVibe(40);
    syncGameSettingsUI();
  });
}
if (gsExitBtn) {
  gsExitBtn.addEventListener("click", () => {
    gameSettingsModal.classList.add("hidden");
    exitConfirmModal.classList.remove("hidden");
  });
}
if (exitNoBtn) {
  exitNoBtn.addEventListener("click", () => {
    exitConfirmModal.classList.add("hidden");
  });
}
if (exitYesBtn) {
  exitYesBtn.addEventListener("click", () => {
    clearInterval(timerId);
    exitConfirmModal.classList.add("hidden");
    gameSettingsModal.classList.add("hidden");
    specialMenu.classList.add("hidden");
    winnerModal.classList.add("hidden");
    gameScreen.classList.remove("active");
    homeScreen.classList.add("active");
  });
}

document.getElementById("rematchBtn").addEventListener("click", () => {
  openGame(currentMode === "bot" ? "BOT mode" : "PASS mode");
});
document.getElementById("winnerHomeBtn").addEventListener("click", () => {
  clearInterval(timerId);
  winnerModal.classList.add("hidden");
  gameScreen.classList.remove("active");
  homeScreen.classList.add("active");
});

const homeSettingsModal = document.getElementById("homeSettingsModal");
const closeHomeSettingsModal = document.getElementById("closeHomeSettingsModal");
const hsPlayerName = document.getElementById("hsPlayerName");
const hsChangeNameBtn = document.getElementById("hsChangeNameBtn");
const hsSoundToggle = document.getElementById("hsSoundToggle");
const hsMusicToggle = document.getElementById("hsMusicToggle");
const hsVibToggle = document.getElementById("hsVibToggle");
const hsNotifToggle = document.getElementById("hsNotifToggle");
const hsBackupBtn = document.getElementById("hsBackupBtn");
const hsLogoutBtn = document.getElementById("hsLogoutBtn");
const changeNameModal = document.getElementById("changeNameModal");
const closeChangeNameModal = document.getElementById("closeChangeNameModal");
const newPlayerNameInput = document.getElementById("newPlayerNameInput");
const savePlayerNameBtn = document.getElementById("savePlayerNameBtn");
const cancelPlayerNameBtn = document.getElementById("cancelPlayerNameBtn");

function syncHomeSettingsUI() {
  if (hsPlayerName) hsPlayerName.textContent = mainPlayerName;
  if (hsSoundToggle) { hsSoundToggle.textContent = soundOn ? "ON" : "OFF"; hsSoundToggle.classList.toggle("is-on", soundOn); }
  if (hsMusicToggle) { hsMusicToggle.textContent = musicOn ? "ON" : "OFF"; hsMusicToggle.classList.toggle("is-on", musicOn); }
  if (hsVibToggle)   { hsVibToggle.textContent = vibOn ? "ON" : "OFF"; hsVibToggle.classList.toggle("is-on", vibOn); }
  if (hsNotifToggle) { hsNotifToggle.textContent = notifOn ? "ON" : "OFF"; hsNotifToggle.classList.toggle("is-on", notifOn); }
}
syncHomeSettingsUI();

document.getElementById("themeBtn").addEventListener("click", () => {
  triggerVibe(25);
  syncHomeSettingsUI();
  homeSettingsModal.classList.remove("hidden");
});
if (closeHomeSettingsModal) closeHomeSettingsModal.addEventListener("click", () => homeSettingsModal.classList.add("hidden"));
if (hsSoundToggle) hsSoundToggle.addEventListener("click", () => {
  soundOn = !soundOn;
  if (typeof syncSoundUI === "function") syncSoundUI();
  if (typeof syncGameSettingsUI === "function") syncGameSettingsUI();
  syncHomeSettingsUI();
});
if (hsMusicToggle) hsMusicToggle.addEventListener("click", () => {
  musicOn = !musicOn;
  if (musicOn) startBgMusic(); else stopBgMusic();
  if (typeof syncGameSettingsUI === "function") syncGameSettingsUI();
  syncHomeSettingsUI();
});
if (hsVibToggle) hsVibToggle.addEventListener("click", () => {
  vibOn = !vibOn;
  if (vibOn) triggerVibe(35);
  if (typeof syncGameSettingsUI === "function") syncGameSettingsUI();
  syncHomeSettingsUI();
});
if (hsNotifToggle) hsNotifToggle.addEventListener("click", () => {
  notifOn = !notifOn;
  syncHomeSettingsUI();
});
if (hsBackupBtn) hsBackupBtn.addEventListener("click", () => {
  localStorage.setItem("lc_player_name", mainPlayerName);
    if (authState) { authState.name = mainPlayerName; localStorage.setItem("lc_auth_state", JSON.stringify(authState)); }
  showToast("Profile backed up!");
});
if (hsChangeNameBtn) hsChangeNameBtn.addEventListener("click", () => {
  if (newPlayerNameInput) newPlayerNameInput.value = mainPlayerName;
  changeNameModal.classList.remove("hidden");
});
if (closeChangeNameModal) closeChangeNameModal.addEventListener("click", () => changeNameModal.classList.add("hidden"));
if (cancelPlayerNameBtn) cancelPlayerNameBtn.addEventListener("click", () => changeNameModal.classList.add("hidden"));
if (savePlayerNameBtn) savePlayerNameBtn.addEventListener("click", () => {
  const val = (newPlayerNameInput.value || "").trim();
  if (val) {
    mainPlayerName = val;
    localStorage.setItem("lc_player_name", mainPlayerName);
    if (authState) { authState.name = mainPlayerName; localStorage.setItem("lc_auth_state", JSON.stringify(authState)); }
    players[3].name = mainPlayerName;
    syncHomeSettingsUI();
    syncPlayerCardsUI();
    showToast(`Name updated to ${mainPlayerName}`);
  }
  changeNameModal.classList.add("hidden");
});
if (hsLogoutBtn) hsLogoutBtn.addEventListener("click", () => {
  localStorage.removeItem("lc_auth_state");
  localStorage.removeItem("lc_player_name");
  authState = null;
  stopBgMusic();
  homeSettingsModal.classList.add("hidden");
  if (homeScreen) homeScreen.classList.remove("active");
  if (gameScreen) gameScreen.classList.remove("active");
  if (loginScreen) loginScreen.classList.add("active");
  showToast("Logged out successfully");
});
const openThemesInGameBtn = document.getElementById("openThemesInGame"); if (openThemesInGameBtn) openThemesInGameBtn.addEventListener("click", () => themeModal.classList.remove("hidden"));
document.getElementById("closeThemeModal").addEventListener("click", () => themeModal.classList.add("hidden"));

document.querySelectorAll("[data-set-theme]").forEach(btn => {
  btn.addEventListener("click", () => {
    document.documentElement.setAttribute("data-theme", btn.dataset.setTheme);
    document.querySelectorAll("[data-set-theme]").forEach(b => b.classList.remove("active"));
    btn.classList.add("active"); showToast(`Theme: ${btn.textContent}`);
  });
});
document.querySelectorAll("[data-set-dice]").forEach(btn => {
  btn.addEventListener("click", () => {
    const skin = btn.dataset.setDice;
    document.querySelectorAll(".player-dice").forEach(d => d.setAttribute("data-dice", skin));
    document.querySelectorAll("[data-set-dice]").forEach(b => b.classList.remove("active"));
    btn.classList.add("active"); showToast(`Dice: ${btn.textContent}`);
  });
});

document.getElementById("profileBtn").addEventListener("click", () => showToast("Rohit_99 • Lv. 12"));
document.getElementById("addCoinsBtn").addEventListener("click", () => showToast("Shop: Coin Packs"));
document.getElementById("addGemsBtn").addEventListener("click", () => showToast("Shop: Diamond Packs"));
const soundToggleBtn = document.getElementById("soundToggle");
function syncSoundUI() {
  if (!soundToggleBtn) return;
  soundToggleBtn.classList.toggle("is-muted", !soundOn);
  soundToggleBtn.setAttribute("aria-pressed", String(!soundOn));
}
syncSoundUI();
soundToggleBtn.addEventListener("click", () => {
  soundOn = !soundOn;
  syncSoundUI();
});
document.getElementById("mailBtn").addEventListener("click", () => showToast("1 New Message: Welcome!"));
document.getElementById("closeBannerBtn").addEventListener("click", () => showToast("Banner minimized"));
document.getElementById("claimRewardBtn").addEventListener("click", () => showToast("Claimed Day 3 Reward (+250 Coins)!"));
document.getElementById("closeDailyBtn").addEventListener("click", () => showToast("Daily Rewards minimized"));
document.querySelectorAll(".nav-hb").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-hb").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    if (btn.dataset.tab !== "home") showToast(`${btn.dataset.tab.toUpperCase()} tab coming soon`);
  });
});

document.querySelectorAll(".player-card").forEach(card => {
  card.addEventListener("click", () => {
    if (currentMode === "bot") return;
    selectedTargetPlayer = Number(card.dataset.target);
    specialTargetLabel.textContent = `Special react to ${players[selectedTargetPlayer].name}`;
    specialMenu.classList.remove("hidden");
  });
});
document.querySelectorAll(".special-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    if (selectedTargetPlayer === null) return;
    const emoji = btn.dataset.special;
    const bubble = document.getElementById(`bubble-${selectedTargetPlayer}`);
    if (bubble) {
      bubble.textContent = emoji;
      bubble.classList.remove("show", "burst");
      void bubble.offsetWidth;
      bubble.classList.add("show", "burst");
      clearTimeout(bubble._t);
      bubble._t = setTimeout(() => bubble.classList.remove("show", "burst"), 1950);
    }
    specialMenu.classList.add("hidden");
    
  });
});

document.querySelectorAll(".emote-btn[data-broadcast]").forEach(btn => {
  btn.addEventListener("click", () => {
    const emoji = btn.dataset.broadcast;
    if (broadcastPopup) {
      broadcastPopup.textContent = emoji;
      broadcastPopup.classList.remove("hidden", "bubble-burst");
      void broadcastPopup.offsetWidth;
      broadcastPopup.classList.add("bubble-burst");
      clearTimeout(broadcastPopup._t);
      broadcastPopup._t = setTimeout(() => {
        broadcastPopup.classList.add("hidden");
        broadcastPopup.classList.remove("bubble-burst");
      }, 1650);
    }
    
  });
});


// === v6.35 Auth & Account Binding System ===
const loginScreen = document.getElementById("loginScreen");
const mobileLoginModal = document.getElementById("mobileLoginModal");
const closeMobileLoginModal = document.getElementById("closeMobileLoginModal");
const cancelMobileBtn = document.getElementById("cancelMobileBtn");
const verifyMobileBtn = document.getElementById("verifyMobileBtn");
const mobileNumberInput = document.getElementById("mobileNumberInput");
const mobileOtpInput = document.getElementById("mobileOtpInput");
const avatarFileInput = document.getElementById("avatarFileInput");
const hsAvatarCircle = document.getElementById("hsAvatarCircle");
const hsPlayerId = document.getElementById("hsPlayerId");
const hsAuthProvider = document.getElementById("hsAuthProvider");
const bindGoogleBtn = document.getElementById("bindGoogleBtn");
const bindFbBtn = document.getElementById("bindFbBtn");
const bindMobileBtn = document.getElementById("bindMobileBtn");

let authState = JSON.parse(localStorage.getItem("lc_auth_state") || "null");

function generate8DigitId() {
  return String(Math.floor(10000000 + Math.random() * 90000000));
}

function saveAuthState() {
  if (authState) {
    localStorage.setItem("lc_auth_state", JSON.stringify(authState));
    localStorage.setItem("lc_player_name", authState.name);
    mainPlayerName = authState.name;
    players[3].name = mainPlayerName;
  }
}

function renderAuthAvatar() {
  if (!hsAvatarCircle) return;
  if (authState && authState.avatarUrl) {
    hsAvatarCircle.innerHTML = `<img src="${authState.avatarUrl}" alt="Player Avatar" />`;
  } else {
    const emoji = (authState && authState.avatarEmoji) ? authState.avatarEmoji : "🤴";
    hsAvatarCircle.innerHTML = `<span id="hsAvatarEmoji" class="hs-avatar-emoji">${emoji}</span>`;
  }
}

function syncAuthUI() {
  if (!authState) return;
  mainPlayerName = authState.name;
  players[3].name = mainPlayerName;
  if (hsPlayerName) hsPlayerName.textContent = authState.name;
  if (hsPlayerId) hsPlayerId.textContent = authState.id;
  if (hsAuthProvider) {
    const label = authState.boundTo && authState.boundTo.length > 0
      ? `Bound: ${authState.boundTo.join(", ")}`
      : `${authState.provider} Account`;
    hsAuthProvider.textContent = label;
  }
  renderAuthAvatar();
  syncPlayerCardsUI();
}

function enterHomeAfterLogin() {
  if (loginScreen) loginScreen.classList.remove("active");
  if (homeScreen) homeScreen.classList.add("active");
  syncAuthUI();
}

function performLogin(provider, defaultName, avatarEmoji) {
  triggerVibe(30);
  const existingId = authState && authState.id ? authState.id : generate8DigitId();
  authState = {
    id: existingId,
    name: defaultName,
    provider: provider,
    boundTo: provider === "Guest" ? [] : [provider],
    avatarEmoji: avatarEmoji || "🤴",
    avatarUrl: (authState && authState.avatarUrl) || ""
  };
  saveAuthState();
  enterHomeAfterLogin();
  showToast(`Logged in with ${provider}! ID: ${authState.id}`);
}

function bindAccount(provider, customLabel, customName) {
  triggerVibe(28);
  if (!authState || !authState.id) {
    const id = generate8DigitId();
    authState = {
      id: id,
      name: `Guest_${id.slice(-4)}`,
      provider: "Guest",
      boundTo: [],
      avatarEmoji: "🤴",
      avatarUrl: ""
    };
  }
  if (!Array.isArray(authState.boundTo)) authState.boundTo = [];
  const tag = customLabel || provider;
  if (customName && customName.trim()) {
    authState.name = customName.trim();
  } else if (provider === "Google" && authState.name.startsWith("Guest_")) {
    authState.name = "Rohit Kumar";
  } else if (provider === "Facebook" && authState.name.startsWith("Guest_")) {
    authState.name = "Rohit FB";
  }
  if (!authState.boundTo.includes(tag)) {
    authState.boundTo.push(tag);
  }
  authState.provider = provider;
  saveAuthState();
  syncAuthUI();
  showToast(`Bound to ${tag}! ID: ${authState.id}`);
}

// Initial screen routing: Splash -> Login (if not logged in) OR Home (if already logged in)
if (authState && authState.id) {
  enterHomeAfterLogin();
} else {
  if (homeScreen) homeScreen.classList.remove("active");
  if (loginScreen) loginScreen.classList.add("active");
}

// Login button handlers
const loginGoogleBtn = document.getElementById("loginGoogleBtn");
const loginFacebookBtn = document.getElementById("loginFacebookBtn");
const loginAppleBtn = document.getElementById("loginAppleBtn");
const loginMobileBtn = document.getElementById("loginMobileBtn");
const loginGuestBtn = document.getElementById("loginGuestBtn");
const loginRegisterBtn = document.getElementById("loginRegisterBtn");

if (loginGoogleBtn) loginGoogleBtn.addEventListener("click", () => openGoogleModal("login"));
if (loginFacebookBtn) loginFacebookBtn.addEventListener("click", () => openFbModal("login"));
if (loginAppleBtn) loginAppleBtn.addEventListener("click", () => performLogin("Apple", "Rohit Apple", "👑"));
if (loginGuestBtn) loginGuestBtn.addEventListener("click", () => {
  const id = generate8DigitId();
  authState = {
    id: id,
    name: `Guest_${id.slice(-4)}`,
    provider: "Guest",
    boundTo: [],
    avatarEmoji: "🤴",
    avatarUrl: ""
  };
  saveAuthState();
  enterHomeAfterLogin();
  showToast(`Guest ID Created: ${id}`);
});
if (loginMobileBtn) loginMobileBtn.addEventListener("click", () => {
  triggerVibe(25);
  mobileLoginModal.classList.remove("hidden");
});
if (loginRegisterBtn) loginRegisterBtn.addEventListener("click", () => {
  triggerVibe(25);
  mobileLoginModal.classList.remove("hidden");
});
if (closeMobileLoginModal) closeMobileLoginModal.addEventListener("click", () => mobileLoginModal.classList.add("hidden"));
if (cancelMobileBtn) cancelMobileBtn.addEventListener("click", () => mobileLoginModal.classList.add("hidden"));
if (verifyMobileBtn) verifyMobileBtn.addEventListener("click", () => {
  const num = (mobileNumberInput && mobileNumberInput.value || "").trim();
  const entered = (mobileOtpInput && mobileOtpInput.value || "").trim();
  if (num.length < 10) {
    showToast("Enter valid 10-digit mobile number");
    return;
  }
  if (!generatedOtp || entered !== generatedOtp) {
    showToast("Invalid OTP! Please enter the OTP sent via SMS");
    return;
  }
  mobileLoginModal.classList.add("hidden");
  generatedOtp = null;
  if (otpStepWrap) otpStepWrap.classList.add("hidden");
  if (mobileOtpInput) mobileOtpInput.value = "";
  if (homeScreen && homeScreen.classList.contains("active")) {
    bindAccount("Mobile", `Mobile (${num})`);
  } else {
    performLogin("Mobile", `Player_${num.slice(-4)}`, "📱");
  }
});

// Bind buttons inside Home Settings
if (bindGoogleBtn) bindGoogleBtn.addEventListener("click", () => openGoogleModal("bind"));
const fbConnectModal = document.getElementById("fbConnectModal");
const closeFbConnectModal = document.getElementById("closeFbConnectModal");
const fbCancelBtn = document.getElementById("fbCancelBtn");
const fbContinueBtn = document.getElementById("fbContinueBtn");
const fbNameInput = document.getElementById("fbNameInput");
let fbMode = "bind";

function openFbModal(mode) {
  triggerVibe(25);
  fbMode = mode;
  if (fbNameInput) {
    fbNameInput.value = (authState && authState.name && !authState.name.startsWith("Guest_")) ? authState.name : "Rohit Kumar";
  }
  if (fbConnectModal) fbConnectModal.classList.remove("hidden");
}

if (closeFbConnectModal) closeFbConnectModal.addEventListener("click", () => fbConnectModal.classList.add("hidden"));
if (fbCancelBtn) fbCancelBtn.addEventListener("click", () => fbConnectModal.classList.add("hidden"));
if (fbContinueBtn) fbContinueBtn.addEventListener("click", () => {
  const fbName = (fbNameInput && fbNameInput.value.trim()) ? fbNameInput.value.trim() : "Rohit FB";
  if (fbConnectModal) fbConnectModal.classList.add("hidden");
  if (fbMode === "bind") {
    bindAccount("Facebook", "Facebook", fbName);
  } else {
    performLogin("Facebook", fbName, "😎");
  }
});

if (bindFbBtn) bindFbBtn.addEventListener("click", () => openFbModal("bind"));
if (bindMobileBtn) bindMobileBtn.addEventListener("click", () => {
  mobileLoginModal.classList.remove("hidden");
});

// Change profile pic via gallery upload
if (hsAvatarCircle && avatarFileInput) {
  hsAvatarCircle.addEventListener("click", () => {
    triggerVibe(20);
    avatarFileInput.click();
  });
  avatarFileInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file || !authState) return;
    const reader = new FileReader();
    reader.onload = () => {
      authState.avatarUrl = reader.result;
      saveAuthState();
      renderAuthAvatar();
      showToast("Profile photo updated!");
    };
    reader.readAsDataURL(file);
  });
}


// === v6.37 Strict Guest ID, 2-Step SMS OTP & Google/Facebook Login + Bind ===
let generatedOtp = null;
const sendOtpBtn = document.getElementById("sendOtpBtn");
const otpStepWrap = document.getElementById("otpStepWrap");
const otpStatusLabel = document.getElementById("otpStatusLabel");
const mobileModalTitle = document.getElementById("mobileModalTitle");

if (sendOtpBtn) {
  sendOtpBtn.addEventListener("click", () => {
    const num = (mobileNumberInput && mobileNumberInput.value || "").trim();
    if (!/^[6-9]\d{9}$/.test(num) && num.length !== 10) {
      showToast("Enter valid 10-digit mobile number");
      return;
    }
    triggerVibe(25);
    generatedOtp = String(Math.floor(1000 + Math.random() * 9000));
    if (otpStepWrap) otpStepWrap.classList.remove("hidden");
    if (otpStatusLabel) otpStatusLabel.textContent = `SMS OTP sent to +91-${num} (Demo OTP: ${generatedOtp})`;
    showToast(`SMS OTP: ${generatedOtp}`);
  });
}

// Google Connect Modal
const googleConnectModal = document.getElementById("googleConnectModal");
const closeGoogleConnectModal = document.getElementById("closeGoogleConnectModal");
const googleCancelBtn = document.getElementById("googleCancelBtn");
const googleContinueBtn = document.getElementById("googleContinueBtn");
const googleNameInput = document.getElementById("googleNameInput");
let googleMode = "login";

function openGoogleModal(mode) {
  triggerVibe(25);
  googleMode = mode;
  if (googleNameInput) {
    googleNameInput.value = (authState && authState.name && !authState.name.startsWith("Guest_")) ? authState.name : "Rohit Kumar";
  }
  if (googleConnectModal) googleConnectModal.classList.remove("hidden");
}

if (closeGoogleConnectModal) closeGoogleConnectModal.addEventListener("click", () => googleConnectModal.classList.add("hidden"));
if (googleCancelBtn) googleCancelBtn.addEventListener("click", () => googleConnectModal.classList.add("hidden"));
if (googleContinueBtn) googleContinueBtn.addEventListener("click", () => {
  const gName = (googleNameInput && googleNameInput.value.trim()) ? googleNameInput.value.trim() : "Rohit Kumar";
  if (googleConnectModal) googleConnectModal.classList.add("hidden");
  if (googleMode === "bind") {
    bindAccount("Google", "Google", gName);
  } else {
    performLogin("Google", gName, "🧑‍💼");
  }
});


// === v6.38 Real Firebase Auth Integration (ludo-champion-7a2fe) ===
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBkNwogF901wOUHr3fgofVEDBhzp-AqV3s",
  authDomain: "ludo-champion-7a2fe.firebaseapp.com",
  projectId: "ludo-champion-7a2fe",
  storageBucket: "ludo-champion-7a2fe.firebasestorage.app",
  messagingSenderId: "194287862051",
  appId: "1:194287862051:web:d06b29d7d0dba9bdd9cc96",
  measurementId: "G-Z6586CV1C4"
};

let fbAuth = null;
let phoneConfirmationResult = null;

try {
  if (window.firebase && !firebase.apps.length) {
    firebase.initializeApp(FIREBASE_CONFIG);
  }
  if (window.firebase && firebase.auth) {
    fbAuth = firebase.auth();
  }
} catch (err) {
  console.warn("Firebase init warning:", err);
}

function applyFirebaseUserToAuth(user, providerName, isBinding) {
  const uid = user && user.uid ? user.uid : "";
  const existingId = authState && authState.id ? authState.id : generate8DigitId();
  const displayName = (user && user.displayName) || (user && user.phoneNumber) || (providerName === "Facebook" ? "Rohit FB" : "Rohit Kumar");
  const photoUrl = (user && user.photoURL) || (authState && authState.avatarUrl) || "";

  if (isBinding && authState && authState.id) {
    if (!Array.isArray(authState.boundTo)) authState.boundTo = [];
    if (!authState.boundTo.includes(providerName)) authState.boundTo.push(providerName);
    authState.provider = providerName;
    authState.firebaseUid = uid || authState.firebaseUid || "";
    if (user && user.displayName && authState.name.startsWith("Guest_")) {
      authState.name = user.displayName;
    }
    if (photoUrl) authState.avatarUrl = photoUrl;
    saveAuthState();
    syncAuthUI();
    showToast(`Bound to ${providerName}! ID: ${authState.id}`);
  } else {
    authState = {
      id: existingId,
      firebaseUid: uid,
      name: displayName,
      provider: providerName,
      boundTo: [providerName],
      avatarEmoji: providerName === "Facebook" ? "😎" : "🧑‍💼",
      avatarUrl: photoUrl
    };
    saveAuthState();
    enterHomeAfterLogin();
    showToast(`Logged in with ${providerName}!`);
  }
}

async function triggerRealGoogleAuth(isBinding) {
  triggerVibe(28);
  if (!fbAuth) {
    openGoogleModal(isBinding ? "bind" : "login");
    return;
  }
  try {
    const provider = new firebase.auth.GoogleAuthProvider();
    const currentUser = fbAuth.currentUser;
    let result;
    if (isBinding && currentUser && currentUser.linkWithPopup) {
      result = await currentUser.linkWithPopup(provider);
    } else {
      result = await fbAuth.signInWithPopup(provider);
    }
    applyFirebaseUserToAuth(result.user, "Google", isBinding);
  } catch (err) {
    const code = err && err.code ? err.code : "";
    if (code === "auth/credential-already-in-use") {
      showToast("Yeh Google account pehle se kisi ID se linked hai");
    } else if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
      openGoogleModal(isBinding ? "bind" : "login");
    } else {
      showToast(err && err.message ? err.message : "Google login failed");
    }
  }
}

async function triggerRealFacebookAuth(isBinding) {
  triggerVibe(28);
  if (!fbAuth) {
    openFbModal(isBinding ? "bind" : "login");
    return;
  }
  try {
    const provider = new firebase.auth.FacebookAuthProvider();
    const currentUser = fbAuth.currentUser;
    let result;
    if (isBinding && currentUser && currentUser.linkWithPopup) {
      result = await currentUser.linkWithPopup(provider);
    } else {
      result = await fbAuth.signInWithPopup(provider);
    }
    applyFirebaseUserToAuth(result.user, "Facebook", isBinding);
  } catch (err) {
    const code = err && err.code ? err.code : "";
    if (code === "auth/credential-already-in-use") {
      showToast("Yeh Facebook account pehle se kisi ID se linked hai");
    } else if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
      openFbModal(isBinding ? "bind" : "login");
    } else {
      showToast(err && err.message ? err.message : "Facebook login failed");
    }
  }
}

// Rewire Google & Facebook Login + Bind buttons to real Firebase Auth
if (loginGoogleBtn) {
  loginGoogleBtn.replaceWith(loginGoogleBtn.cloneNode(true));
  const freshGoogleLogin = document.getElementById("loginGoogleBtn");
  freshGoogleLogin.addEventListener("click", () => triggerRealGoogleAuth(false));
}
if (bindGoogleBtn) {
  bindGoogleBtn.replaceWith(bindGoogleBtn.cloneNode(true));
  const freshGoogleBind = document.getElementById("bindGoogleBtn");
  freshGoogleBind.addEventListener("click", () => triggerRealGoogleAuth(true));
}
if (loginFacebookBtn) {
  loginFacebookBtn.replaceWith(loginFacebookBtn.cloneNode(true));
  const freshFbLogin = document.getElementById("loginFacebookBtn");
  freshFbLogin.addEventListener("click", () => triggerRealFacebookAuth(false));
}
if (bindFbBtn) {
  bindFbBtn.replaceWith(bindFbBtn.cloneNode(true));
  const freshFbBind = document.getElementById("bindFbBtn");
  freshFbBind.addEventListener("click", () => triggerRealFacebookAuth(true));
}

// Rewire Send OTP & Verify OTP with Firebase Phone Auth (with safe fallback)
if (sendOtpBtn) {
  sendOtpBtn.replaceWith(sendOtpBtn.cloneNode(true));
  const freshSendOtp = document.getElementById("sendOtpBtn");
  freshSendOtp.addEventListener("click", async () => {
    const num = (mobileNumberInput && mobileNumberInput.value || "").trim();
    if (!/^[6-9]\d{9}$/.test(num) && num.length !== 10) {
      showToast("Enter valid 10-digit mobile number");
      return;
    }
    triggerVibe(25);
    const fullPhone = num.startsWith("+") ? num : `+91${num}`;
    if (fbAuth && window.firebase && firebase.auth.RecaptchaVerifier) {
      try {
        if (!window._lcRecaptcha) {
          let holder = document.getElementById("recaptcha-container");
          if (!holder) {
            holder = document.createElement("div");
            holder.id = "recaptcha-container";
            holder.style.display = "none";
            document.body.appendChild(holder);
          }
          window._lcRecaptcha = new firebase.auth.RecaptchaVerifier("recaptcha-container", { size: "invisible" });
        }
        phoneConfirmationResult = await fbAuth.signInWithPhoneNumber(fullPhone, window._lcRecaptcha);
        if (otpStepWrap) otpStepWrap.classList.remove("hidden");
        if (otpStatusLabel) otpStatusLabel.textContent = `SMS OTP sent to ${fullPhone}`;
        showToast("SMS OTP sent!");
        return;
      } catch (err) {
        console.warn("Firebase Phone Auth fallback:", err);
      }
    }
    generatedOtp = String(Math.floor(1000 + Math.random() * 9000));
    if (otpStepWrap) otpStepWrap.classList.remove("hidden");
    if (otpStatusLabel) otpStatusLabel.textContent = `SMS OTP sent to ${fullPhone} (Demo OTP: ${generatedOtp})`;
    showToast(`SMS OTP: ${generatedOtp}`);
  });
}

if (verifyMobileBtn) {
  verifyMobileBtn.replaceWith(verifyMobileBtn.cloneNode(true));
  const freshVerifyOtp = document.getElementById("verifyMobileBtn");
  freshVerifyOtp.addEventListener("click", async () => {
    const num = (mobileNumberInput && mobileNumberInput.value || "").trim();
    const entered = (mobileOtpInput && mobileOtpInput.value || "").trim();
    if (num.length < 10 || !entered) {
      showToast("Mobile number aur OTP dono enter karo");
      return;
    }
    const isBindMode = !!(homeScreen && homeScreen.classList.contains("active") && authState && authState.id);
    if (phoneConfirmationResult) {
      try {
        const cred = await phoneConfirmationResult.confirm(entered);
        phoneConfirmationResult = null;
        mobileLoginModal.classList.add("hidden");
        if (otpStepWrap) otpStepWrap.classList.add("hidden");
        if (mobileOtpInput) mobileOtpInput.value = "";
        applyFirebaseUserToAuth(cred.user, `Mobile (${num})`, isBindMode);
        return;
      } catch (err) {
        showToast("Invalid SMS OTP");
        return;
      }
    }
    if (!generatedOtp || entered !== generatedOtp) {
      showToast("Invalid OTP! Sahi OTP enter karo");
      return;
    }
    mobileLoginModal.classList.add("hidden");
    generatedOtp = null;
    if (otpStepWrap) otpStepWrap.classList.add("hidden");
    if (mobileOtpInput) mobileOtpInput.value = "";
    if (isBindMode) {
      bindAccount("Mobile", `Mobile (${num})`);
    } else {
      performLogin("Mobile", `Player_${num.slice(-4)}`, "📱");
    }
  });
}
