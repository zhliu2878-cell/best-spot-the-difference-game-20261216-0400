"use strict";
/* Lantern Alley scene painters. Every scene is drawn twice from the same code:
   once as the original and once with `changed` true, which flips exactly the
   seven details listed in that scene's diffs (same coordinates the click
   test uses, in a 560x420 picture space). */
const W = 560, H = 420;

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function circ(c, x, y, r, fill) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function ell(c, x, y, rx, ry, fill, rot) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function poly(c, pts, fill) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function line(c, x1, y1, x2, y2, stroke, width) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = stroke; c.lineWidth = width || 2; c.lineCap = "round"; c.stroke();
}
function grad(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [at, col] of stops) g.addColorStop(at, col);
  return g;
}
function star(c, x, y, r, fill) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.closePath(); c.fillStyle = fill; c.fill();
}
function glowDot(c, x, y, r, core, halo) {
  const g = c.createRadialGradient(x, y, 0, x, y, r * 3.2);
  g.addColorStop(0, halo); g.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 3.2, 0, Math.PI * 2); c.fill();
  circ(c, x, y, r, core);
}
/* deterministic speckle so both pictures share every random-looking detail */
function speck(c, seed, n, x0, y0, x1, y1, rMin, rMax, colors) {
  let s = seed >>> 0;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < n; i++) {
    const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0);
    const r = rMin + rnd() * (rMax - rMin);
    circ(c, x, y, r, colors[Math.floor(rnd() * colors.length)]);
  }
}
function lantern(c, x, y, r, body, rib) {
  glowDot(c, x, y, r * 0.9, "rgba(255,214,140,0.0)", "rgba(255,170,70,0.35)");
  ell(c, x, y, r * 0.82, r, body);
  c.strokeStyle = rib; c.lineWidth = 1.6;
  for (const f of [-0.55, -0.28, 0, 0.28, 0.55]) {
    c.beginPath();
    c.ellipse(x, y, Math.abs(f) * r * 1.5 + 1.5, r * 0.97, 0, 0, Math.PI * 2);
    c.stroke();
  }
  rr(c, x - r * 0.34, y - r - 5, r * 0.68, 7, 3); c.fillStyle = "#7a2d12"; c.fill();
  rr(c, x - r * 0.34, y + r - 2, r * 0.68, 7, 3); c.fill();
  line(c, x, y + r + 5, x, y + r + 20, "#d94f30", 2.5);
  circ(c, x, y + r + 23, 3.4, "#ffb84d");
}
function cat(c, x, y, s, fur, collar) {
  ell(c, x, y, 26 * s, 15 * s, fur);                       /* body */
  circ(c, x + 24 * s, y - 13 * s, 13 * s, fur);            /* head */
  poly(c, [[x + 14 * s, y - 22 * s], [x + 17 * s, y - 34 * s], [x + 24 * s, y - 24 * s]], fur);
  poly(c, [[x + 27 * s, y - 25 * s], [x + 34 * s, y - 34 * s], [x + 36 * s, y - 21 * s]], fur);
  c.beginPath();                                          /* tail curl */
  c.arc(x - 27 * s, y - 6 * s, 13 * s, Math.PI * 0.4, Math.PI * 1.75);
  c.strokeStyle = fur; c.lineWidth = 7 * s; c.lineCap = "round"; c.stroke();
  circ(c, x + 28 * s, y - 15 * s, 2.1 * s, "#1d1430");     /* eye */
  circ(c, x + 36 * s, y - 9 * s, 2.4 * s, "#ff8fa8");      /* nose */
  if (collar) {
    c.beginPath(); c.arc(x + 21 * s, y - 4 * s, 10 * s, 0.25, Math.PI - 0.4);
    c.strokeStyle = collar; c.lineWidth = 4.5 * s; c.stroke();
    circ(c, x + 21 * s, y + 6 * s, 3.6 * s, "#ffd76b");
  }
  line(c, x - 8 * s, y + 13 * s, x - 8 * s, y + 19 * s, fur, 6 * s);
  line(c, x + 12 * s, y + 13 * s, x + 12 * s, y + 19 * s, fur, 6 * s);
}
function bunting(c, x0, y0, x1, y1, sag, colors, flags) {
  c.beginPath(); c.moveTo(x0, y0);
  c.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag, x1, y1);
  c.strokeStyle = "rgba(20,12,40,0.75)"; c.lineWidth = 2; c.stroke();
  for (let i = 0; i < flags; i++) {
    const t = (i + 0.5) / flags;
    const mx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * ((x0 + x1) / 2) + t * t * x1;
    const my = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (Math.max(y0, y1) + sag) + t * t * y1;
    poly(c, [[mx - 11, my], [mx + 11, my], [mx, my + 24]], colors[i % colors.length]);
  }
}
function bulbString(c, x0, y0, x1, y1, sag, bulbs, skipIndex) {
  c.beginPath(); c.moveTo(x0, y0);
  c.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag, x1, y1);
  c.strokeStyle = "rgba(16,10,36,0.8)"; c.lineWidth = 2; c.stroke();
  for (let i = 0; i < bulbs; i++) {
    if (i === skipIndex) continue;
    const t = (i + 0.5) / bulbs;
    const mx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * ((x0 + x1) / 2) + t * t * x1;
    const my = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (Math.max(y0, y1) + sag) + t * t * y1;
    line(c, mx, my, mx, my + 7, "rgba(16,10,36,0.8)", 2);
    glowDot(c, mx, my + 13, 5, "#ffe6ae", "rgba(255,190,90,0.55)");
  }
}

