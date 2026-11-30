// =====================================================================
//  HANDS-ON MOVES, ATTENTION HIGHLIGHTS AND THE 10-SECOND STEP LIMIT
//  · Chop / slice / grate: drag down. Mix / stir / open a can: draw circles.
//    Season / brush: drag left and right. (Space does one stroke from the keyboard.)
//  · If nothing has been touched for 2 seconds, the thing to use glows and shows the move.
//  · No step lasts longer than 10 seconds: then Chef Cat helps finish it.
// =====================================================================
var gest = null;
function startGesture(e, o) {
  gest = { o: o, lx: e.clientX, ly: e.clientY, top: e.clientY, bottom: e.clientY, armed: true, a: null, sum: 0, dir: 0, run: 0, counted: false, dist: 0 };
}
document.addEventListener("pointermove", function (e) {
  var g = gest; if (!g) return;
  var o = g.o, x = e.clientX, y = e.clientY;
  g.dist += Math.abs(x - g.lx) + Math.abs(y - g.ly);
  if (o.mode === "circle") {
    var c = o.center(), a = Math.atan2(y - c.y, x - c.x);
    if (o.move) o.move(a);
    if (g.a !== null) {
      var d = a - g.a; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
      g.sum += Math.abs(d);
      if (g.sum > (o.thr || 1.6)) { g.sum = 0; g.counted = true; o.count(); }
    }
    g.a = a;
  } else if (o.mode === "down") {                       // a cut counts on the way down; lift a little before the next one
    if (g.armed) { g.top = Math.min(g.top, y); if (y - g.top >= (o.len || 44)) { g.armed = false; g.bottom = y; g.counted = true; o.count(); } }
    else { g.bottom = Math.max(g.bottom, y); if (g.bottom - y >= 14) { g.armed = true; g.top = y; } }
  } else if (o.mode === "shake") {                      // each change of direction after a long enough swing counts
    var dx = x - g.lx;
    if (dx) {
      var dir = dx > 0 ? 1 : -1;
      if (dir !== g.dir) { if (g.run >= (o.len || 26)) { g.counted = true; o.count(); } g.dir = dir; g.run = 0; }
      g.run += Math.abs(dx);
    }
  }
  g.lx = x; g.ly = y;
});
document.addEventListener("pointerup", function () {
  var g = gest; gest = null;
  if (g && !g.counted && g.dist < 14 && g.o.tap) g.o.tap();
});
document.addEventListener("pointercancel", function () { gest = null; });

