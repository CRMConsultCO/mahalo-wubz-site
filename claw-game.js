// Mahalo Wubz — claw machine game (canvas, no libraries).
//
// How it plays: insert a coin, steer the claw with ◀ ▶ (or drag on the
// glass) before the timer runs out, then DROP. The claw comes down until
// it touches a prize or the floor, closes, and lifts. Whether it holds on
// depends on how centered you were, how big the prize is, whether
// something is sitting on top of it, and a little luck (every so often
// the machine gives you a "strong claw"). Prizes can slip mid-carry and
// knock the pile around; anything that lands in the chute — even by
// accident — is yours. Wins go on the prize shelf under the machine and
// are remembered on this device.
//
// EDIT PRIZES HERE: name, image file, and size (radius in game pixels).
// The gold capsule is the rare one; winning it gives the logo sticker.

(function () {
  "use strict";

  var canvas = document.getElementById("clawCanvas");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");

  var PRIZES = {
    heart:      { name: "Heart sticker",      file: "assets/stickers/heart.svg",      r: 17 },
    star:       { name: "Star sticker",       file: "assets/stickers/star.svg",       r: 17 },
    mushroom:   { name: "Mushroom sticker",   file: "assets/stickers/mushroom.svg",   r: 18 },
    bow:        { name: "Bow sticker",        file: "assets/stickers/bow.svg",        r: 16 },
    strawberry: { name: "Strawberry sticker", file: "assets/stickers/strawberry.svg", r: 16 },
    cloud:      { name: "Cloud sticker",      file: "assets/stickers/cloud.svg",      r: 20 },
    logo:       { name: "Mahalo Wubz logo sticker (RARE)", file: "assets/logo-wordmark.png", r: 15, rare: true }
  };
  var COMMON = ["heart", "star", "mushroom", "bow", "strawberry", "cloud"];

  var START_CREDITS = 5;
  var AIM_TIME = 15;            // seconds to line up each shot
  var STRONG_CLAW_ODDS = 0.18;  // chance any grab is a guaranteed hold

  // ---------- layout (game pixels; the canvas scales to fit) ----------
  var W = 360, H = 470;
  var GX0 = 12, GX1 = 348, GY0 = 56, GY1 = 404;   // glass box
  var WALL_L = GX0 + 5, WALL_R = GX1 - 5;
  var FLOOR_Y = 392;
  var LIP_X = 90, LIP_TOP = FLOOR_Y - 62;          // chute guard
  var RAIL_Y = 70;
  var HOME_X = 52, HOME_HEAD_Y = 100;
  var MIN_X = 46, MAX_X = WALL_R - 24;
  var G = 1500;

  var C = {
    ink: "#2c0a2a", pink: "#ff6fb5", pinkDeep: "#ff2f92", lilac: "#c38bff",
    mint: "#2bbd84", yellow: "#ffcf4d", pPink: "#ffd6ec", pLilac: "#e3d4ff",
    pMint: "#d3fff0", card: "#fffaff"
  };
  var FONT = "Quicksand, -apple-system, Segoe UI, Roboto, sans-serif";

  // ---------- state ----------
  var bodies = [], particles = [];
  var claw = { x: HOME_X, vx: 0, headY: HOME_HEAD_Y, open: 0.25, theta: 0, omega: 0, held: null, holdDX: 0, nudged: false };
  var state = "idle", stateT = 0, aimLeft = AIM_TIME;
  var credits = START_CREDITS, wins = 0, roundsSinceRare = 0;
  var holdDir = 0, dragX = null;
  var round = null, lastReleased = null;
  var msg = "", msgT = 0, flash = 0, tickT = 0;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var imgs = {};
  Object.keys(PRIZES).forEach(function (k) {
    var im = new Image();
    im.src = PRIZES[k].file;
    imgs[k] = im;
  });

  // ---------- helpers ----------
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  function say(text, secs) { msg = text; msgT = secs || 2.2; }
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function live(text) {
    var el = document.getElementById("clawLive");
    if (el) el.textContent = text;
  }

  // ---------- sound (tiny synth blips; toggle under the machine) ----------
  var actx = null, soundOn = true;
  try { soundOn = localStorage.getItem("mw-claw-sound") !== "off"; } catch (e) {}
  function tone(f, d, type, vol, slideTo, delay) {
    if (!soundOn) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var t = actx.currentTime + (delay || 0);
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = type || "square";
      o.frequency.setValueAtTime(f, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + d);
      g.gain.setValueAtTime(vol || 0.035, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(actx.destination);
      o.start(t); o.stop(t + d + 0.02);
    } catch (e) {}
  }
  var sfx = {
    coin: function () { tone(988, 0.08, "square", 0.04); tone(1319, 0.18, "square", 0.04, null, 0.08); },
    tick: function () { tone(220, 0.03, "triangle", 0.025); },
    drop: function () { tone(600, 0.5, "triangle", 0.04, 200); },
    grab: function () { tone(140, 0.08, "square", 0.05); },
    whiff: function () { tone(300, 0.25, "sawtooth", 0.025, 150); },
    slip: function () { tone(500, 0.45, "sawtooth", 0.03, 110); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.16, "square", 0.04, null, i * 0.09); }); },
    rare: function () { [523, 659, 784, 1047, 1319, 1568].forEach(function (f, i) { tone(f, 0.2, "square", 0.045, null, i * 0.08); }); }
  };

  // ---------- prizes / physics ----------
  function makeBody(type, x, y) {
    return { type: type, x: x, y: y, vx: rand(-30, 30), vy: 0, r: PRIZES[type].r, a: rand(0, 6.28), av: 0, held: false, gone: false };
  }

  function seedPile() {
    bodies = [];
    // the rare capsule goes in first so it tends to end up buried
    bodies.push(makeBody("logo", rand(160, 300), FLOOR_Y - 30));
    for (var i = 0; i < 18; i++) {
      bodies.push(makeBody(COMMON[i % COMMON.length], rand(LIP_X + 28, WALL_R - 22), FLOOR_Y - 70 - i * 24));
    }
    for (var s = 0; s < 900; s++) physics(1 / 240, true);
  }

  function restock() {
    if (bodies.length >= 13) return;
    var hasRare = bodies.some(function (b) { return b.type === "logo"; });
    var n = 16 - bodies.length;
    for (var i = 0; i < n; i++) {
      var type = (!hasRare && roundsSinceRare >= 3 && i === 0) ? "logo" : pick(COMMON);
      if (type === "logo") { hasRare = true; roundsSinceRare = 0; }
      bodies.push(makeBody(type, rand(LIP_X + 40, WALL_R - 30), GY0 + 10 - i * 34));
    }
    say("RESTOCKED ♡", 1.6);
  }

  function collide(a, b) {
    var dx = b.x - a.x, dy = b.y - a.y, rsum = a.r + b.r;
    var d2 = dx * dx + dy * dy;
    if (d2 >= rsum * rsum || d2 === 0) return;
    var ia = a.held ? 0 : 1, ib = b.held ? 0 : 1;
    if (ia + ib === 0) return;
    var d = Math.sqrt(d2), nx = dx / d, ny = dy / d, over = rsum - d;
    var sa = ia / (ia + ib), sb = ib / (ia + ib);
    a.x -= nx * over * sa; a.y -= ny * over * sa;
    b.x += nx * over * sb; b.y += ny * over * sb;
    var rvx = b.vx - a.vx, rvy = b.vy - a.vy;
    var vn = rvx * nx + rvy * ny;
    if (vn < 0) {
      var jn = -1.15 * vn / (ia + ib);
      a.vx -= jn * nx * ia; a.vy -= jn * ny * ia;
      b.vx += jn * nx * ib; b.vy += jn * ny * ib;
      var tx = -ny, ty = nx, vt = rvx * tx + rvy * ty;
      var jt = vt * 0.1 / (ia + ib);
      a.vx += jt * tx * ia; a.vy += jt * ty * ia;
      b.vx -= jt * tx * ib; b.vy -= jt * ty * ib;
      a.av += vt * 0.012 * ia; b.av -= vt * 0.012 * ib;
    }
  }

  function bounds(b) {
    if (b.x - b.r < WALL_L) { b.x = WALL_L + b.r; if (b.vx < 0) b.vx *= -0.3; }
    if (b.x + b.r > WALL_R) { b.x = WALL_R - b.r; if (b.vx > 0) b.vx *= -0.3; }
    if (b.x >= LIP_X && b.y + b.r > FLOOR_Y) {
      b.y = FLOOR_Y - b.r;
      if (b.vy > 0) b.vy *= -0.18;
      b.vx *= 0.95;
      b.av = b.av * 0.85 + (b.vx / b.r) * 0.15;
    }
    // chute guard: a vertical wall at LIP_X from LIP_TOP down to the floor
    var cy = clamp(b.y, LIP_TOP, FLOOR_Y);
    var dx = b.x - LIP_X, dy = b.y - cy, d2 = dx * dx + dy * dy;
    if (d2 < b.r * b.r) {
      var d = Math.sqrt(d2), nx = 1, ny = 0;
      if (d > 0.0001) { nx = dx / d; ny = dy / d; }
      b.x = LIP_X + nx * b.r; b.y = cy + ny * b.r;
      var vn = b.vx * nx + b.vy * ny;
      if (vn < 0) { b.vx -= 1.3 * vn * nx; b.vy -= 1.3 * vn * ny; }
    }
  }

  function physics(dt, silent) {
    var i, j, b;
    for (i = 0; i < bodies.length; i++) {
      b = bodies[i];
      if (b.held) continue;
      b.vy += G * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.av * dt;
      b.av *= 0.995;
    }
    for (var it = 0; it < 3; it++) {
      for (i = 0; i < bodies.length; i++) {
        for (j = i + 1; j < bodies.length; j++) collide(bodies[i], bodies[j]);
        if (!bodies[i].held) bounds(bodies[i]);
      }
    }
    for (i = 0; i < bodies.length; i++) {
      b = bodies[i];
      if (b.y > FLOOR_Y + 60) {
        b.gone = true;
        if (!silent) onCapture(b);
      }
    }
    if (bodies.some(function (x) { return x.gone; })) {
      bodies = bodies.filter(function (x) { return !x.gone; });
    }
  }

  // ---------- claw geometry ----------
  function head() {
    var L = Math.max(10, claw.headY - RAIL_Y);
    return { x: claw.x + Math.sin(claw.theta) * L, y: RAIL_Y + Math.cos(claw.theta) * L };
  }
  function tip() {
    var h = head();
    return { x: h.x, y: h.y + 34 - claw.open * 6 };
  }

  // ---------- game flow ----------
  function setState(s) { state = s; stateT = 0; }

  function startRound() {
    if (credits <= 0) { say("OUT OF COINS", 2); return false; }
    credits--;
    aimLeft = AIM_TIME;
    setState("aim");
    sfx.coin();
    say("GO! LINE IT UP", 1.6);
    updateCoinBtn();
    return true;
  }

  function drop() {
    if (state === "idle" && !startRound()) return;
    if (state !== "aim") return;
    holdDir = 0; dragX = null;
    claw.nudged = false;
    setState("descend");
    sfx.drop();
  }

  function decideGrab() {
    var t = tip(), best = null, bestScore = 1e9;
    bodies.forEach(function (b) {
      var hx = Math.abs(b.x - t.x), vy = b.y - t.y;
      if (hx < b.r + 10 && vy > -6 && vy < b.r + 16) {
        var score = hx + Math.abs(vy - b.r) * 0.5;
        if (score < bestScore) { bestScore = score; best = b; }
      }
    });
    round = { t: 0, slipAt: Infinity, body: best };
    if (!best) { say(pick(["WHIFF!", "NOTHING…", "AIR BALL"]), 2); sfx.whiff(); live("Missed — the claw came up empty."); return; }

    var align = 1 - clamp(Math.abs(best.x - t.x) / (best.r + 10), 0, 1);
    var s = 0.18 + 0.62 * align;
    if (best.r <= 16) s += 0.08;
    if (best.r >= 20) s -= 0.1;
    if (PRIZES[best.type].rare) s *= 0.8;
    var buried = bodies.some(function (c) {
      return c !== best && c.y < best.y - 4 && Math.abs(c.x - best.x) < (c.r + best.r) * 0.8 &&
             Math.hypot(c.x - best.x, c.y - best.y) < c.r + best.r + 3;
    });
    if (buried) s -= 0.25;
    var strong = Math.random() < STRONG_CLAW_ODDS;
    if (strong) s = 1;

    if (Math.random() >= clamp(s, 0.05, 1)) round.slipAt = rand(0.12, 1.9);
    best.held = true;
    claw.held = best;
    claw.holdDX = clamp(best.x - t.x, -7, 7);
    sfx.grab();
    say(strong ? "STRONG CLAW!!" : buried ? "IT'S STUCK…" : pick(["GOT ONE…", "OOH…", "HOLD ON…"]), 1.8);
  }

  function slip() {
    var b = claw.held;
    if (!b) return;
    b.held = false;
    b.vx = claw.vx + rand(-70, 70);
    b.vy = -30;
    b.av = rand(-6, 6);
    claw.held = null;
    claw.open = 0.4;
    sfx.slip();
    say(pick(["SO CLOSE!", "IT SLIPPED…", "NOOOO", "ALMOST!"]), 2);
    live("So close — it slipped out of the claw.");
  }

  function onCapture(b) {
    var p = PRIZES[b.type];
    var bonus = b !== lastReleased;
    wins++;
    flash = p.rare ? 3 : 1.6;
    burst(LIP_X / 2 + WALL_L / 2, FLOOR_Y - 10, p.rare ? 70 : 28);
    if (p.rare) { sfx.rare(); say("★ RARE PULL ★", 3.5); }
    else { sfx.win(); say(bonus ? "BONUS DROP! +" + b.type.toUpperCase() : "YOU WON: " + b.type.toUpperCase(), 2.6); }
    if (navigator.vibrate) { try { navigator.vibrate(p.rare ? [60, 40, 60, 40, 120] : 60); } catch (e) {} }
    addToShelf(b.type, true);
    live("You won the " + p.name + "!");
  }

  function update(dt) {
    stateT += dt;
    if (msgT > 0) msgT -= dt;
    if (flash > 0) flash -= dt;

    var prevVx = claw.vx;
    var targetVx = 0;

    if (state === "idle") {
      claw.open += (0.25 - claw.open) * Math.min(1, dt * 6);
      if (msgT <= 0) say(credits > 0 ? "◀ ▶ AIM · DROP TO GRAB" : "INSERT COIN", 99);
    }

    if (state === "aim") {
      aimLeft -= dt;
      if (dragX !== null) targetVx = clamp((dragX - claw.x) * 6, -170, 170);
      else targetVx = holdDir * 150;
      if (Math.abs(targetVx) > 5) {
        tickT -= dt;
        if (tickT <= 0) { sfx.tick(); tickT = 0.14; }
      }
      if (aimLeft <= 0) { aimLeft = 0; say("TIME!", 1.2); drop(); }
    }

    if (state === "descend") {
      claw.open += (1 - claw.open) * Math.min(1, dt * 5);
      claw.headY += 175 * dt;
      var t = tip(), hit = false;
      var floorHere = t.x < LIP_X ? FLOOR_Y + 30 : FLOOR_Y - 2;
      if (t.y >= floorHere) hit = true;
      for (var i = 0; i < bodies.length && !hit; i++) {
        var b = bodies[i], hx = Math.abs(b.x - t.x);
        if (hx < b.r * 0.95) {
          var top = b.y - Math.sqrt(b.r * b.r - hx * hx);
          if (t.y >= top - 1) {
            hit = true;
            if (!claw.nudged) { b.vy += 60; b.vx += (b.x - t.x) * 3; claw.nudged = true; }
          }
        }
      }
      if (hit) setState("close");
    }

    if (state === "close") {
      claw.open += (0 - claw.open) * Math.min(1, dt * 7);
      if (stateT > 0.45) { decideGrab(); setState("lift"); }
    }

    if (state === "lift" || state === "carry") {
      if (round) round.t += dt;
      if (claw.held && round && round.t >= round.slipAt) slip();
    }

    if (state === "lift") {
      claw.headY -= 125 * dt;
      if (claw.headY <= HOME_HEAD_Y) { claw.headY = HOME_HEAD_Y; setState("carry"); }
    }

    if (state === "carry") {
      targetVx = clamp((HOME_X - claw.x) * 4, -150, 150);
      if (Math.abs(claw.x - HOME_X) < 1.5 && Math.abs(claw.vx) < 8 && stateT > 0.3) setState("release");
    }

    if (state === "release") {
      if (stateT < dt * 1.5 && claw.held) {
        lastReleased = claw.held;
        claw.held.held = false;
        claw.held.vx = claw.vx; claw.held.vy = 40;
        claw.held = null;
      }
      claw.open += (1 - claw.open) * Math.min(1, dt * 6);
      if (stateT > 0.9) {
        round = null;
        roundsSinceRare++;
        setState("idle");
        restock();
        if (credits <= 0) say("OUT OF COINS", 2.5);
      }
    }

    // carriage motion with a little inertia, which also swings the claw
    claw.vx += (targetVx - claw.vx) * Math.min(1, dt * 8);
    claw.x = clamp(claw.x + claw.vx * dt, MIN_X, MAX_X);
    if (claw.x === MIN_X || claw.x === MAX_X) claw.vx = 0;
    var accel = (claw.vx - prevVx) / Math.max(dt, 0.001);
    var load = claw.held ? 1.4 : 1;
    claw.omega += (-55 * claw.theta - 2.6 * claw.omega - accel * 0.0011 * load) * dt;
    claw.theta = clamp(claw.theta + claw.omega * dt, -0.45, 0.45);
    if (reduceMotion) { claw.theta *= 0.5; }

    // the held prize rides between the prongs
    if (claw.held) {
      var tp = tip(), hb = claw.held;
      var nx = tp.x + claw.holdDX, ny = tp.y + hb.r * 0.45;
      hb.vx = (nx - hb.x) / Math.max(dt, 0.001);
      hb.vy = (ny - hb.y) / Math.max(dt, 0.001);
      hb.x = nx; hb.y = ny;
      hb.a += claw.omega * dt * 0.5;
    }

    // particles
    for (var k = particles.length - 1; k >= 0; k--) {
      var q = particles[k];
      q.vy += 700 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt; q.life -= dt;
      if (q.life <= 0) particles.splice(k, 1);
    }
  }

  function burst(x, y, n) {
    if (reduceMotion) n = Math.min(n, 10);
    var cols = [C.pink, C.lilac, C.mint, C.yellow, C.pinkDeep];
    for (var i = 0; i < n; i++) {
      particles.push({ x: x, y: y, vx: rand(-160, 200), vy: rand(-520, -200), rot: rand(0, 6), vr: rand(-10, 10),
                       life: rand(0.9, 1.6), size: rand(4, 8), color: cols[i % cols.length] });
    }
  }

  // ---------- drawing ----------
  function drawMarquee(time) {
    rr(4, 4, W - 8, 44, 14);
    ctx.fillStyle = C.ink; ctx.fill();
    var n = 22, speed = flash > 0 ? 18 : 4;
    for (var i = 0; i < n; i++) {
      var x = 16 + i * ((W - 32) / (n - 1));
      var on = (Math.floor(time * speed) + i) % 3 === 0;
      [10, 42].forEach(function (y) {
        ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 6.283);
        ctx.fillStyle = on ? (i % 2 ? C.yellow : C.pink) : "rgba(255,255,255,0.18)";
        ctx.fill();
      });
    }
    ctx.font = "800 14px " + FONT;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    var blink = flash > 0 && Math.floor(time * 8) % 2;
    ctx.fillStyle = blink ? C.pink : C.yellow;
    ctx.fillText(msg, W / 2, 27);
  }

  function drawInterior() {
    // glass box background
    rr(GX0, GY0, GX1 - GX0, GY1 - GY0, 16);
    var g = ctx.createLinearGradient(0, GY0, 0, GY1);
    g.addColorStop(0, C.pLilac); g.addColorStop(1, C.pMint);
    ctx.fillStyle = g; ctx.fill();

    ctx.save();
    rr(GX0, GY0, GX1 - GX0, GY1 - GY0, 16); ctx.clip();

    // back wall polka dots
    ctx.fillStyle = "rgba(255,111,181,0.16)";
    for (var y = GY0 + 22; y < FLOOR_Y - 40; y += 26) {
      for (var x = GX0 + 30 + ((y / 26) % 2) * 13; x < GX1 - 20; x += 26) {
        ctx.beginPath(); ctx.arc(x, y, 3, 0, 6.283); ctx.fill();
      }
    }
    // side walls (fake depth)
    var IN = 26, BACK_FLOOR = FLOOR_Y - 34;
    ctx.fillStyle = "rgba(44,10,42,0.07)";
    ctx.beginPath(); ctx.moveTo(GX0, GY0); ctx.lineTo(GX0 + IN, GY0 + 22); ctx.lineTo(GX0 + IN, BACK_FLOOR); ctx.lineTo(GX0, FLOOR_Y); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(GX1, GY0); ctx.lineTo(GX1 - IN, GY0 + 22); ctx.lineTo(GX1 - IN, BACK_FLOOR); ctx.lineTo(GX1, FLOOR_Y); ctx.closePath(); ctx.fill();
    // floor in perspective
    ctx.fillStyle = C.pPink;
    ctx.beginPath(); ctx.moveTo(GX0 + IN, BACK_FLOOR); ctx.lineTo(GX1 - IN, BACK_FLOOR); ctx.lineTo(GX1, GY1); ctx.lineTo(GX0, GY1); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(44,10,42,0.13)"; ctx.lineWidth = 1.5;
    for (var k = 0; k <= 8; k++) {
      var bx = GX0 + IN + (GX1 - GX0 - IN * 2) * k / 8, fx = GX0 + (GX1 - GX0) * k / 8;
      ctx.beginPath(); ctx.moveTo(bx, BACK_FLOOR); ctx.lineTo(fx, GY1); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(GX0 + IN, BACK_FLOOR); ctx.lineTo(GX1 - IN, BACK_FLOOR); ctx.stroke();

    // chute hole
    ctx.fillStyle = C.ink;
    rr(WALL_L, FLOOR_Y - 2, LIP_X - WALL_L, 40, 6); ctx.fill();
    ctx.restore();

    // rail: a barbed-wire strand
    ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(GX0 + 8, RAIL_Y); ctx.lineTo(GX1 - 8, RAIL_Y); ctx.stroke();
    ctx.lineWidth = 2;
    for (var bxw = GX0 + 20; bxw < GX1 - 12; bxw += 22) {
      ctx.beginPath();
      ctx.moveTo(bxw - 5, RAIL_Y - 5); ctx.lineTo(bxw + 5, RAIL_Y + 5);
      ctx.moveTo(bxw + 5, RAIL_Y - 5); ctx.lineTo(bxw - 5, RAIL_Y + 5);
      ctx.stroke();
    }
  }

  function drawBody(b, time) {
    var p = PRIZES[b.type];
    ctx.save();
    ctx.translate(b.x, b.y);
    if (p.rare) {
      // gold capsule; the logo sticker is inside
      var g = ctx.createRadialGradient(-b.r * 0.35, -b.r * 0.4, 2, 0, 0, b.r);
      g.addColorStop(0, "#fff6c2"); g.addColorStop(0.55, C.yellow); g.addColorStop(1, "#e59a1e");
      ctx.beginPath(); ctx.arc(0, 0, b.r, 0, 6.283);
      ctx.fillStyle = g; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.stroke();
      ctx.rotate(b.a);
      ctx.beginPath(); ctx.moveTo(-b.r, 0); ctx.lineTo(b.r, 0);
      ctx.lineWidth = 2.5; ctx.stroke();
      ctx.rotate(-b.a);
      var tw = 0.5 + 0.5 * Math.sin(time * 6 + b.x);
      ctx.fillStyle = "rgba(255,255,255," + (0.5 + tw * 0.5) + ")";
      star(b.r * 0.55, -b.r * 0.8, 2 + tw * 3);
    } else {
      ctx.rotate(b.a * 0.35);
      var im = imgs[b.type], s = b.r * 2.3;
      if (im && im.complete && im.naturalWidth) ctx.drawImage(im, -s / 2, -s / 2, s, s);
      else { ctx.beginPath(); ctx.arc(0, 0, b.r, 0, 6.283); ctx.fillStyle = C.pink; ctx.fill(); }
    }
    ctx.restore();
  }

  function star(x, y, r) {
    ctx.beginPath();
    for (var i = 0; i < 8; i++) {
      var rad = i % 2 ? r * 0.35 : r, ang = i * Math.PI / 4;
      ctx.lineTo(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad);
    }
    ctx.closePath(); ctx.fill();
  }

  function drawClaw() {
    var h = head();
    // cable + carriage
    ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(claw.x, RAIL_Y); ctx.lineTo(h.x, h.y - 8); ctx.stroke();
    rr(claw.x - 17, RAIL_Y - 10, 34, 18, 6);
    ctx.fillStyle = C.pink; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();

    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(-claw.theta);
    // back prong
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.strokeStyle = C.ink; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, 30 - claw.open * 4); ctx.stroke();
    ctx.strokeStyle = "#d9a531"; ctx.lineWidth = 2.5; ctx.stroke();
    // side prongs
    [-1, 1].forEach(function (s) {
      var a = s * (0.1 + 0.75 * claw.open);
      var px = s * 8, py = 7;
      var x1 = px + Math.sin(a) * 18, y1 = py + Math.cos(a) * 18;
      var a2 = a * 0.3 - s * 0.7;
      var x2 = x1 + Math.sin(a2) * 13, y2 = y1 + Math.cos(a2) * 13;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2);
      ctx.strokeStyle = C.ink; ctx.lineWidth = 8; ctx.stroke();
      ctx.strokeStyle = C.yellow; ctx.lineWidth = 4; ctx.stroke();
    });
    // head
    rr(-15, -10, 30, 20, 8);
    ctx.fillStyle = C.yellow; ctx.fill();
    ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, 6.283);
    ctx.fillStyle = state === "aim" ? C.pinkDeep : C.mint; ctx.fill();
    ctx.restore();
  }

  function drawFront(time) {
    // chute guard (clear plastic with a hazard-stripe top)
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(WALL_L, LIP_TOP, LIP_X - WALL_L, FLOOR_Y - LIP_TOP);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(LIP_X, FLOOR_Y); ctx.lineTo(LIP_X, LIP_TOP); ctx.stroke();
    ctx.save();
    ctx.beginPath(); ctx.rect(WALL_L, LIP_TOP - 6, LIP_X - WALL_L + 2, 8); ctx.clip();
    for (var sx = WALL_L - 10; sx < LIP_X + 10; sx += 10) {
      ctx.fillStyle = (sx / 10) % 2 ? C.pink : C.ink;
      ctx.beginPath(); ctx.moveTo(sx, LIP_TOP + 2); ctx.lineTo(sx + 5, LIP_TOP - 6); ctx.lineTo(sx + 10, LIP_TOP - 6); ctx.lineTo(sx + 5, LIP_TOP + 2); ctx.fill();
    }
    ctx.restore();
    ctx.font = "800 10px " + FONT; ctx.fillStyle = C.ink; ctx.textAlign = "center";
    ctx.fillText("PRIZE", (WALL_L + LIP_X) / 2, LIP_TOP + 18);
    ctx.fillText("▼", (WALL_L + LIP_X) / 2, LIP_TOP + 32);

    // glare
    ctx.save();
    rr(GX0, GY0, GX1 - GX0, GY1 - GY0, 16); ctx.clip();
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.beginPath(); ctx.moveTo(GX1 - 120, GY0); ctx.lineTo(GX1 - 90, GY0); ctx.lineTo(GX1 - 190, GY1); ctx.lineTo(GX1 - 220, GY1); ctx.fill();
    ctx.beginPath(); ctx.moveTo(GX1 - 72, GY0); ctx.lineTo(GX1 - 62, GY0); ctx.lineTo(GX1 - 162, GY1); ctx.lineTo(GX1 - 172, GY1); ctx.fill();
    if (flash > 0 && Math.floor(time * 10) % 2) { ctx.fillStyle = "rgba(255,111,181,0.12)"; ctx.fillRect(GX0, GY0, GX1 - GX0, GY1 - GY0); }
    ctx.restore();
    rr(GX0, GY0, GX1 - GX0, GY1 - GY0, 16);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.stroke();

    // front panel: credits / timer / wins
    rr(4, GY1 + 6, W - 8, H - GY1 - 10, 14);
    ctx.fillStyle = C.ink; ctx.fill();
    var py = GY1 + 6 + (H - GY1 - 10) / 2;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left"; ctx.font = "800 9px " + FONT; ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.fillText("COINS", 18, py - 11);
    for (var c = 0; c < START_CREDITS; c++) {
      ctx.beginPath(); ctx.arc(22 + c * 15, py + 7, 5.5, 0, 6.283);
      ctx.fillStyle = c < credits ? C.yellow : "rgba(255,255,255,0.15)"; ctx.fill();
    }
    ctx.textAlign = "center"; ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.fillText("TIME", W / 2, py - 11);
    ctx.font = "800 18px " + FONT;
    var tt = state === "aim" ? Math.ceil(aimLeft) : "--";
    ctx.fillStyle = state === "aim" && aimLeft < 4 && Math.floor(time * 6) % 2 ? C.pink : C.yellow;
    ctx.fillText(tt, W / 2, py + 7);
    ctx.textAlign = "right"; ctx.font = "800 9px " + FONT; ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.fillText("WON", W - 18, py - 11);
    ctx.font = "800 18px " + FONT; ctx.fillStyle = C.mint;
    ctx.fillText(wins, W - 18, py + 7);
  }

  function drawParticles() {
    particles.forEach(function (q) {
      ctx.save();
      ctx.translate(q.x, q.y); ctx.rotate(q.rot);
      ctx.globalAlpha = Math.min(1, q.life * 2);
      ctx.fillStyle = q.color; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5;
      ctx.fillRect(-q.size / 2, -q.size / 2, q.size, q.size);
      ctx.strokeRect(-q.size / 2, -q.size / 2, q.size, q.size);
      ctx.restore();
    });
  }

  function draw(time) {
    ctx.clearRect(0, 0, W, H);
    drawInterior();
    // aim guide: a faint drop line while aiming
    if (state === "aim") {
      var t = tip();
      ctx.save();
      ctx.setLineDash([4, 6]); ctx.strokeStyle = "rgba(255,47,146,0.45)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(t.x, t.y + 4); ctx.lineTo(t.x, FLOOR_Y); ctx.stroke();
      ctx.restore();
    }
    bodies.forEach(function (b) { if (!b.held) drawBody(b, time); });
    if (claw.held) drawBody(claw.held, time);
    drawClaw();
    drawFront(time);
    drawParticles();
    drawMarquee(time);
  }

  // ---------- prize shelf (remembered on this device) ----------
  var shelfRow = document.getElementById("shelfRow");
  var shelfCount = document.getElementById("shelfCount");
  var shelfEmpty = document.getElementById("shelfEmpty");
  var collection = [];
  try { collection = JSON.parse(localStorage.getItem("mw-claw-prizes") || "[]").filter(function (t) { return PRIZES[t]; }); } catch (e) { collection = []; }

  function addToShelf(type, fresh) {
    if (fresh) {
      collection.push(type);
      try { localStorage.setItem("mw-claw-prizes", JSON.stringify(collection)); } catch (e) {}
    }
    if (!shelfRow) return;
    var p = PRIZES[type];
    var a = document.createElement("a");
    a.className = "shelf-item" + (p.rare ? " is-rare" : "") + (fresh ? " pop-in" : "");
    a.href = p.file;
    a.setAttribute("download", type + "-sticker");
    a.title = p.name + " — tap to download";
    var im = document.createElement("img");
    im.src = p.file; im.alt = p.name;
    a.appendChild(im);
    shelfRow.appendChild(a);
    if (shelfCount) shelfCount.textContent = collection.length;
    if (shelfEmpty) shelfEmpty.hidden = collection.length > 0;
  }
  collection.slice().forEach(function (t) { addToShelf(t, false); });
  if (shelfCount) shelfCount.textContent = collection.length;
  if (shelfEmpty) shelfEmpty.hidden = collection.length > 0;

  // ---------- controls ----------
  var leftBtn = document.getElementById("clawLeft");
  var rightBtn = document.getElementById("clawRight");
  var dropBtn = document.getElementById("clawDrop");
  var coinBtn = document.getElementById("clawCoin");
  var soundBtn = document.getElementById("clawSound");

  function beginMove(dir, btn) {
    if (state === "idle" && !startRound()) return;
    if (state !== "aim") return;
    holdDir = dir; dragX = null;
    if (btn) btn.classList.add("is-held");
  }
  function endMove(btn) {
    holdDir = 0;
    if (btn) btn.classList.remove("is-held");
  }
  [[leftBtn, -1], [rightBtn, 1]].forEach(function (pair) {
    var btn = pair[0], dir = pair[1];
    if (!btn) return;
    btn.addEventListener("pointerdown", function (e) { e.preventDefault(); btn.setPointerCapture && btn.setPointerCapture(e.pointerId); beginMove(dir, btn); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (ev) { btn.addEventListener(ev, function () { endMove(btn); }); });
    btn.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  });
  if (dropBtn) dropBtn.addEventListener("click", drop);

  function canvasX(e) {
    var rect = canvas.getBoundingClientRect();
    return (e.clientX - rect.left) * W / rect.width;
  }
  canvas.addEventListener("pointerdown", function (e) {
    if (state === "idle" && !startRound()) return;
    if (state !== "aim") return;
    canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
    dragX = canvasX(e);
  });
  canvas.addEventListener("pointermove", function (e) { if (dragX !== null && state === "aim") dragX = canvasX(e); });
  ["pointerup", "pointercancel"].forEach(function (ev) { canvas.addEventListener(ev, function () { dragX = null; }); });

  document.addEventListener("keydown", function (e) {
    if (e.target && /input|textarea/i.test(e.target.tagName)) return;
    if (e.key === "ArrowLeft") { e.preventDefault(); if (holdDir !== -1) beginMove(-1, leftBtn); }
    else if (e.key === "ArrowRight") { e.preventDefault(); if (holdDir !== 1) beginMove(1, rightBtn); }
    else if (e.key === " " || e.key === "Enter" || e.key === "ArrowDown") { if (e.target === document.body || e.target === canvas) { e.preventDefault(); drop(); } }
  });
  document.addEventListener("keyup", function (e) {
    if (e.key === "ArrowLeft") endMove(leftBtn);
    if (e.key === "ArrowRight") endMove(rightBtn);
  });

  function updateCoinBtn() {
    if (!coinBtn) return;
    coinBtn.disabled = credits > 0 || state !== "idle";
  }
  if (coinBtn) coinBtn.addEventListener("click", function () {
    if (credits > 0) return;
    credits = START_CREDITS;
    sfx.coin();
    say("COINS IN! ♡", 1.6);
    updateCoinBtn();
  });
  function updateSoundBtn() {
    if (!soundBtn) return;
    soundBtn.textContent = "sound: " + (soundOn ? "on" : "off");
    soundBtn.setAttribute("aria-pressed", soundOn ? "true" : "false");
  }
  if (soundBtn) soundBtn.addEventListener("click", function () {
    soundOn = !soundOn;
    try { localStorage.setItem("mw-claw-sound", soundOn ? "on" : "off"); } catch (e) {}
    updateSoundBtn();
    if (soundOn) sfx.tick();
  });
  updateSoundBtn();

  // ---------- canvas sizing + loop ----------
  function fit() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", fit);
  fit();
  seedPile();

  var last = performance.now(), coinCheck = 0;
  function frame(now) {
    var dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    update(dt);
    for (var i = 0; i < 4; i++) physics(dt / 4, false);
    draw(now / 1000);
    coinCheck += dt;
    if (coinCheck > 0.25) { coinCheck = 0; updateCoinBtn(); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