/* ---------------- Scene 1: Night Market ---------------- */
function paintMarket(c, ch) {
  c.fillStyle = grad(c, 0, 0, 0, H, [[0, "#1b1450"], [0.55, "#33206e"], [1, "#4a2568"]]);
  c.fillRect(0, 0, W, H);
  speck(c, 41, 90, 0, 0, W, 190, 0.7, 1.9, ["rgba(255,240,200,0.9)", "rgba(255,255,255,0.75)", "rgba(190,210,255,0.8)"]);
  /* moon: full in the original, crescent when changed (diff 1) */
  glowDot(c, 486, 62, 26, "rgba(255,240,200,0.0)", "rgba(255,230,170,0.5)");
  circ(c, 486, 62, 27, "#ffeec2");
  circ(c, 477, 54, 5, "#f2d894"); circ(c, 495, 71, 4, "#f2d894"); circ(c, 490, 50, 3, "#f2d894");
  if (ch) circ(c, 501, 55, 23, "#241a5c");
  /* rooftops */
  poly(c, [[0, 210], [70, 168], [150, 210]], "#241448");
  poly(c, [[120, 215], [225, 160], [330, 215]], "#2b1854");
  poly(c, [[300, 212], [420, 152], [545, 212]], "#241448");
  for (const [x, y] of [[52, 196], [96, 196], [196, 192], [252, 192], [392, 188], [452, 188], [500, 196]]) {
    rr(c, x, y, 17, 22, 3); c.fillStyle = "#ffca7a"; c.fill();
    line(c, x + 8.5, y, x + 8.5, y + 22, "#8a5a20", 2);
  }
  /* one window goes dark (diff 2) */
  if (ch) { rr(c, 392, 188, 17, 22, 3); c.fillStyle = "#191038"; c.fill(); }
  /* string lights; one bulb missing when changed (diff 3) */
  bulbString(c, -6, 96, 286, 74, 62, 9, ch ? 4 : -1);
  bulbString(c, 276, 70, 566, 104, 58, 9, -1);
  /* big lanterns; the middle one changes colour (diff 4) */
  line(c, 96, 108, 96, 138, "rgba(16,10,36,0.85)", 2.5);
  lantern(c, 96, 168, 30, "#ff5d47", "rgba(140,30,20,0.55)");
  line(c, 282, 96, 282, 126, "rgba(16,10,36,0.85)", 2.5);
  lantern(c, 282, 158, 34, ch ? "#37d6c2" : "#ffb84d", ch ? "rgba(10,90,80,0.55)" : "rgba(150,80,10,0.5)");
  line(c, 466, 112, 466, 140, "rgba(16,10,36,0.85)", 2.5);
  lantern(c, 466, 168, 28, "#ff7ab0", "rgba(140,30,80,0.5)");
  bunting(c, 8, 226, 552, 218, 30, ["#ff6b8a", "#ffb84d", "#37d6c2", "#8a7bff"], 13);
  /* ground */
  c.fillStyle = grad(c, 0, 318, 0, H, [[0, "#3d2364"], [1, "#251543"]]);
  c.fillRect(0, 318, W, H - 318);
  ell(c, 280, 392, 300, 34, "rgba(255,180,90,0.13)");
  speck(c, 97, 70, 0, 330, W, 414, 1, 2.6, ["rgba(255,220,170,0.35)", "rgba(160,140,220,0.4)"]);
  /* left stall */
  rr(c, 34, 268, 168, 88, 6); c.fillStyle = "#6b3a24"; c.fill();
  rr(c, 34, 268, 168, 14, 6); c.fillStyle = "#8a5230"; c.fill();
  for (let i = 0; i < 6; i++) {
    poly(c, [[26 + i * 31, 268], [42 + i * 31, 232], [57 + i * 31, 268]],
      i % 2 ? "#f4ead2" : "#d94f5c");
  }
  line(c, 42, 268, 42, 356, "#4c2817", 6); line(c, 194, 268, 194, 356, "#4c2817", 6);
  /* jars on the left stall; the tall jar loses its lid when changed (diff 5) */
  const jarCols = ["#ffb84d", "#ff6b8a", "#37d6c2", "#a8e063"];
  jarCols.forEach((col, i) => {
    const x = 58 + i * 38;
    rr(c, x, 292, 26, 40, 7); c.fillStyle = "rgba(220,235,255,0.28)"; c.fill();
    rr(c, x + 3, 306, 20, 23, 5); c.fillStyle = col; c.fill();
    if (!(ch && i === 2)) { rr(c, x + 2, 286, 22, 8, 3); c.fillStyle = "#7a2d12"; c.fill(); }
  });
  /* hanging sign: star in the original, heart-ish moon when changed (diff 6) */
  rr(c, 238, 238, 84, 52, 10); c.fillStyle = "#2e1a5e"; c.fill();
  c.strokeStyle = "#ffb84d"; c.lineWidth = 2.5; rr(c, 238, 238, 84, 52, 10); c.stroke();
  line(c, 252, 238, 246, 216, "rgba(16,10,36,0.85)", 2.5);
  line(c, 308, 238, 314, 216, "rgba(16,10,36,0.85)", 2.5);
  if (ch) {
    circ(c, 280, 264, 14, "#ffd76b"); circ(c, 288, 258, 12, "#2e1a5e");
  } else {
    star(c, 280, 264, 16, "#ffd76b");
  }
  /* right stall with crates of fruit */
  rr(c, 356, 272, 172, 84, 6); c.fillStyle = "#5d3a5e"; c.fill();
  rr(c, 356, 272, 172, 14, 6); c.fillStyle = "#7d4f7e"; c.fill();
  for (let i = 0; i < 6; i++) {
    poly(c, [[348 + i * 31, 272], [364 + i * 31, 236], [379 + i * 31, 272]],
      i % 2 ? "#2a9d8f" : "#f4ead2");
  }
  line(c, 364, 272, 364, 356, "#3c2440", 6); line(c, 520, 272, 520, 356, "#3c2440", 6);
  const fruit = [["#ff8a3d", 386], ["#e63946", 440], ["#ffd76b", 492]];
  for (const [col, x] of fruit) {
    rr(c, x - 24, 318, 52, 30, 4); c.fillStyle = "#8a5a30"; c.fill();
    line(c, x - 24, 330, x + 28, 330, "#6b421f", 3);
    for (let i = 0; i < 5; i++) circ(c, x - 15 + i * 9.5, 314 - (i % 2) * 7, 8, col);
    circ(c, x - 6, 300, 8, col); circ(c, x + 8, 301, 8, col);
  }
  /* a balloon bunch by the right stall; one balloon vanishes (diff 7) */
  line(c, 338, 356, 330, 300, "rgba(240,230,255,0.65)", 1.6);
  line(c, 338, 356, 346, 296, "rgba(240,230,255,0.65)", 1.6);
  line(c, 338, 356, 338, 288, "rgba(240,230,255,0.65)", 1.6);
  ell(c, 330, 284, 15, 19, "#ff6b8a");
  ell(c, 348, 280, 15, 19, "#37d6c2");
  if (!ch) ell(c, 338, 264, 16, 20, "#ffb84d");
  /* cat on a crate, front left */
  rr(c, 66, 372, 92, 40, 5); c.fillStyle = "#7d4a26"; c.fill();
  line(c, 66, 388, 158, 388, "#5d3517", 4);
  cat(c, 104, 356, 1, "#f2e3c9", "#e63946");
  /* paper cups + steam on the counter */
  for (const x of [252, 292]) {
    poly(c, [[x, 330], [x + 22, 330], [x + 18, 356], [x + 4, 356]], "#f4ead2");
    rr(c, x - 2, 324, 26, 8, 3); c.fillStyle = "#d94f5c"; c.fill();
    c.beginPath(); c.moveTo(x + 11, 318);
    c.bezierCurveTo(x + 4, 306, x + 18, 300, x + 11, 288);
    c.strokeStyle = "rgba(255,244,220,0.75)"; c.lineWidth = 3; c.stroke();
  }
  rr(c, 228, 356, 104, 10, 4); c.fillStyle = "#4c2a6e"; c.fill();
}