// ---------- attention ----------
var idleAt = Date.now(), attnOn = false, attnAt = 0, attnEls = [];
function clearAttn() {
  attnOn = false;
  attnEls.forEach(function (el) { el.classList.remove("attn"); });
  attnEls = [];
  [].forEach.call(document.querySelectorAll(".attn-g"), function (g) { g.remove(); });
}
function attnReset() { idleAt = Date.now(); clearAttn(); }
document.addEventListener("pointerdown", function () { idleAt = Date.now(); clearAttn(); }, true);
document.addEventListener("keydown", function () { idleAt = Date.now(); clearAttn(); }, true);
function nudge() {                                      // a tap where a movement is needed: show it right away
  setTimeout(function () { showAttn(); tell2($("taskHint").textContent); }, 30);
}
function tell2(msg) { if (window.tell) tell(msg, null, true); else say(msg, null); }
function hi(el) { if (el && !el.hidden) { el.classList.add("attn"); attnEls.push(el); } }
var MOVES = {
  down: "M0,-26 L0,26", shake: "M-26,0 L26,0 L-26,0", tap: "M0,-10 L0,0 L0,-10",
  circle: function (rx, ry) { return "M" + rx + ",0 A" + rx + "," + ry + " 0 1 1 " + (-rx) + ",0 A" + rx + "," + ry + " 0 1 1 " + rx + ",0"; }
};
// a glowing ring around something in the kitchen, with a finger dot that shows the movement
function ring(parent, x, y, rx, ry, move) {
  var g = S("g", { "class": "attn-g" }, parent);
  S("ellipse", { "class": "attn-ring", cx: x, cy: y, rx: rx, ry: ry }, g);
  if (!move) return g;
  var path = typeof MOVES[move] === "function" ? MOVES[move](rx * .6, ry * .6) : MOVES[move];
  var dot = S("g", { transform: "translate(" + x + " " + y + ")" }, g), inner = S("g", {}, dot);
  S("circle", { "class": "attn-halo", r: 11 }, inner);
  S("circle", { "class": "attn-dot", r: 6 }, inner);
  if (!reduceMotion) S("animateMotion", { dur: move === "circle" ? "1.4s" : move === "shake" ? "0.9s" : "0.8s", repeatCount: "indefinite", path: path }, inner);
  return g;
}
function showAttn() {
  clearAttn(); attnOn = true; attnAt = Date.now();
  if (prep && prep.task && !prep.task.finished) {
    var t = prep.task;
    var spot = { knife: [770, 515, 70, 52, "down"], grate: [836, 512, 44, 56, "down"], mix: [760, 515, 88, 22, "circle"], open: [790, 486, 44, 22, "circle"],
      season: [796, 470, 60, 48, "shake"], crack: [760, 462, 24, 28, "tap"], measure: [920, 470, 50, 60, null] }[t.type];
    if (t.type === "knife") { var cx = cutX(t, t.done + 1); ring(stScene, cx, 516, 9, 60, "tap"); return; }
    if (spot) ring(stScene, spot[0], spot[1], spot[2], spot[3], spot[4]);
    return;
  }
  var plateRing = function (move) { ring(cookStation, PLATE.cx, PLATE.cy - 4, 46, 14, move); };
  if (cook && !cook.step && cook.served === false) { plateRing("tap"); return; }
  if (!(cook && cook.step && !cook.step.finished)) return;
  var s = cook.step, V = cook.vessels, hint = cookStation;
  var pan = function (v, move) { ring(hint, v.icx, v.icy, v.rx + 8, v.ry + 8, move); };
  for (var id in V) if (!V[id].alertBtn.hidden) hi(V[id].alertBtn);     // anything burning or ready always gets attention
  switch (s.t) {
    case "knob": hi(V[s.v].knobBtn); break;
    case "off": for (var k in V) if (V[k].knob) hi(V[k].knobBtn); break;
    case "boil": if (V[s.v].knob < 3) hi(V[s.v].knobBtn); break;
    case "add": case "place": case "plate":
      var v0 = V[s.v];
      if (v0 && s.hot && !hotEnough(v0)) { if (v0.knob === 0) hi(v0.knobBtn); break; }
      cook.tray.forEach(function (th) { if (th.btn.classList.contains("need")) hi(th.btn); });
      if (s.t === "plate" && !attnEls.length) plateRing("tap");
      break;
    case "pour": case "water": case "lid": pan(V[s.v], "tap"); break;
    case "drizzle": plateRing("tap"); break;
    case "drain": var p = V[s.v].pasta; if (p && p.c >= p.secs * .9) pan(V[s.v], "tap"); else if (V[s.v].stir >= 1) pan(V[s.v], "circle"); break;
    case "cook": case "wait": var vv = V[s.v]; if (s.t === "cook" || vv.stir >= .6) pan(vv, "circle"); break;
    case "brush": s.v.forEach(function (k) { if (s.counts[k] < 3) pan(V[k], "shake"); }); break;
    case "slice": if (cook.sliceN && s.k < s.n) ring(hint, sliceX(s.k + 1), 570, 4, 12, "tap"); break;
    case "batch":
      if (batchMode(s) === "add") { s.v.forEach(function (k) { if (freeSlot(V[k], s.kind) >= 0) pan(V[k], null); }); }
      break;
    case "finish": break;
  }
}

// ---------- the clock: attention after 2 s idle, help after 10 s ----------
setInterval(function () {
  var now = Date.now();
  var pt = prep && prep.task && !prep.task.finished ? prep.task : null;
  var cs = window.cook && cook.step && !cook.step.finished ? cook.step : null;
  var serving = window.cook && !cook.step && cook.served === false;
  if (!pt && !cs && !serving) { if (attnOn) clearAttn(); return; }
  if (now - idleAt > 2000 && (!attnOn || now - attnAt > 1500)) showAttn();
  if (serving) return;
  if (pt && !pt.helped && now - pt.start > 10000) { pt.helped = true; prepAutoHelp(pt); }
  if (cs && !cs.helped && now - cs.start > 10000 && !hold && !cook.flying) { cs.helped = true; cookAutoHelp(cs); }
}, 250);

