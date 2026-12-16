"use strict";
/* Lantern Alley game logic: scene switching, click/keyboard marking,
   scoring with streaks, hints, pause, synthesized sound and win cards. */
const $ = (id) => document.getElementById(id);
const els = {
  left: $("left"), right: $("right"),
  fxLeft: $("fx-left"), fxRight: $("fx-right"),
  remaining: $("remaining"), score: $("score"), clock: $("clock"),
  streak: $("streak"), misses: $("misses"),
  levels: $("levels"), pips: $("pips"), progressText: $("progress-text"),
  foundCount: $("found-count"), message: $("message"),
  hint: $("hint"), hintsLeft: $("hints-left"),
  pause: $("pause"), restart: $("restart"), sound: $("sound"),
  overlay: $("overlay"), overlayTitle: $("overlay-title"),
  overlayText: $("overlay-text"), stars: $("stars"),
  overlayNext: $("overlay-next"), overlayReplay: $("overlay-replay"),
  paused: $("paused"), stage: $("stage"),
};
const PRAISE = [
  "Sharp eyes — that one was hiding in plain sight.",
  "Found it. The alley approves.",
  "Yes! One quiet change, caught.",
  "Lovely spotting. Keep scanning the edges.",
  "Got it — the pictures are giving up their secrets.",
  "Exactly right. Two pictures, fewer mysteries.",
  "That was the sneaky one. Well done.",
];
const MISS_LINES = [
  "Not there — that detail is identical in both pictures.",
  "No change at that spot. Try comparing one object at a time.",
  "That one matches. Look for colour, count and missing pieces.",
  "Close, but the difference is elsewhere.",
];
const state = {
  scene: 0,
  found: new Set(),
  score: 0,
  streak: 0,
  bestStreak: 0,
  misses: 0,
  hints: 3,
  hintsUsed: 0,
  seconds: 0,
  penalty: 0,
  running: false,
  paused: false,
  finished: false,
  soundOn: true,
  completed: new Map(),
  cursor: { side: "left", x: 280, y: 210, visible: false },
  startedAt: null,
  timerId: null,
};

/* ---------- sound: tiny synthesized chimes, no audio files ---------- */
let audioCtx = null;
function tone(freq, at, dur, type, gain) {
  if (!state.soundOn) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const t = audioCtx.currentTime + at;
    const osc = audioCtx.createOscillator();
    const amp = audioCtx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(gain || 0.16, t + 0.02);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(audioCtx.destination);
    osc.start(t); osc.stop(t + dur + 0.05);
  } catch (err) { /* sound is decoration; never break the game for it */ }
}
const sfx = {
  found(streak) {
    const base = 660 + Math.min(streak, 6) * 60;
    tone(base, 0, 0.22, "sine", 0.18);
    tone(base * 1.335, 0.09, 0.26, "sine", 0.16);
    tone(base * 2, 0.18, 0.3, "triangle", 0.1);
  },
  miss() { tone(196, 0, 0.2, "triangle", 0.14); tone(147, 0.1, 0.26, "triangle", 0.12); },
  hint() { tone(880, 0, 0.18, "sine", 0.12); tone(1174, 0.12, 0.24, "sine", 0.12); },
  win() {
    [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, i * 0.14, 0.34, "triangle", 0.16));
  },
  click() { tone(520, 0, 0.08, "sine", 0.07); },
};