/* ---------------- Scene 2: Aquarium Reef ---------------- */
function fish(c, x, y, s, body, fin, flip) {
  const d = flip ? -1 : 1;
  ell(c, x, y, 26 * s, 13 * s, body);
  poly(c, [[x - 22 * s * d, y], [x - 40 * s * d, y - 14 * s], [x - 40 * s * d, y + 14 * s]], fin);
  poly(c, [[x - 2 * s, y - 11 * s], [x + 8 * s, y - 22 * s], [x + 12 * s, y - 9 * s]], fin);
  circ(c, x + 15 * s * d, y - 3 * s, 3.2 * s, "#10233a");
  c.beginPath(); c.arc(x + 4 * s * d, y, 10 * s, -1.1, 1.1);
  c.strokeStyle = fin; c.lineWidth = 2.4 * s; c.stroke();
}
function coralBranch(c, x, y, s, col) {
  c.strokeStyle = col; c.lineCap = "round";
  const branch = (bx, by, ang, len, wid, depth) => {
    const ex = bx + Math.cos(ang) * len, ey = by + Math.sin(ang) * len;
    c.lineWidth = wid;
    c.beginPath(); c.moveTo(bx, by); c.lineTo(ex, ey); c.stroke();
    circ(c, ex, ey, wid * 0.62, col);
    if (depth > 0) {
      branch(ex, ey, ang - 0.55, len * 0.72, wid * 0.74, depth - 1);
      branch(ex, ey, ang + 0.5, len * 0.68, wid * 0.74, depth - 1);
    }
  };
  branch(x, y, -Math.PI / 2, 34 * s, 9 * s, 3);
}
function seaweed(c, x, baseY, h, col, sway) {
  c.beginPath(); c.moveTo(x, baseY);
  c.bezierCurveTo(x - 14 + sway, baseY - h * 0.35, x + 16 + sway, baseY - h * 0.65, x + sway, baseY - h);
  c.strokeStyle = col; c.lineWidth = 9; c.lineCap = "round"; c.stroke();
  c.beginPath(); c.moveTo(x + 13, baseY);
  c.bezierCurveTo(x + 2 + sway, baseY - h * 0.3, x + 26 + sway, baseY - h * 0.55, x + 15 + sway, baseY - h * 0.78);
  c.lineWidth = 7; c.stroke();
}
function paintReef(c, ch) {
  c.fillStyle = grad(c, 0, 0, 0, H, [[0, "#7fd4e8"], [0.45, "#2e8fc4"], [1, "#14507e"]]);
  c.fillRect(0, 0, W, H);
  /* sun rays */
  c.fillStyle = "rgba(255,255,230,0.13)";
  for (const [x, w] of [[60, 46], [190, 64], [340, 52], [470, 70]]) {
    poly(c, [[x, 0], [x + w, 0], [x + w + 90, 330], [x + 60, 330]], "rgba(255,255,230,0.12)");
  }
  speck(c, 7, 60, 0, 10, W, 300, 0.8, 2, ["rgba(255,255,255,0.5)", "rgba(200,240,255,0.55)"]);
  /* surface waves */
  c.beginPath(); c.moveTo(0, 16);
  for (let x = 0; x <= W; x += 28) c.quadraticCurveTo(x + 14, 4, x + 28, 16);
  c.lineTo(W, 0); c.lineTo(0, 0); c.closePath();
  c.fillStyle = "rgba(235,252,255,0.75)"; c.fill();
  /* sandy floor */
  c.beginPath(); c.moveTo(0, 356);
  c.bezierCurveTo(140, 330, 300, 372, 430, 350);
  c.bezierCurveTo(500, 340, 540, 352, 560, 346);
  c.lineTo(560, 420); c.lineTo(0, 420); c.closePath();
  c.fillStyle = grad(c, 0, 340, 0, 420, [[0, "#f2dcab"], [1, "#dfba7c"]]); c.fill();
  speck(c, 23, 80, 0, 356, W, 414, 1, 2.6, ["rgba(190,150,90,0.6)", "rgba(255,246,220,0.8)"]);
  /* rocks */
  ell(c, 84, 368, 74, 34, "#5e7d8c"); ell(c, 66, 352, 44, 26, "#71909f");
  ell(c, 478, 372, 82, 36, "#57788a"); ell(c, 500, 352, 46, 27, "#6b8b9b");
  ell(c, 282, 392, 90, 28, "#648496");
  /* corals; the left coral changes colour (diff 1) */
  coralBranch(c, 70, 366, 1.15, ch ? "#b388ff" : "#ff7a59");
  coralBranch(c, 496, 368, 1.0, "#ff6b9d");
  coralBranch(c, 428, 386, 0.7, "#ffb84d");
  /* anemone tentacles */
  for (let i = 0; i < 9; i++) {
    const x = 150 + i * 9;
    c.beginPath(); c.moveTo(x, 392);
    c.quadraticCurveTo(x + (i % 2 ? 8 : -8), 368, x + (i % 2 ? 13 : -13), 352);
    c.strokeStyle = "#c77dff"; c.lineWidth = 6; c.lineCap = "round"; c.stroke();
    circ(c, x + (i % 2 ? 13 : -13), 350, 4.5, "#e0aaff");
  }
  seaweed(c, 24, 402, 150, "#1f9d74", 6);
  seaweed(c, 528, 406, 170, "#178a66", -8);
  seaweed(c, 196, 404, 96, "#25b083", 4);
  /* starfish; one arm shorter / colour change (diff 2: turns teal) */
  star(c, 330, 388, 21, ch ? "#2ec4b6" : "#ff9f45");
  circ(c, 330, 388, 4, "rgba(120,60,10,0.55)");
  star(c, 118, 402, 14, "#ff6b8a");
  /* shells */
  for (const [x, y, col] of [[238, 402, "#ffd6e0"], [392, 404, "#fff1c9"], [452, 396, "#ffc9a3"]]) {
    c.beginPath(); c.arc(x, y, 13, Math.PI, 0); c.closePath();
    c.fillStyle = col; c.fill();
    for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
      line(c, x, y, x + Math.sin(a) * 13, y - Math.cos(a) * 13, "rgba(160,110,90,0.6)", 1.8);
    }
  }
  /* treasure chest; lid opens with gold glow when changed (diff 3) */
  rr(c, 246, 330, 76, 44, 7); c.fillStyle = "#7a4a22"; c.fill();
  line(c, 246, 348, 322, 348, "#5d3517", 4);
  rr(c, 276, 330, 16, 44, 3); c.fillStyle = "#c9962e"; c.fill();
  if (ch) {
    glowDot(c, 284, 322, 20, "rgba(255,220,120,0.0)", "rgba(255,205,80,0.65)");
    c.save(); c.translate(246, 330); c.rotate(-0.62);
    rr(c, 0, -20, 76, 22, 9); c.fillStyle = "#8a5a2b"; c.fill();
    rr(c, 30, -20, 16, 22, 3); c.fillStyle = "#c9962e"; c.fill();
    c.restore();
    for (let i = 0; i < 7; i++) circ(c, 258 + i * 9, 328 - (i % 2) * 5, 6.5, "#ffd76b");
  } else {
    c.beginPath(); c.arc(284, 332, 38, Math.PI, 0); c.closePath();
    c.fillStyle = "#8a5a2b"; c.fill();
    rr(c, 276, 296, 16, 36, 3); c.fillStyle = "#c9962e"; c.fill();
  }
  circ(c, 284, 350, 7, "#ffd76b"); circ(c, 284, 350, 3, "#8a5a10");
  /* turtle; its shell pattern gains a star when changed (diff 4) */
  ell(c, 408, 150, 58, 36, "#3d9970");
  ell(c, 408, 144, 48, 29, "#57b585");
  for (const [x, y, r] of [[386, 136, 12], [416, 130, 13], [398, 156, 11], [430, 152, 10]]) {
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
    c.strokeStyle = "rgba(20,90,60,0.65)"; c.lineWidth = 2.4; c.stroke();
  }
  if (ch) star(c, 408, 143, 13, "#ffe66d");
  circ(c, 472, 142, 16, "#57b585");
  circ(c, 478, 138, 3, "#10233a");
  c.beginPath(); c.arc(476, 148, 6, 0.15, 1.5);
  c.strokeStyle = "#1d5c40"; c.lineWidth = 2.2; c.stroke();
  ell(c, 368, 182, 20, 9, "#3d9970", 0.7);
  ell(c, 442, 184, 20, 9, "#3d9970", -0.6);
  ell(c, 362, 122, 17, 8, "#57b585", -0.7);
  /* fish school; the striped fish loses its stripes when changed (diff 5) */
  fish(c, 120, 96, 1.05, "#ffb84d", "#ff8a3d", false);
  fish(c, 196, 66, 0.8, "#ff6b8a", "#e64980", false);
  fish(c, 88, 168, 0.85, "#4dd0e1", "#26a6bb", false);
  fish(c, 238, 150, 1.0, "#ffd93d", "#f0a832", false);
  if (!ch) {
    for (const dx of [-12, 0, 12]) {
      c.beginPath(); c.moveTo(238 + dx, 138);
      c.quadraticCurveTo(238 + dx + 6, 150, 238 + dx, 162);
      c.strokeStyle = "#37505e"; c.lineWidth = 5; c.stroke();
    }
  }
  fish(c, 150, 238, 0.75, "#b388ff", "#8e63e8", false);
  fish(c, 500, 238, 0.9, "#ff8a5c", "#e85d2a", true);
  /* clownfish in the anemone */
  fish(c, 186, 330, 0.62, "#ff8a3d", "#f06a1d", false);
  /* bubbles; one big bubble appears when changed (diff 6) */
  const bubbles = [[300, 250, 6], [316, 218, 8], [306, 184, 5], [330, 152, 7], [120, 286, 6], [136, 252, 4.5], [470, 300, 6], [486, 266, 5]];
  for (const [x, y, r] of bubbles) {
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
    c.strokeStyle = "rgba(240,252,255,0.9)"; c.lineWidth = 1.8; c.stroke();
    circ(c, x - r * 0.35, y - r * 0.35, r * 0.28, "rgba(255,255,255,0.95)");
  }
  if (ch) {
    c.beginPath(); c.arc(356, 96, 17, 0, Math.PI * 2);
    c.strokeStyle = "rgba(240,252,255,0.95)"; c.lineWidth = 2.4; c.stroke();
    circ(c, 350, 90, 4.5, "rgba(255,255,255,0.95)");
    star(c, 356, 96, 7, "rgba(255,230,140,0.9)");
  }
  /* jellyfish; its tentacles shorten / bell colour flips (diff 7: pink -> blue) */
  const jellyCol = ch ? "#6bcbef" : "#ff9ecb";
  c.beginPath(); c.arc(64, 66, 26, Math.PI, 0); c.closePath();
  c.fillStyle = jellyCol; c.globalAlpha = 0.88; c.fill(); c.globalAlpha = 1;
  ell(c, 64, 66, 26, 7, jellyCol);
  circ(c, 54, 52, 3.4, "rgba(255,255,255,0.85)");
  circ(c, 72, 46, 2.6, "rgba(255,255,255,0.85)");
  for (let i = 0; i < 5; i++) {
    const x = 44 + i * 10;
    c.beginPath(); c.moveTo(x, 70);
    c.bezierCurveTo(x - 7, 92, x + 7, 106, x - 2, 128);
    c.strokeStyle = jellyCol; c.lineWidth = 4.5; c.lineCap = "round"; c.stroke();
  }
}