var WAITING = { cook: 1, wait: 1, boil: 1, drain: 1, finish: 1, batch: 1 };
function cookAutoHelp(s) {
  var v = s.v && !Array.isArray(s.v) ? cook.vessels[s.v] : null;
  if (!WAITING[s.t]) mistake("A step took longer than 10 seconds.", "Watch the ticket timer and the glowing hints.");
  tell("Let me help with that one!", "hop", true);
  switch (s.t) {
    case "knob": turnKnob(v, 0, s.level); break;
    case "pour": v.oil = 1; s.poured = true; stepItems(s).forEach(useTray); break;
    case "water": v.water = 1; s.poured = true; break;
    case "drizzle": drawSyrup(.8); s.poured = true; stepItems(s).forEach(useTray); break;
    case "add":
      if (v.type === "pot") { turnKnob(v, 0, 3); v.temp = 1; v.boilT = 2; v.boiling = true; }
      else if (v.temp < .45) { if (!v.knob) turnKnob(v, 0, 2); v.temp = .6; }
      stepItems(s).forEach(function (th) { useTray(th); addToVessel(v, th); });
      break;
    case "cook": cookItems(s).forEach(function (it) { it.c = Math.max(it.c, it.secs); }); break;
    case "lid": STEPS.lid.act(s); break;
    case "wait": if (v.timer) { v.timer.t = v.timer.secs; v.timer.done = true; } break;
    case "boil": turnKnob(v, 0, 3); v.temp = 1; v.boilT = 2; v.boiling = true; break;
    case "drain": if (v.pasta) { v.pasta.c = Math.max(v.pasta.c, v.pasta.secs); drainPot(v); } s.drained = true; break;
    case "place":
      if (!s.placed) { var th = stepItems(s)[0]; if (th) useTray(th); if (v.temp < .45) { if (!v.knob) turnKnob(v, 0, 3); v.temp = .7; } addFlip(v, "chicken"); addFlip(v, "chicken"); s.placed = true; }
      break;
    case "batch": finishFlips(s.v, s); break;
    case "finish": finishFlips([s.v]); break;
    case "off": STEPS.off.act(s); break;
    case "brush": s.v.forEach(function (k) { while (s.counts[k] < 3) brushPan(s, cook.vessels[k]); }); break;
    case "slice": while (s.k < s.n) STEPS.slice.act(s); break;
    case "plate": var guard = 12; while (nextLayer(s) && guard--) plateNext(s); break;
  }
  updateCard();
}
// take everything in these pans off (cooked through), and add what's still missing from a batch
function finishFlips(ids, s) {
  ids.forEach(function (id) {
    var v = cook.vessels[id];
    v.slots.slice().forEach(function (sl) {
      if (sl.off) return;
      var P = FLIP[sl.kind];
      sl.c[0] = Math.max(sl.c[0], P.secs); sl.c[1] = Math.max(sl.c[1], P.secs); sl.side = 1;
      takeOff(v, sl);
    });
  });
  if (s) {
    var P = FLIP[s.kind];
    for (; cook.made < s.count; cook.made++) cook.stack.push({ kind: s.kind, side: 1, c: [P.secs + 1, P.secs + 1], size: 1 });
    drawStack();
    stepItems(s).forEach(useTray);
  }
}

// ---------- Chef Cat talks inside the task card while you play, so the bubble never covers the kitchen ----------
window.addEventListener("load", function () {
  var orig = window.chefSay; if (!orig) return;
  window.chefSay = function (m, mood) {
    orig(m, mood);
    var t = $("chefLineText"); if (!t || t.textContent === m) return;
    t.textContent = m;
    anim($("chefLine"), [{ opacity: .3, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: EASE_OUT_CURVE });
  };
});
setInterval(function () {
  var playing = !prepHud.hidden && !$("taskCard").hidden;
  document.body.classList.toggle("in-game", playing);
}, 200);