/* ---------- rendering ---------- */
function paintScene() {
  const scene = SCENES[state.scene];
  for (const [canvas, changed] of [[els.left, false], [els.right, true]]) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, W, H);
    scene.paint(ctx, changed);
    if (state.cursor.visible && state.cursor.side === (changed ? "right" : "left")) {
      drawCursor(ctx, state.cursor.x, state.cursor.y);
    }
  }
}
function drawCursor(ctx, x, y) {
  ctx.save();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(x, y, 21, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#ff8a3d"; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(x, y, 21, 0, Math.PI * 2); ctx.stroke();
  for (const [dx, dy] of [[0, -30], [0, 30], [-30, 0], [30, 0]]) {
    ctx.beginPath();
    ctx.moveTo(x + dx * 0.72, y + dy * 0.72);
    ctx.lineTo(x + dx, y + dy);
    ctx.stroke();
  }
  ctx.fillStyle = "#ff8a3d";
  ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function fmtTime(total) {
  const m = Math.floor(total / 60), s = total % 60;
  return m + ":" + String(s).padStart(2, "0");
}
function refreshHud() {
  const total = SCENES[state.scene].diffs.length;
  const left = total - state.found.size;
  els.remaining.textContent = String(left);
  els.score.textContent = String(state.score);
  els.clock.textContent = fmtTime(state.seconds + state.penalty);
  els.streak.textContent = "×" + state.streak;
  els.misses.textContent = String(state.misses);
  els.foundCount.textContent = state.found.size + " / " + total;
  els.progressText.textContent =
    state.found.size + " of " + total + (left === 0 ? " — picture pair solved" :
      " — " + left + (left === 1 ? " still hiding" : " still hiding"));
  els.hintsLeft.textContent = state.hints + " left";
  els.hint.disabled = state.hints <= 0 || state.finished || left === 0;
  [...els.pips.children].forEach((pip, i) => pip.classList.toggle("on", i < state.found.size));
}
function say(text, mood) {
  els.message.textContent = text;
  els.message.className = "message" + (mood ? " " + mood : "");
}
function placeFx(layer, className, x, y, size, text) {
  const node = document.createElement("div");
  node.className = className;
  node.style.left = (x / W) * 100 + "%";
  node.style.top = (y / H) * 100 + "%";
  if (size) {
    node.style.width = (size / W) * 100 + "%";
    node.style.aspectRatio = "1";
  }
  if (text) node.textContent = text;
  layer.appendChild(node);
  return node;
}
function addRing(diff, index) {
  for (const layer of [els.fxLeft, els.fxRight]) {
    const ring = placeFx(layer, "ring", diff.x, diff.y, diff.r * 1.55);
    ring.dataset.n = String(index + 1);
  }
}
function burst(x, y) {
  for (const layer of [els.fxLeft, els.fxRight]) {
    for (let i = 0; i < 8; i++) {
      const spark = placeFx(layer, "spark", x, y, 0);
      spark.style.setProperty("--a", (i * 45 + 12) + "deg");
      setTimeout(() => spark.remove(), 850);
    }
  }
}

/* ---------- level flow ---------- */
function buildLevels() {
  els.levels.innerHTML = "";
  SCENES.forEach((scene, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "level-btn" + (i === state.scene ? " active" : "");
    const done = state.completed.get(scene.id);
    btn.innerHTML = "<b>" + (i + 1) + ". " + scene.name + "</b><small>" +
      scene.sub + (done ? ' &middot; <span class="done">' + "★".repeat(done) + " solved</span>" : "") +
      "</small>";
    btn.addEventListener("click", () => { sfx.click(); startScene(i); });
    els.levels.appendChild(btn);
  });
}
function startScene(index) {
  state.scene = index;
  state.found = new Set();
  state.score = 0;
  state.streak = 0;
  state.bestStreak = 0;
  state.misses = 0;
  state.hints = 3;
  state.hintsUsed = 0;
  state.seconds = 0;
  state.penalty = 0;
  state.paused = false;
  state.pauseBank = 0;
  state.pauseBegan = null;
  state.finished = false;
  state.running = true;
  state.startedAt = Date.now();
  els.fxLeft.innerHTML = "";
  els.fxRight.innerHTML = "";
  els.overlay.hidden = true;
  els.paused.hidden = true;
  els.pause.innerHTML = 'Pause <kbd>P</kbd>';
  els.pips.innerHTML = "";
  SCENES[index].diffs.forEach(() => {
    const pip = document.createElement("span");
    pip.className = "pip";
    els.pips.appendChild(pip);
  });
  buildLevels();
  paintScene();
  refreshHud();
  say(SCENES[index].name + ": seven details differ between the pictures. Click either side to mark one.");
  startTimer();
}
function startTimer() {
  stopTimer();
  state.timerId = setInterval(() => {
    if (!state.running || state.paused || state.finished) return;
    state.seconds = Math.floor((Date.now() - state.startedAt) / 1000) - state.pausedTotal();
    refreshHud();
  }, 500);
}
state.pausedTotal = function () { return state.pauseBank || 0; };
function stopTimer() {
  if (state.timerId) clearInterval(state.timerId);
  state.timerId = null;
}
function togglePause(force) {
  if (state.finished) return;
  const next = force !== undefined ? force : !state.paused;
  if (next === state.paused) return;
  state.paused = next;
  if (next) {
    state.pauseBegan = Date.now();
    els.paused.hidden = false;
    els.pause.innerHTML = 'Resume <kbd>P</kbd>';
  } else {
    state.pauseBank = (state.pauseBank || 0) +
      Math.floor((Date.now() - (state.pauseBegan || Date.now())) / 1000);
    els.paused.hidden = true;
    els.pause.innerHTML = 'Pause <kbd>P</kbd>';
  }
}
function starsFor() {
  const t = state.seconds + state.penalty;
  if (t <= 100 && state.misses <= 2 && state.hintsUsed === 0) return 3;
  if (t <= 210 && state.misses <= 6) return 2;
  return 1;
}
function finishScene() {
  state.finished = true;
  state.running = false;
  const scene = SCENES[state.scene];
  const stars = starsFor();
  const prev = state.completed.get(scene.id) || 0;
  state.completed.set(scene.id, Math.max(prev, stars));
  const allDone = SCENES.every((s) => state.completed.has(s.id));
  const isLast = state.scene === SCENES.length - 1;
  els.overlayTitle.textContent = allDone ? "Every picture solved" : scene.name + " complete";
  els.stars.innerHTML = "★".repeat(stars) +
    '<span class="dim">' + "★".repeat(3 - stars) + "</span>";
  els.overlayText.textContent =
    "All seven differences found in " + fmtTime(state.seconds + state.penalty) +
    " with " + state.misses + (state.misses === 1 ? " miss" : " misses") +
    ", a best streak of ×" + state.bestStreak + " and " + state.score + " points." +
    (allDone ? " Lantern Alley is fully lit — replay any scene to chase a faster time." :
      isLast ? " That was the final scene; the earlier ones are still open." :
      " The next picture pair is waiting.");
  els.overlayNext.textContent = allDone ? "Back to Night Market" :
    isLast ? "Back to first scene" : "Next scene: " + SCENES[state.scene + 1].name;
  els.overlay.hidden = false;
  buildLevels();
  refreshHud();
  say("Scene complete — every difference is ringed on both pictures.", "good");
  sfx.win();
  els.overlayNext.focus();
}

/* ---------- marking ---------- */
function mark(side, x, y) {
  if (state.finished || state.paused) return;
  const scene = SCENES[state.scene];
  let hit = -1, best = Infinity;
  scene.diffs.forEach((diff, i) => {
    if (state.found.has(i)) return;
    const d = Math.hypot(x - diff.x, y - diff.y);
    if (d <= diff.r && d < best) { best = d; hit = i; }
  });
  if (hit >= 0) {
    state.found.add(hit);
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    const gain = 100 + (state.streak - 1) * 25;
    state.score += gain;
    const diff = scene.diffs[hit];
    addRing(diff, hit);
    burst(diff.x, diff.y);
    sfx.found(state.streak);
    const left = scene.diffs.length - state.found.size;
    say(PRAISE[hit % PRAISE.length] + " +" + gain + " — " + diff.label + ". " +
      (left ? left + (left === 1 ? " difference remains." : " differences remain.") : ""), "good");
    refreshHud();
    if (left === 0) setTimeout(finishScene, 650);
  } else {
    /* clicking an already-found ring is not a miss */
    const already = scene.diffs.some((diff, i) =>
      state.found.has(i) && Math.hypot(x - diff.x, y - diff.y) <= diff.r);
    if (already) {
      say("That difference is already ringed — " +
        (scene.diffs.length - state.found.size) + " still to find.");
      return;
    }
    state.misses += 1;
    state.streak = 0;
    state.penalty += 3;
    state.score = Math.max(0, state.score - 25);
    const layer = side === "left" ? els.fxLeft : els.fxRight;
    const markNode = placeFx(layer, "miss-mark", x, y, 0, "✕");
    setTimeout(() => markNode.remove(), 720);
    els.stage.classList.remove("shake");
    void els.stage.offsetWidth;
    els.stage.classList.add("shake");
    sfx.miss();
    say(MISS_LINES[state.misses % MISS_LINES.length] + " (−25 points, +3s)", "bad");
    refreshHud();
  }
}
function useHint() {
  if (state.finished || state.paused || state.hints <= 0) return;
  const scene = SCENES[state.scene];
  const open = scene.diffs.map((d, i) => i).filter((i) => !state.found.has(i));
  if (!open.length) return;
  const pick = open[Math.floor(Math.random() * open.length)];
  const diff = scene.diffs[pick];
  state.hints -= 1;
  state.hintsUsed += 1;
  state.score = Math.max(0, state.score - 50);
  for (const layer of [els.fxLeft, els.fxRight]) {
    const pulse = placeFx(layer, "hint-pulse", diff.x, diff.y, diff.r * 2.1);
    setTimeout(() => pulse.remove(), 2400);
  }
  sfx.hint();
  say("Hint: look inside the dashed circle — something there is not the same. (−50 points)");
  refreshHud();
}

/* ---------- input ---------- */
function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}
for (const [canvas, side] of [[els.left, "left"], [els.right, "right"]]) {
  canvas.addEventListener("pointerdown", (event) => {
    const p = canvasPoint(canvas, event);
    state.cursor = { side, x: p.x, y: p.y, visible: false };
    mark(side, p.x, p.y);
  });
  canvas.addEventListener("focus", () => {
    state.cursor.side = side;
    state.cursor.visible = true;
    paintScene();
  });
  canvas.addEventListener("blur", () => {
    state.cursor.visible = false;
    paintScene();
  });
  canvas.addEventListener("keydown", (event) => {
    const step = event.shiftKey ? 28 : 12;
    const cur = state.cursor;
    let used = true;
    if (event.key === "ArrowLeft") cur.x = Math.max(8, cur.x - step);
    else if (event.key === "ArrowRight") cur.x = Math.min(W - 8, cur.x + step);
    else if (event.key === "ArrowUp") cur.y = Math.max(8, cur.y - step);
    else if (event.key === "ArrowDown") cur.y = Math.min(H - 8, cur.y + step);
    else if (event.key === "Enter" || event.key === " ") mark(side, cur.x, cur.y);
    else used = false;
    if (used) { event.preventDefault(); cur.side = side; cur.visible = true; paintScene(); }
  });
}
document.addEventListener("keydown", (event) => {
  if (event.target && /INPUT|TEXTAREA/.test(event.target.tagName)) return;
  const key = event.key.toLowerCase();
  if (key === "h") useHint();
  else if (key === "p") togglePause();
  else if (key === "r") startScene(state.scene);
  else if (key >= "1" && key <= String(SCENES.length)) startScene(Number(key) - 1);
});
els.hint.addEventListener("click", useHint);
els.pause.addEventListener("click", () => togglePause());
els.restart.addEventListener("click", () => startScene(state.scene));
els.sound.addEventListener("click", () => {
  state.soundOn = !state.soundOn;
  els.sound.textContent = state.soundOn ? "Sound on" : "Sound off";
  els.sound.setAttribute("aria-pressed", String(state.soundOn));
  if (state.soundOn) sfx.click();
});
els.overlayNext.addEventListener("click", () => {
  startScene(state.scene === SCENES.length - 1 ? 0 : state.scene + 1);
});
els.overlayReplay.addEventListener("click", () => startScene(state.scene));

/* ---------- boot, with optional ?scene= / ?found= deep links for sharing
   a mid-game moment (and for taking the entry screenshots) ---------- */
function boot() {
  const params = new URLSearchParams(location.search);
  const sceneParam = Math.min(SCENES.length - 1, Math.max(0, Number(params.get("scene") || 0) || 0));
  startScene(sceneParam);
  const foundParam = params.get("found");
  if (foundParam) {
    const wanted = foundParam.split(",").map(Number).filter((n) => !Number.isNaN(n));
    for (const i of wanted) {
      const diff = SCENES[state.scene].diffs[i];
      if (!diff || state.found.has(i)) continue;
      state.found.add(i);
      state.streak += 1;
      state.bestStreak = state.streak;
      state.score += 100 + (state.streak - 1) * 25;
      addRing(diff, i);
    }
    state.seconds = Number(params.get("time") || 47) || 47;
    state.startedAt = Date.now() - state.seconds * 1000;
    const left = SCENES[state.scene].diffs.length - state.found.size;
    say(state.found.size + " differences ringed — " + left + " still hiding in " +
      SCENES[state.scene].name + ".", "good");
    refreshHud();
    if (left === 0) finishScene();
  }
}
boot();