/* ---------------- Scene 3: Bakery Window ---------------- */
function loaf(c, x, y, s, crust) {
  ell(c, x, y, 30 * s, 17 * s, crust);
  rr(c, x - 30 * s, y - 2 * s, 60 * s, 15 * s, 6 * s); c.fillStyle = crust; c.fill();
  for (const dx of [-16, 0, 16]) {
    c.beginPath(); c.moveTo(x + (dx - 6) * s, y - 13 * s);
    c.quadraticCurveTo(x + dx * s, y - 19 * s, x + (dx + 6) * s, y - 12 * s);
    c.strokeStyle = "rgba(255,240,210,0.85)"; c.lineWidth = 3 * s; c.stroke();
  }
}
function croissant(c, x, y, s) {
  for (const [dx, r] of [[-22, 9], [-11, 13], [0, 15], [11, 13], [22, 9]]) {
    circ(c, x + dx * s, y + Math.abs(dx) * 0.28 * s, r * s, "#e8a24d");
  }
  for (const dx of [-11, 0, 11]) {
    c.beginPath(); c.arc(x + dx * s, y, 10 * s, -1.2, 1.2);
    c.strokeStyle = "rgba(150,90,25,0.7)"; c.lineWidth = 2.4 * s; c.stroke();
  }
}
function cupcake(c, x, y, s, frosting, cherry) {
  poly(c, [[x - 17 * s, y], [x + 17 * s, y], [x + 12 * s, y + 26 * s], [x - 12 * s, y + 26 * s]], "#d96b8a");
  for (const dx of [-9, -3, 3, 9]) line(c, x + dx * s, y + 3 * s, x + dx * 0.8 * s, y + 23 * s, "rgba(140,40,70,0.55)", 2.2 * s);
  circ(c, x - 11 * s, y - 4 * s, 10 * s, frosting);
  circ(c, x + 11 * s, y - 4 * s, 10 * s, frosting);
  circ(c, x, y - 13 * s, 12 * s, frosting);
  circ(c, x, y - 22 * s, 8 * s, frosting);
  if (cherry) {
    circ(c, x, y - 31 * s, 6.5 * s, "#d90429");
    circ(c, x - 2 * s, y - 33 * s, 2 * s, "rgba(255,255,255,0.9)");
    c.beginPath(); c.moveTo(x, y - 36 * s);
    c.quadraticCurveTo(x + 6 * s, y - 44 * s, x + 11 * s, y - 42 * s);
    c.strokeStyle = "#4a7c2f"; c.lineWidth = 2.4 * s; c.stroke();
  }
}
function paintBakery(c, ch) {
  c.fillStyle = grad(c, 0, 0, 0, H, [[0, "#ffe9d2"], [0.6, "#ffd9b8"], [1, "#f7c491"]]);
  c.fillRect(0, 0, W, H);
  /* wall tiles */
  c.strokeStyle = "rgba(190,130,80,0.28)"; c.lineWidth = 1.6;
  for (let x = 0; x <= W; x += 56) line(c, x, 0, x, 330, "rgba(190,130,80,0.28)", 1.6);
  for (let y = 0; y <= 330; y += 46) line(c, 0, y, W, y, "rgba(190,130,80,0.28)", 1.6);
  /* awning */
  for (let i = 0; i < 10; i++) {
    poly(c, [[i * 56, 0], [i * 56 + 56, 0], [i * 56 + 48, 52], [i * 56 + 8, 52]],
      i % 2 ? "#fff4e0" : "#d94f5c");
    c.beginPath(); c.arc(i * 56 + 28, 52, 20, 0, Math.PI);
    c.fillStyle = i % 2 ? "#fff4e0" : "#d94f5c"; c.fill();
  }
  line(c, 0, 66, W, 66, "rgba(150,70,40,0.5)", 3);
  /* hanging sign; wheat sheaf becomes a cupcake sign (diff 1) */
  line(c, 464, 66, 464, 92, "#8a5a30", 3); line(c, 528, 66, 528, 92, "#8a5a30", 3);
  rr(c, 446, 92, 100, 76, 12); c.fillStyle = "#5d3a1e"; c.fill();
  c.strokeStyle = "#e8b96b"; c.lineWidth = 3; rr(c, 446, 92, 100, 76, 12); c.stroke();
  if (ch) {
    cupcake(c, 496, 132, 0.95, "#fff1f6", true);
  } else {
    for (const dx of [-16, 0, 16]) {
      c.beginPath(); c.moveTo(496 + dx * 0.4, 156);
      c.quadraticCurveTo(496 + dx, 128, 496 + dx, 104);
      c.strokeStyle = "#e8b96b"; c.lineWidth = 3.4; c.stroke();
      for (let i = 0; i < 4; i++) {
        ell(c, 496 + dx - 6, 112 + i * 11, 6, 3.6, "#f2cd85", -0.7);
        ell(c, 496 + dx + 6, 112 + i * 11, 6, 3.6, "#f2cd85", 0.7);
      }
    }
  }
  /* clock; hands move when changed (diff 2) */
  circ(c, 84, 122, 40, "#fffaf0");
  c.beginPath(); c.arc(84, 122, 40, 0, Math.PI * 2);
  c.strokeStyle = "#8a5a30"; c.lineWidth = 6; c.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    line(c, 84 + Math.cos(a) * 31, 122 + Math.sin(a) * 31,
      84 + Math.cos(a) * 36, 122 + Math.sin(a) * 36, "#8a5a30", i % 3 === 0 ? 4 : 2);
  }
  const hourA = ch ? -Math.PI / 2 + 2.6 : -Math.PI / 2 + 0.9;
  const minA = ch ? -Math.PI / 2 + 5.2 : -Math.PI / 2 + 3.6;
  line(c, 84, 122, 84 + Math.cos(hourA) * 20, 122 + Math.sin(hourA) * 20, "#4a2c14", 5.5);
  line(c, 84, 122, 84 + Math.cos(minA) * 29, 122 + Math.sin(minA) * 29, "#4a2c14", 3.5);
  circ(c, 84, 122, 4.5, "#d94f5c");
  /* shelves */
  const shelf = (y) => {
    rr(c, 30, y, 500, 13, 5); c.fillStyle = "#9c6633"; c.fill();
    rr(c, 30, y, 500, 5, 3); c.fillStyle = "#c08a4a"; c.fill();
    poly(c, [[52, y + 13], [74, y + 13], [52, y + 34]], "#7d4f24");
    poly(c, [[508, y + 13], [486, y + 13], [508, y + 34]], "#7d4f24");
  };
  /* top shelf goods */
  loaf(c, 196, 152, 1, "#d98e3d");
  loaf(c, 272, 154, 0.88, "#c47a2e");
  croissant(c, 330, 158, 1);
  /* pretzel; salt dots vanish when changed (diff 3) */
  c.beginPath(); c.arc(408, 148, 24, 0, Math.PI * 2);
  c.strokeStyle = "#b06a28"; c.lineWidth = 13; c.stroke();
  c.beginPath(); c.moveTo(392, 162); c.quadraticCurveTo(408, 132, 424, 162);
  c.strokeStyle = "#b06a28"; c.lineWidth = 11; c.stroke();
  c.beginPath(); c.moveTo(424, 162); c.quadraticCurveTo(408, 132, 392, 162);
  c.stroke();
  if (!ch) {
    for (const [x, y] of [[394, 134], [412, 128], [424, 142], [402, 152], [418, 156], [390, 150]]) {
      circ(c, x, y, 2.6, "#fffaf0");
    }
  }
  shelf(176);
  /* middle shelf: cupcakes, one cherry missing when changed (diff 4) */
  cupcake(c, 96, 238, 1, "#ffb3c9", true);
  cupcake(c, 168, 238, 1, "#bde0fe", true);
  cupcake(c, 240, 238, 1, "#caffbf", !ch);
  /* cake stand with a layer cake; candle count changes (diff 5) */
  ell(c, 372, 262, 58, 10, "#e8e2d4");
  rr(c, 364, 262, 16, 16, 4); c.fillStyle = "#cfc6b2"; c.fill();
  rr(c, 322, 222, 100, 40, 8); c.fillStyle = "#fff1f6"; c.fill();
  rr(c, 322, 222, 100, 15, 8); c.fillStyle = "#ff8fab"; c.fill();
  for (let i = 0; i < 6; i++) circ(c, 334 + i * 17, 240, 4.6, "#ff8fab");
  rr(c, 338, 196, 68, 28, 8); c.fillStyle = "#fff8ec"; c.fill();
  rr(c, 338, 196, 68, 12, 8); c.fillStyle = "#ffd6a5"; c.fill();
  const candles = ch ? [356, 388] : [350, 372, 394];
  for (const x of candles) {
    rr(c, x - 3.5, 172, 7, 24, 3); c.fillStyle = "#4cc9f0"; c.fill();
    ell(c, x, 164, 4.6, 8, "#ffb84d");
    ell(c, x, 166, 2.2, 4.2, "#fff3cf");
  }
  /* jam jars right of the cake */
  for (const [x, col] of [[470, "#e63946"], [512, "#f4a261"]]) {
    rr(c, x - 16, 228, 32, 40, 8); c.fillStyle = "rgba(255,255,255,0.4)"; c.fill();
    rr(c, x - 13, 240, 26, 25, 6); c.fillStyle = col; c.fill();
    rr(c, x - 14, 220, 28, 10, 4); c.fillStyle = "#8a5a30"; c.fill();
    circ(c, x, 252, 6, "rgba(255,250,240,0.9)");
  }
  shelf(278);
  /* counter */
  rr(c, 0, 340, W, 80, 0); c.fillStyle = "#7d4f24"; c.fill();
  rr(c, 0, 332, W, 14, 5); c.fillStyle = "#a8743c"; c.fill();
  for (let i = 0; i < 7; i++) {
    rr(c, 26 + i * 76, 358, 56, 44, 6);
    c.strokeStyle = "rgba(60,35,12,0.55)"; c.lineWidth = 3; c.stroke();
  }
  /* glass dome with tarts; one tart missing when changed (diff 6) */
  ell(c, 140, 332, 86, 12, "#e8e2d4");
  const tarts = ch ? [104, 176] : [104, 140, 176];
  for (const x of tarts) {
    poly(c, [[x - 17, 330], [x + 17, 330], [x + 13, 314], [x - 13, 314]], "#d98e3d");
    ell(c, x, 314, 14, 6, "#fff1f6");
    circ(c, x - 5, 310, 4.4, "#e63946"); circ(c, x + 5, 311, 4.4, "#4361ee");
  }
  c.beginPath(); c.arc(140, 332, 80, Math.PI, 0); c.closePath();
  c.fillStyle = "rgba(200,235,255,0.20)"; c.fill();
  c.strokeStyle = "rgba(160,200,220,0.85)"; c.lineWidth = 3; c.stroke();
  circ(c, 140, 246, 8, "#c9b896");
  c.beginPath(); c.moveTo(92, 300); c.quadraticCurveTo(104, 268, 128, 258);
  c.strokeStyle = "rgba(255,255,255,0.85)"; c.lineWidth = 5; c.stroke();
  /* price tags on the counter */
  for (const x of [286, 356, 426]) {
    rr(c, x, 306, 52, 30, 5); c.fillStyle = "#fffaf0"; c.fill();
    c.strokeStyle = "#c9a86a"; c.lineWidth = 2; rr(c, x, 306, 52, 30, 5); c.stroke();
    line(c, x + 9, 317, x + 43, 317, "#b08954", 3.4);
    line(c, x + 14, 327, x + 38, 327, "#d8bc8a", 3);
  }
  /* cat asleep on the counter; its bow appears when changed (diff 7) */
  cat(c, 492, 318, 0.92, "#8d99ae", null);
  if (ch) {
    poly(c, [[508, 288], [524, 278], [526, 296]], "#ff6b8a");
    poly(c, [[508, 288], [494, 276], [490, 294]], "#ff6b8a");
    circ(c, 508, 288, 5, "#e64980");
  }
  /* chalk menu board left */
  rr(c, 36, 292, 74, 44, 6); c.fillStyle = "#33413a"; c.fill();
  c.strokeStyle = "#8a5a30"; c.lineWidth = 4; rr(c, 36, 292, 74, 44, 6); c.stroke();
  for (let i = 0; i < 3; i++) line(c, 48, 306 + i * 11, 98 - i * 12, 306 + i * 11, "rgba(255,250,235,0.85)", 3.4);
}

/* ---------------- Scene 4: Mountain Station ---------------- */
function pine(c, x, baseY, s, col) {
  rr(c, x - 4 * s, baseY - 26 * s, 8 * s, 26 * s, 3 * s);
  c.fillStyle = "#5d3a1e"; c.fill();
  for (let i = 0; i < 3; i++) {
    const wdt = (46 - i * 11) * s, top = baseY - (58 + i * 34) * s;
    poly(c, [[x - wdt / 2, top + 40 * s], [x + wdt / 2, top + 40 * s], [x, top]], col);
  }
}
function paintStation(c, ch) {
  c.fillStyle = grad(c, 0, 0, 0, H, [[0, "#aee2ff"], [0.5, "#d8f0ff"], [1, "#fdf3d8"]]);
  c.fillRect(0, 0, W, H);
  /* sun; rays appear when changed (diff 1) */
  if (ch) {
    c.strokeStyle = "rgba(255,170,40,0.85)"; c.lineWidth = 5; c.lineCap = "round";
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + 0.3;
      line(c, 76 + Math.cos(a) * 44, 66 + Math.sin(a) * 44,
        76 + Math.cos(a) * 60, 66 + Math.sin(a) * 60, "rgba(255,170,40,0.85)", 5);
    }
  }
  glowDot(c, 76, 66, 34, "rgba(255,220,130,0.0)", "rgba(255,200,80,0.55)");
  circ(c, 76, 66, 34, "#ffd76b");
  circ(c, 66, 58, 4, "#5d4510"); circ(c, 86, 58, 4, "#5d4510");
  c.beginPath(); c.arc(76, 68, 13, 0.25, Math.PI - 0.25);
  c.strokeStyle = "#5d4510"; c.lineWidth = 3.4; c.stroke();
  circ(c, 58, 70, 6, "rgba(255,150,110,0.65)"); circ(c, 94, 70, 6, "rgba(255,150,110,0.65)");
  /* clouds; one cloud gains a rain shower when changed (diff 2) */
  const cloud = (x, y, s) => {
    ell(c, x, y, 42 * s, 19 * s, "#ffffff");
    circ(c, x - 24 * s, y - 8 * s, 19 * s, "#ffffff");
    circ(c, x + 4 * s, y - 15 * s, 24 * s, "#ffffff");
    circ(c, x + 28 * s, y - 7 * s, 17 * s, "#ffffff");
  };
  cloud(238, 62, 1);
  cloud(452, 48, 0.85);
  cloud(356, 104, 0.7);
  if (ch) {
    c.strokeStyle = "rgba(70,140,220,0.85)"; c.lineWidth = 3.4; c.lineCap = "round";
    for (const dx of [-34, -17, 0, 17, 34]) {
      line(c, 452 + dx, 74, 452 + dx - 7, 96, "rgba(70,140,220,0.85)", 3.4);
      line(c, 452 + dx - 4, 104, 452 + dx - 11, 124, "rgba(70,140,220,0.7)", 3.4);
    }
  }
  /* birds; one extra bird when changed (diff 3) */
  const bird = (x, y, s) => {
    c.beginPath(); c.moveTo(x - 13 * s, y);
    c.quadraticCurveTo(x - 5 * s, y - 9 * s, x, y);
    c.quadraticCurveTo(x + 5 * s, y - 9 * s, x + 13 * s, y);
    c.strokeStyle = "#33506e"; c.lineWidth = 3 * s; c.lineCap = "round"; c.stroke();
  };
  bird(168, 112, 1); bird(214, 92, 0.8); bird(498, 128, 0.9);
  if (ch) bird(282, 140, 0.95);
  /* mountains with snow caps */
  poly(c, [[-20, 300], [120, 128], [260, 300]], "#7d9cc4");
  poly(c, [[92, 164], [120, 128], [150, 166], [134, 158], [120, 172], [106, 156]], "#ffffff");
  poly(c, [[170, 302], [330, 104], [500, 302]], "#6488b8");
  poly(c, [[296, 146], [330, 104], [366, 148], [346, 138], [330, 156], [314, 136]], "#ffffff");
  poly(c, [[400, 302], [510, 168], [590, 302]], "#87a9cf");
  poly(c, [[488, 196], [510, 168], [533, 198], [519, 190], [508, 202], [498, 188]], "#ffffff");
  /* meadow */
  c.beginPath(); c.moveTo(0, 300);
  c.bezierCurveTo(160, 282, 380, 306, 560, 292);
  c.lineTo(560, 420); c.lineTo(0, 420); c.closePath();
  c.fillStyle = grad(c, 0, 290, 0, 420, [[0, "#8fd07a"], [1, "#57a047"]]); c.fill();
  speck(c, 55, 90, 0, 306, W, 360, 1.4, 3, ["#fff3f8", "#ffe66d", "#ffb3c9", "rgba(255,255,255,0.9)"]);
  pine(c, 36, 322, 1.05, "#2d6a4f");
  pine(c, 84, 330, 0.8, "#35835f");
  pine(c, 522, 324, 1.1, "#2d6a4f");
  pine(c, 474, 332, 0.75, "#35835f");
  /* station house */
  rr(c, 196, 216, 150, 92, 6); c.fillStyle = "#fdf6e3"; c.fill();
  poly(c, [[182, 220], [271, 168], [360, 220]], "#c75146");
  poly(c, [[182, 220], [271, 168], [360, 220], [344, 220], [271, 180], [198, 220]], "#a83e35");
  rr(c, 252, 256, 38, 52, 14); c.fillStyle = "#7a4a22"; c.fill();
  circ(c, 282, 284, 3.6, "#ffd76b");
  for (const x of [214, 306]) {
    rr(c, x, 238, 30, 34, 5); c.fillStyle = "#bfe6f5"; c.fill();
    c.strokeStyle = "#8a5a30"; c.lineWidth = 3.4; rr(c, x, 238, 30, 34, 5); c.stroke();
    line(c, x + 15, 238, x + 15, 272, "#8a5a30", 3);
    rr(c, x - 4, 272, 38, 9, 4); c.fillStyle = "#d94f5c"; c.fill();
    for (let i = 0; i < 4; i++) circ(c, x + 3 + i * 9, 270, 4.4, i % 2 ? "#ffd76b" : "#ff8fab");
  }
  /* station sign; arrow flips direction when changed (diff 4) */
  rr(c, 216, 192, 110, 30, 8); c.fillStyle = "#33506e"; c.fill();
  c.strokeStyle = "#fdf6e3"; c.lineWidth = 2.6; rr(c, 216, 192, 110, 30, 8); c.stroke();
  c.fillStyle = "#fdf6e3"; c.font = "800 16px Georgia, serif";
  c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText("PINE GAP", 252, 208);
  const ax = 308, ay = 207, dir = ch ? -1 : 1;
  poly(c, [[ax - 8 * dir, ay - 4], [ax + 4 * dir, ay - 4], [ax + 4 * dir, ay - 9],
    [ax + 13 * dir, ay], [ax + 4 * dir, ay + 9], [ax + 4 * dir, ay + 4], [ax - 8 * dir, ay + 4]], "#ffd76b");
  /* signal post; lamp colour flips green -> red (diff 5) */
  line(c, 402, 338, 402, 240, "#4a4a55", 7);
  rr(c, 386, 206, 32, 58, 9); c.fillStyle = "#2e2e38"; c.fill();
  circ(c, 402, 222, 9, ch ? "#ff4757" : "#5a2a30");
  circ(c, 402, 246, 9, ch ? "#1e4634" : "#2ed573");
  if (ch) glowDot(c, 402, 222, 10, "rgba(255,90,100,0.0)", "rgba(255,71,87,0.6)");
  else glowDot(c, 402, 246, 10, "rgba(80,255,170,0.0)", "rgba(46,213,115,0.55)");
  /* tracks */
  c.fillStyle = "#9b8b74"; c.fillRect(0, 362, W, 34);
  speck(c, 71, 90, 0, 364, W, 394, 1.2, 2.8, ["rgba(90,75,55,0.6)", "rgba(220,205,180,0.8)"]);
  for (let x = 6; x < W; x += 34) {
    rr(c, x, 372, 22, 9, 3); c.fillStyle = "#6b4a2a"; c.fill();
  }
  line(c, 0, 370, W, 370, "#c8ccd4", 4.5);
  line(c, 0, 384, W, 384, "#c8ccd4", 4.5);
  /* little train; carriage window count changes (diff 6) and smoke puffs (diff 7) */
  const wheel = (x, y, r) => {
    circ(c, x, y, r, "#2e2e38"); circ(c, x, y, r * 0.45, "#c8ccd4");
  };
  /* carriage */
  rr(c, 356, 296, 128, 58, 10); c.fillStyle = "#2a9d8f"; c.fill();
  rr(c, 356, 296, 128, 15, 8); c.fillStyle = "#1f7a6e"; c.fill();
  const wins = ch ? [376, 414, 452] : [372, 402, 432, 462];
  for (const x of wins) {
    rr(c, x - 11, 320, 22, 24, 6); c.fillStyle = "#dff6ff"; c.fill();
    c.strokeStyle = "#17685c"; c.lineWidth = 2.6; rr(c, x - 11, 320, 22, 24, 6); c.stroke();
  }
  wheel(384, 360, 13); wheel(456, 360, 13);
  line(c, 356, 338, 338, 338, "#4a4a55", 6);
  /* locomotive */
  rr(c, 196, 308, 142, 46, 10); c.fillStyle = "#e63946"; c.fill();
  rr(c, 196, 308, 142, 13, 7); c.fillStyle = "#c22633"; c.fill();
  rr(c, 288, 262, 52, 52, 8); c.fillStyle = "#c22633"; c.fill();
  rr(c, 282, 252, 64, 13, 6); c.fillStyle = "#8f1d29"; c.fill();
  rr(c, 300, 274, 30, 28, 6); c.fillStyle = "#dff6ff"; c.fill();
  circ(c, 315, 290, 8, "#f2c094");
  poly(c, [[307, 282], [323, 282], [320, 272], [310, 272]], "#33506e");
  rr(c, 212, 278, 22, 32, 5); c.fillStyle = "#2e2e38"; c.fill();
  rr(c, 206, 268, 34, 12, 5); c.fillStyle = "#2e2e38"; c.fill();
  circ(c, 262, 296, 13, "#ffd76b");
  c.beginPath(); c.arc(262, 296, 13, 0, Math.PI * 2);
  c.strokeStyle = "#c9962e"; c.lineWidth = 3.4; c.stroke();
  star(c, 262, 296, 7.5, "#c9962e");
  poly(c, [[196, 354], [168, 368], [196, 368]], "#8f1d29");
  wheel(228, 360, 15); wheel(282, 360, 15); wheel(322, 362, 12);
  circ(c, 196, 330, 9, "#ffe66d");
  glowDot(c, 196, 330, 9, "rgba(255,230,140,0.0)", "rgba(255,220,110,0.55)");
  /* smoke: three puffs, or five when changed */
  const puffs = ch
    ? [[223, 248, 13], [206, 226, 17], [184, 204, 21], [156, 186, 25], [124, 172, 28]]
    : [[223, 248, 13], [204, 224, 18], [178, 202, 23]];
  for (const [x, y, r] of puffs) {
    circ(c, x, y, r, "rgba(255,255,255,0.92)");
    circ(c, x + r * 0.55, y + r * 0.25, r * 0.7, "rgba(240,246,252,0.92)");
  }
  /* suitcases on the platform */
  rr(c, 104, 330, 52, 36, 8); c.fillStyle = "#4361ee"; c.fill();
  line(c, 104, 348, 156, 348, "#2b3f9e", 5);
  rr(c, 120, 318, 20, 13, 6); c.strokeStyle = "#2b3f9e"; c.lineWidth = 4; c.stroke();
  rr(c, 112, 300, 40, 30, 8); c.fillStyle = "#f4a261"; c.fill();
  line(c, 112, 315, 152, 315, "#c97a3d", 4.5);
  star(c, 132, 315, 7, "#fff3e0");
}

const SCENES = [
  {
    id: "market", name: "Night Market", sub: "lanterns & stalls",
    paint: paintMarket,
    diffs: [
      { x: 492, y: 58, r: 40, label: "The moon turned into a crescent" },
      { x: 400, y: 199, r: 30, label: "A rooftop window went dark" },
      { x: 140, y: 118, r: 34, label: "One string-light bulb is missing" },
      { x: 282, y: 158, r: 48, label: "The middle lantern changed colour" },
      { x: 147, y: 296, r: 32, label: "A jam jar lost its lid" },
      { x: 280, y: 264, r: 38, label: "The hanging sign's star became a moon" },
      { x: 338, y: 264, r: 36, label: "The top balloon floated away" },
    ],
  },
  {
    id: "reef", name: "Aquarium Reef", sub: "turtle & treasure",
    paint: paintReef,
    diffs: [
      { x: 70, y: 318, r: 52, label: "The left coral turned purple" },
      { x: 330, y: 388, r: 34, label: "The starfish turned teal" },
      { x: 284, y: 322, r: 52, label: "The treasure chest opened" },
      { x: 408, y: 143, r: 40, label: "A star appeared on the turtle's shell" },
      { x: 238, y: 150, r: 42, label: "The yellow fish lost its stripes" },
      { x: 356, y: 96, r: 34, label: "A big bubble appeared" },
      { x: 64, y: 84, r: 48, label: "The jellyfish turned blue" },
    ],
  },
  {
    id: "bakery", name: "Bakery Window", sub: "cakes & croissants",
    paint: paintBakery,
    diffs: [
      { x: 496, y: 130, r: 52, label: "The shop sign changed its picture" },
      { x: 84, y: 122, r: 48, label: "The clock shows a different time" },
      { x: 408, y: 148, r: 42, label: "The pretzel lost its salt" },
      { x: 240, y: 212, r: 36, label: "A cupcake lost its cherry" },
      { x: 372, y: 178, r: 46, label: "One birthday candle is missing" },
      { x: 140, y: 318, r: 44, label: "A tart vanished from under the dome" },
      { x: 508, y: 288, r: 36, label: "The cat gained a pink bow" },
    ],
  },
  {
    id: "station", name: "Mountain Station", sub: "the little train",
    paint: paintStation,
    diffs: [
      { x: 76, y: 66, r: 62, label: "The sun grew rays" },
      { x: 452, y: 92, r: 56, label: "A cloud started raining" },
      { x: 282, y: 140, r: 34, label: "An extra bird joined the sky" },
      { x: 306, y: 207, r: 34, label: "The sign's arrow flipped" },
      { x: 402, y: 234, r: 40, label: "The signal turned red" },
      { x: 420, y: 332, r: 56, label: "The carriage has fewer windows" },
      { x: 162, y: 198, r: 62, label: "The train puffed extra smoke" },
    ],
  },
];
