// =====================================================================
//  STEP 3 OF THE GAME: COOK — the stove station
//  The camera glides from the prep counter to the stove. The player never moves:
//  everything happens on two burners. Food keeps cooking while you do other things,
//  so timing matters: stir when asked, flip when golden, and don't let anything burn.
// =====================================================================
var COOK_CAM = { x: 1000, y: 395, w: 560 };
var PLATE_CAM = { x: 1313, y: 459, w: 340 };          // close-up of the counter right of the stove (board + plate)
var CLOSE_STEPS = { slice: 1, plate: 1, drizzle: 1 };
var cook = null;
var cookStation = document.getElementById("cookStation");
var cookOverlay = document.getElementById("cookOverlay");
var trayEl = document.getElementById("tray"), trayGrid = document.getElementById("trayGrid");
var PLATE = { cx: 1500, cy: 581 }, BOARD = { x: 1404, cx: 1430 };
var BURNT = "#3b2416";

function S(tag, attrs, parent) {
  var e = document.createElementNS(SVGNS, tag);
  for (var k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerpC(a, b, t) {
  t = clamp(t, 0, 1);
  var x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
  var r = Math.round((x >> 16) + ((y >> 16) - (x >> 16)) * t), g = Math.round(((x >> 8) & 255) + (((y >> 8) & 255) - ((x >> 8) & 255)) * t), bl = Math.round((x & 255) + ((y & 255) - (x & 255)) * t);
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
}
function oneOf(a) { return a[Math.floor(Math.random() * a.length)]; }
var lastSay = 0;
function tell(msg, mood, force) {            // Chef Cat talks, but not over herself every frame
  var now = Date.now();
  if (!force && now - lastSay < 1600) return;
  lastSay = now; say(msg, mood || null);
}

// ---------- ticket icons for stove steps ----------
var COOK_ICONS = {
  knob: '<circle cx="12" cy="13" r="7.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 13V7.5M5 4l2 2M19 4l-2 2M12 2v2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  pour: '<path d="M9 3h4v3l3 3v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9l3-3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M7 13h8" stroke="currentColor" stroke-width="1.8"/>',
  water: '<path d="M12 3c3 5 6 8 6 11.5a6 6 0 0 1-12 0C6 11 9 8 12 3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  add: '<path d="M3 12h18a9 6 0 0 1-18 0z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 2v7M9 6l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  cook: '<ellipse cx="11" cy="14" rx="8" ry="3.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M19 13h4M8 9c-1-2 1-3 0-5M12 9c-1-2 1-3 0-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  lid: '<path d="M3 17h18M4 17a8 7 0 0 1 16 0M12 7V5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="4" r="1.6" fill="currentColor"/>',
  wait: '<circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 8v5l3 2M9 2h6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  boil: '<path d="M4 10h16v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="9" cy="6" r="1.6" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="14" cy="4" r="1.3" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M2 10h20" stroke="currentColor" stroke-width="1.8"/>',
  drain: '<path d="M3 9h18l-2 8a3 3 0 0 1-3 2H8a3 3 0 0 1-3-2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 12v3M12 12v3M15 12v3M12 21v2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  place: '<ellipse cx="11" cy="14" rx="8" ry="3.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M19 13h4M7 13c2-3 6-3 8 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  batch: '<path d="M4 20l7-7M10 9h8v6h-8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 2a4 3 0 0 1 4 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  finish: '<path d="M4 20l7-7M10 9h8v6h-8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 4l2 2 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  slice: '<path d="M3 20L15 8l3 3L6 21z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M15 8l3-3a2 2 0 0 1 3 3l-3 3" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  plate: '<ellipse cx="12" cy="15" rx="10" ry="4" fill="none" stroke="currentColor" stroke-width="1.8"/><ellipse cx="12" cy="14.5" rx="5.5" ry="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 10c1-3 7-3 8 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  drizzle: '<path d="M9 2h4v3l2 3v6H7V8l2-3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M11 15v3c0 2 2 2 2 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  off: '<path d="M7 6a8 8 0 1 0 10 0M12 2v9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  brush: '<path d="M14 3l7 7-6 6-7-7zM8 9l-5 9 3 3 9-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>'
};
function cookIcon(t) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (COOK_ICONS[t] || COOK_ICONS.cook) + '</svg>'; }

// ---------- the tray: what came off the prep counter ----------
function buildTray(things) {
  trayGrid.innerHTML = "";
  things.forEach(function (th, i) {
    th.id = "tr" + i; th.used = false;
    var b = document.createElement("button");
    b.type = "button"; b.className = "tray-item"; b.id = th.id;
    b.setAttribute("aria-label", th.label);
    b.innerHTML = (th.bowl ? prepBowlSVG(th.bowl) : drawGrocery(th.art)) + '<span class="lbl"></span>';
    b.querySelector(".lbl").textContent = th.short || th.label;
    b.addEventListener("click", function () { trayClick(th); });
    th.btn = b; trayGrid.appendChild(b);
  });
  cook.tray = things;
}
function trayFind(word) {
  word = word.toLowerCase();
  var hit = function (th) { return !th.used && (th.label.toLowerCase().indexOf(word) >= 0 || th.names.some(function (n) { return n.toLowerCase().indexOf(word) >= 0; })); };
  return cook.tray.filter(hit)[0] || null;
}
function trayById(id) { return cook.tray.filter(function (t) { return t.id === id; })[0] || null; }
function stepItems(s) {        // the tray items a step needs, still unused
  if (s.ids) return s.ids.map(trayById).filter(function (t) { return t && !t.used; });
  var list = [];
  (s.items || (s.item ? [s.item] : [])).forEach(function (w) { var t = trayFind(w); if (t && list.indexOf(t) < 0) { list.push(t); } });
  return list;
}
function useTray(th) {
  th.used = true;
  var b = th.btn;
  b.classList.remove("need"); b.disabled = true;
  anim(b, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.6)" }], { duration: 240, easing: EASE_OUT_CURVE });
  setTimeout(function () { b.hidden = true; }, reduceMotion ? 0 : 240);
}
function markNeeded() {
  cook.tray.forEach(function (th) { th.btn.classList.remove("need"); });
  var s = cook && cook.step; if (!s) return;
  var want = [];
  if (s.t === "add" || s.t === "place" || s.t === "pour") want = stepItems(s).slice(0, s.t === "add" ? 9 : 1);
  if (s.t === "plate") { var nx = nextLayer(s); if (nx && nx.tray) want = [nx.tray]; }
  if (s.t === "drizzle") want = stepItems(s);
  want.forEach(function (th) { th.btn.classList.add("need"); });
}

// fly a copy of a tray item to a spot in the kitchen
function screenOf(x, y) {
  var pt = cookStation.createSVGPoint(); pt.x = x; pt.y = y;
  var p = pt.matrixTransform(cookStation.getScreenCTM()), r = view.getBoundingClientRect();
  return { x: p.x - r.left, y: p.y - r.top };
}
function flyTray(th, wx, wy, done) {
  var from = th.btn.getBoundingClientRect(), vr = view.getBoundingClientRect(), to = screenOf(wx, wy);
  var d = document.createElement("div");
  d.className = "fly"; d.innerHTML = th.btn.querySelector("svg").outerHTML;
  d.style.left = (from.left - vr.left + from.width / 2 - 28) + "px"; d.style.top = (from.top - vr.top + 4) + "px";
  prepHud.appendChild(d); cook.flying = (cook.flying || 0) + 1;
  var dx = to.x - (from.left - vr.left + from.width / 2), dy = to.y - (from.top - vr.top + 32);
  var a = anim(d, [{ transform: "none" }, { transform: "translate(" + dx * .5 + "px," + (dy * .5 - 80) + "px) rotate(-10deg)", offset: .55 },
    { transform: "translate(" + dx + "px," + dy + "px) rotate(-70deg) scale(.9)", opacity: 1, offset: .85 }, { transform: "translate(" + dx + "px," + dy + "px) rotate(-90deg) scale(.8)", opacity: 0 }],
    { duration: 620, easing: "cubic-bezier(0.45,0,0.25,1)" });
  setTimeout(function () { d.remove(); if (cook) { cook.flying--; if (done) done(); } }, reduceMotion ? 0 : 520);
}

// ---------- the station ----------
function makeVessel(id, type) {
  var cx = id === "L" ? 1226 : 1338, pot = type === "pot";
  var v = { id: id, type: type, cx: cx, base: 562, rx: pot ? 46 : 55, ry: pot ? 14 : 16, rimY: pot ? 516 : 542,
    knob: 0, temp: 0, oil: 0, water: 0, liquid: null, boiling: false, boilT: 0, lid: false, timer: null,
    items: [], pasta: null, slots: [], stir: 0, scorch: 0, alert: null, spawn: { b: 0, s: 0, k: 0 } };
  v.icx = cx; v.icy = v.rimY + 1; v.irx = v.rx - 5; v.iry = v.ry - 3;
  v.cap = 0;
  var g = S("g", { "class": "vessel", id: "v" + id }, cookStation.querySelector("#cVessels"));
  v.g = g;
  // gas flames, then the grate
  var fl = S("g", { "class": "flames", style: "transform-origin:" + cx + "px 572px" }, g);
  for (var i = 0; i < 9; i++) {
    var x = cx - v.rx + 6 + i * (v.rx * 2 - 12) / 8, h = 9 + (i % 2) * 3;
    var f = S("g", { "class": "tongue", style: "animation-delay:-" + (i * .13).toFixed(2) + "s" }, fl);
    S("path", { d: "M" + (x - 4) + " 572Q" + (x - 3) + " " + (572 - h * .6) + " " + x + " " + (572 - h) + "Q" + (x + 3) + " " + (572 - h * .6) + " " + (x + 4) + " 572Z", fill: "#4f86cf" }, f);
    S("path", { d: "M" + (x - 2) + " 572Q" + x + " " + (572 - h * .7) + " " + (x + 2) + " 572Z", fill: "#bfe0ff" }, f);
  }
  v.flames = fl;
  S("rect", { x: cx - v.rx - 4, y: 560, width: v.rx * 2 + 8, height: 4, rx: 2, fill: "#1e1a17" }, g);
  [-.7, 0, .7].forEach(function (k) { S("rect", { x: cx + k * v.rx - 2, y: 560, width: 4, height: 12, fill: "#1e1a17" }, g); });
  S("ellipse", { cx: cx, cy: 563, rx: v.rx - 4, ry: 3, fill: "#000", opacity: .35 }, g);
  // the pan or pot
  var body = S("g", { "class": "vbody mv", style: "transform-origin:" + cx + "px " + v.base + "px" }, g);
  v.body = body;
  if (pot) {
    S("path", { d: "M" + (cx - v.rx) + " " + v.rimY + "L" + (cx - v.rx + 3) + " " + (v.base - 4) + "Q" + cx + " " + (v.base + 6) + " " + (cx + v.rx - 3) + " " + (v.base - 4) + "L" + (cx + v.rx) + " " + v.rimY + "Z", fill: "#b84a2f" }, body);
    S("path", { d: "M" + (cx - v.rx + 6) + " " + (v.rimY + 6) + "L" + (cx - v.rx + 8) + " " + (v.base - 8), stroke: "#d9735a", "stroke-width": 4, "stroke-linecap": "round", opacity: .7 }, body);
    S("rect", { x: cx - v.rx - 9, y: v.rimY + 8, width: 11, height: 6, rx: 3, fill: "#3a2f27" }, body);
    S("rect", { x: cx + v.rx - 2, y: v.rimY + 8, width: 11, height: 6, rx: 3, fill: "#3a2f27" }, body);
  } else {
    var hx = id === "L" ? cx - v.rx : cx + v.rx, dir = id === "L" ? -1 : 1;
    S("path", { d: "M" + hx + " " + (v.rimY + 2) + "L" + (hx + dir * 30) + " " + (v.rimY - 6), stroke: "#2b2b2e", "stroke-width": 7, "stroke-linecap": "round" }, body);
    S("path", { d: "M" + (hx + dir * 14) + " " + (v.rimY - 2) + "L" + (hx + dir * 32) + " " + (v.rimY - 7), stroke: "#7a4a2a", "stroke-width": 8, "stroke-linecap": "round" }, body);
    S("path", { d: "M" + (cx - v.rx) + " " + v.rimY + "L" + (cx - v.rx + 6) + " " + (v.base - 3) + "Q" + cx + " " + (v.base + 4) + " " + (cx + v.rx - 6) + " " + (v.base - 3) + "L" + (cx + v.rx) + " " + v.rimY + "Z", fill: "#2b2b2e" }, body);
    S("path", { d: "M" + (cx - v.rx + 8) + " " + (v.rimY + 8) + "Q" + cx + " " + (v.rimY + 16) + " " + (cx + v.rx - 8) + " " + (v.rimY + 8), stroke: "#4a4a50", "stroke-width": 2, fill: "none" }, body);
  }
  S("ellipse", { cx: cx, cy: v.rimY, rx: v.rx, ry: v.ry, fill: pot ? "#9c3d25" : "#3a3a3e" }, body);
  var clipId = "vclip" + id;
  var cp = S("clipPath", { id: clipId }, cookStation.querySelector("defs"));
  S("ellipse", { cx: cx, cy: v.icy, rx: v.irx, ry: v.iry }, cp);
  var inner = S("g", { "clip-path": "url(#" + clipId + ")" }, body);
  S("ellipse", { cx: cx, cy: v.icy, rx: v.irx, ry: v.iry, fill: pot ? "#efe6d4" : "#47474c" }, inner);
  if (!pot) S("ellipse", { cx: cx, cy: v.icy + 2, rx: v.irx - 6, ry: v.iry - 3, fill: "#3c3c41" }, inner);
  v.oilEl = S("ellipse", { cx: cx, cy: v.icy + 1, rx: v.irx - 4, ry: v.iry - 2, fill: "#d6b24a", opacity: 0 }, inner);
  v.liqEl = S("ellipse", { cx: cx, cy: v.icy + 20, rx: v.irx + 2, ry: v.iry + 1, fill: "#a9c9d6", opacity: 0 }, inner);
  v.pastaIn = S("g", { opacity: 0 }, inner);
  v.piecesG = S("g", {}, inner);
  v.specksG = S("g", {}, inner);
  v.slotsG = S("g", {}, inner);
  v.bubblesG = S("g", {}, inner);
  v.shimmer = S("g", { "class": "shimmer", opacity: 0 }, g);
  for (var k = 0; k < 3; k++) S("path", { d: "M" + (cx - 22 + k * 22) + " " + (v.rimY - 4) + "q-5 -8 0 -16 q5 -8 0 -16", style: "animation-delay:-" + k * .6 + "s" }, v.shimmer);
  S("ellipse", { cx: cx, cy: v.rimY, rx: v.rx, ry: v.ry, fill: "none", stroke: pot ? "#c45a3c" : "#55555b", "stroke-width": 2.5 }, body);
  v.pastaOut = S("g", {}, g);                    // dry spaghetti sticks out of the pot
  v.lidG = S("g", { "class": "mv", opacity: 0 }, g);
  var lid = S("g", { "class": "lidwob" }, v.lidG);
  S("path", { d: "M" + (cx - v.rx - 2) + " " + v.rimY + "Q" + cx + " " + (v.rimY - v.ry - 22) + " " + (cx + v.rx + 2) + " " + v.rimY + "Q" + cx + " " + (v.rimY + v.ry * .6) + " " + (cx - v.rx - 2) + " " + v.rimY + "Z", fill: "rgba(222,232,236,.82)", stroke: "#9fb6be", "stroke-width": 2 }, lid);
  S("path", { d: "M" + (cx - v.rx * .6) + " " + (v.rimY - 8) + "Q" + (cx - 10) + " " + (v.rimY - 16) + " " + (cx + 6) + " " + (v.rimY - 15), stroke: "#fff", "stroke-width": 3, fill: "none", opacity: .7, "stroke-linecap": "round" }, lid);
  S("rect", { x: cx - 8, y: v.rimY - v.ry - 16, width: 16, height: 7, rx: 3.5, fill: "#c9a04f", stroke: "#9a7533" }, lid);
  v.spoon = S("g", { "class": "mv", opacity: 0, style: "transform-origin:" + cx + "px " + v.icy + "px" }, g);
  S("rect", { x: cx - 3, y: v.icy - 62, width: 6, height: 56, rx: 3, fill: "#a0673b" }, v.spoon);
  S("ellipse", { cx: cx, cy: v.icy - 4, rx: 7, ry: 4, fill: "#b47038" }, v.spoon);
  v.steam = S("g", { "class": "steam", opacity: 0 }, g);
  [-18, 0, 18].forEach(function (dx) { S("path", { d: "M" + (cx + dx) + " " + (v.rimY - 6) + " c-10 -20 10 -30 0 -50" }, v.steam); });
  v.fx = S("g", {}, g);                           // oil spits, smoke
  // a big invisible target: click the pan to stir / flip / take off
  v.hit = S("ellipse", { "class": "vhit", cx: cx, cy: v.icy - 4, rx: v.rx + 6, ry: v.ry + 20 }, g);
  v.hit.addEventListener("pointerdown", function (e) { vesselDown(v, e); });

  // the bar and alert above it (in kitchen units, so they ride along with the camera)
  var bar = document.createElement("div");
  bar.className = "vbar"; bar.hidden = true;
  bar.style.left = (cx - 30) + "px"; bar.style.top = (v.rimY - (pot ? 48 : 44)) + "px";
  bar.innerHTML = '<i class="vb-fill"></i><b class="vb-ok" aria-hidden="true"></b>';
  cookOverlay.appendChild(bar); v.bar = bar; v.barFill = bar.firstChild;
  var al = document.createElement("button");
  al.type = "button"; al.className = "valert"; al.hidden = true;
  al.style.left = (cx - 30) + "px"; al.style.top = (v.rimY - (pot ? 74 : 70)) + "px";
  al.addEventListener("click", function (e) {
    var st = vesselStatus(v);
    if (e.detail > 0 && !st.slot) { tell("Draw circles in the " + (v.type === "pot" ? "pot" : "pan") + " to stir!", null, true); nudge(); return; }
    vesselAction(v, true);                       // flips are a tap; a keyboard press stirs once
  });
  cookOverlay.appendChild(al); v.alertBtn = al;
  // the knob on the front of the stove
  var kx = id === "L" ? 1215 : 1345;
  var kg = S("g", { "class": "knob" }, cookStation.querySelector("#cKnobs"));
  S("circle", { cx: kx, cy: 616, r: 15, fill: "#f6eedc", stroke: "#c9a04f", "stroke-width": 3 }, kg);
  v.knobDial = S("g", { "class": "mv", style: "transform-origin:" + kx + "px 616px;transition:transform 260ms var(--ease-out)" }, kg);
  S("rect", { x: kx - 3, y: 603, width: 6, height: 26, rx: 3, fill: "#3a2f27" }, v.knobDial);
  S("circle", { cx: kx, cy: 606, r: 2, fill: "#e0b558" }, v.knobDial);
  v.knobLbl = S("text", { x: kx, y: 640, "text-anchor": "middle", "class": "knob-lbl" }, kg);
  v.knobLbl.textContent = "OFF";
  var kb = document.createElement("button");
  kb.type = "button"; kb.className = "knob-btn"; kb.style.left = (kx - 18) + "px"; kb.style.top = "598px";
  kb.addEventListener("click", function () { turnKnob(v, 1); });
  cookOverlay.appendChild(kb); v.knobBtn = kb;
  setKnobLabel(v);
  return v;
}
function vName(v) { return v.id === "L" ? "left" : "right"; }
function setKnobLabel(v) {
  v.knobLbl.textContent = LEVELS[v.knob].toUpperCase().replace("MEDIUM", "MED");
  v.knobBtn.setAttribute("aria-label", "The " + vName(v) + " burner is " + LEVELS[v.knob].toLowerCase() + ". Turn the knob.");
}
function turnKnob(v, dir, to) {
  if (!cook) return;
  v.knob = to !== undefined ? to : (v.knob + dir + 4) % 4;
  v.knobDial.style.transform = "rotate(" + v.knob * 70 + "deg)";
  setKnobLabel(v);
  v.flames.style.setProperty("--flame", [0, .5, .8, 1.1][v.knob]);
  v.flames.classList.toggle("on", v.knob > 0);
  if (cook.step && cook.step.t === "knob") updateCard();
}

// ---------- adding food ----------
function addToVessel(v, th) {
  var name = th.name, props = foodProps(name), c = th.bowl || prepColor({ name: name, art: th.art || { kind: "" } });
  v.temp = Math.max(0, v.temp - (isLiquid(name) ? .2 : .08));          // cold food cools the pan a little
  if (v.type === "pot" && isStarch(name)) { v.pasta = { c: 0, secs: 7, keep: 5, color: "#e9cf8a" }; drawPastaSticks(v); return; }
  if (isLiquid(name)) {
    v.liquid = { color: /tomato/i.test(name) ? "#b8321f" : c, level: 0 };
    v.items.forEach(function (it) { it.latest = false; });
    v.liqEl.setAttribute("opacity", 1);
    anim(v.liqEl, [{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: EASE_OUT_CURVE });
    splash(v, v.liquid.color);
    return;
  }
  if (isSeasoning(name)) { sprinkle(v, th); return; }
  if (/oil|butter/i.test(name) && !v.items.length) { v.oil = 1; return; }
  v.items.forEach(function (it) { if (it.step !== cook.i) it.latest = false; });
  var it = { step: cook.i, name: name, c: 0, secs: props.secs, keep: props.keep, burn: props.burn, raw: props.raw || (/^#[0-9a-f]{6}$/i.test(c) ? c : "#d9c39a"),
    done: props.done || tint(/^#[0-9a-f]{6}$/i.test(c) ? c : "#d9c39a", -.25), latest: true, burnt: false, pieces: [], piece: props.piece };
  var n = it.piece === "dot" ? 12 : it.piece === "crumble" ? 16 : it.piece === "smear" ? 6 : 10;
  for (var i = 0; i < n; i++) {
    var p = S("g", { "class": "pc" }, v.piecesG), sh, w = it.piece;
    if (w === "dot") sh = S("circle", { r: 1.8 }, p);
    else if (w === "crumble") sh = S("path", { d: "M-3 -1q1-3 4-2q3 1 2 3q-1 3-4 2q-3-1-2-3z" }, p);
    else if (w === "smear") sh = S("ellipse", { rx: 7, ry: 2.4 }, p);
    else if (w === "disc") sh = S("ellipse", { rx: 4, ry: 2 }, p);
    else sh = S("rect", { x: -2.6, y: -2.2, width: 5.2, height: 4.4, rx: 1.2 }, p);
    sh.setAttribute("fill", it.raw);
    it.pieces.push({ g: p, sh: sh });
  }
  v.items.push(it);
  shuffleIn(v, true);
  if (v.temp > .4) { tell(oneOf(["Tsssss! Hear that sizzle?", "Sizzle sizzle!", "That's the sound of flavor!"]), "happy"); }
}
function spotIn(v, inset) {
  var a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * .82;
  return { x: v.icx + Math.cos(a) * r * (v.irx - (inset || 6)), y: v.icy + 1 + Math.sin(a) * r * (v.iry - 3) };
}
function shuffleIn(v, drop) {      // stirring moves every piece to a new spot
  v.items.forEach(function (it) {
    it.pieces.forEach(function (p) {
      var s = spotIn(v), r = Math.round(rnd(-60, 60));
      if (drop && !p.placed) {
        p.g.style.transition = "none";
        p.g.style.transform = "translate(" + s.x + "px," + (s.y - 26) + "px) rotate(" + r + "deg)";
        p.g.getBoundingClientRect();
        p.g.style.transition = "";
        p.placed = true;
      }
      p.g.style.transform = "translate(" + s.x + "px," + s.y + "px) rotate(" + r + "deg)";
    });
  });
}
function sprinkle(v, th) {
  var cols = ["#3a2a1e", "#5d7a4a", "#f7f4ec", "#8a5430"];
  for (var i = 0; i < 18; i++) {
    var s = spotIn(v);
    var d = S("circle", { cx: s.x, cy: s.y, r: 1.1, fill: /oregano|basil|herb|parsley|thyme/i.test(th.name) ? "#5d7a4a" : cols[i % 4] }, v.specksG);
    anim(d, [{ transform: "translateY(-24px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 400, delay: i * 18, fill: "backwards", easing: "cubic-bezier(0.55,0,1,0.45)" });
  }
}
function splash(v, color) {
  for (var i = 0; i < 8; i++) {
    var x = v.icx + rnd(-v.irx * .7, v.irx * .7);
    var d = S("circle", { cx: x, cy: v.icy, r: 2, fill: color }, v.fx);
    anim(d, [{ transform: "none", opacity: 1 }, { transform: "translate(" + rnd(-8, 8) + "px," + rnd(-22, -12) + "px)", opacity: 1, offset: .5 }, { transform: "translate(" + rnd(-12, 12) + "px,0)", opacity: 0 }], { duration: 520, easing: "ease-out" });
    setTimeout(function (d) { return function () { d.remove(); }; }(d), 560);
  }
}
function drawPastaSticks(v) {
  v.pastaOut.innerHTML = ""; v.pastaIn.innerHTML = "";
  v.sticks = [];
  for (var i = 0; i < 11; i++) {
    var x = v.icx - 16 + i * 3.2;
    v.sticks.push({ x: x, el: S("line", { x1: x, y1: v.icy + 2, x2: x, y2: v.icy - 50, stroke: i % 3 ? "#e9cf8a" : "#dcbc6c", "stroke-width": 2, "stroke-linecap": "round" }, v.pastaOut), lean: (i - 5) * 3.2 });
  }
  for (var j = 0; j < 9; j++) {
    var s = spotIn(v, 8);
    S("path", { d: "M" + (s.x - 9) + " " + s.y + "q4-5 9 0t9 0", stroke: "#efd796", "stroke-width": 1.8, fill: "none", "stroke-linecap": "round" }, v.pastaIn);
  }
}

// ---------- flipping foods: pancakes, tortillas, chicken ----------
var FLIP = {
  pancake: { secs: 1.3, keep: 3.5, burn: 3, per: 2, raw: "#f1dba0", done: "#c98a3a", rx: 20, ry: 7 },
  tortilla: { secs: 1.4, keep: 3, burn: 3, per: 2, raw: "#efdcae", done: "#e2be7c", rx: 23, ry: 8 },
  chicken: { secs: 8, keep: 6, burn: 5, per: 2, raw: "#efb0a0", done: "#c98a46", rx: 19, ry: 7 }
};
function freeSlot(v, kind) {
  var per = FLIP[kind].per, taken = v.slots.filter(function (s) { return !s.off; }).map(function (s) { return s.at; });
  for (var i = 0; i < per; i++) if (taken.indexOf(i) < 0) return i;
  return -1;
}
function slotX(v, kind, i) { var per = FLIP[kind].per; return per === 1 ? v.icx : v.icx + (i === 0 ? -24 : 24); }
function addFlip(v, kind, size) {
  var at = freeSlot(v, kind); if (at < 0) return null;
  var P = FLIP[kind], x = slotX(v, kind, at), y = v.icy + 1, k = size || 1;
  var s = { kind: kind, at: at, x: x, y: y, side: 0, c: [0, 0], off: false, burntMarked: [false, false], size: k };
  var g = S("g", { "class": "mv", style: "transform-origin:" + x + "px " + y + "px" }, v.slotsG);
  s.g = g;
  if (kind === "chicken") {
    s.base = S("path", { d: "M" + (x - 18) + " " + y + "q2-8 14-7q12-2 20 3q4 6-6 9q-10 4-22 1q-8-2-6-6z", "stroke-width": 1.5 }, g);
    s.marks = S("g", { stroke: "#5a3317", "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0 }, g);
    [-9, -2, 5, 12].forEach(function (dx) { S("path", { d: "M" + (x + dx - 3) + " " + (y + 4) + "l6 -8" }, s.marks); });
    s.specks = S("g", { fill: "#a8461f" }, g);
    for (var i = 0; i < 10; i++) S("circle", { cx: x + rnd(-14, 14), cy: y + rnd(-3, 3), r: .9 }, s.specks);
  } else {
    s.base = S("ellipse", { cx: x, cy: y, rx: P.rx * k, ry: P.ry * k, "stroke-width": 1.5 }, g);
    s.marks = S("g", { opacity: 0 }, g);          // golden-brown spots of the cooked side
    for (var j = 0; j < (kind === "tortilla" ? 14 : 6); j++) {
      var a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * .75;
      S("ellipse", { cx: x + Math.cos(a) * r * P.rx * k, cy: y + Math.sin(a) * r * P.ry * k, rx: kind === "tortilla" ? 2.6 : 4, ry: kind === "tortilla" ? 1.3 : 1.8, fill: kind === "tortilla" ? "#a8742e" : "#b5762c", opacity: .8 }, s.marks);
    }
    s.holes = S("g", {}, g);                      // pancake bubbles that pop as the bottom cooks
    if (kind === "pancake") for (var h = 0; h < 9; h++) {
      var a2 = Math.random() * 6.28, r2 = Math.sqrt(Math.random()) * .7;
      S("circle", { cx: x + Math.cos(a2) * r2 * P.rx * k, cy: y + Math.sin(a2) * r2 * P.ry * k, r: .9 + Math.random() * .8, fill: "#d9b871", opacity: 0 }, s.holes);
    }
  }
  v.slots.push(s);
  anim(g, [{ transform: kind === "pancake" ? "scale(.2)" : "translateY(-30px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: kind === "pancake" ? 600 : 360, easing: EASE_OUT_CURVE });
  v.temp = Math.max(0, v.temp - .06);
  paintFlip(s);
  return s;
}
function flipStage(s) {      // where the side on the bottom is: 0 cooking, 1 ready, 2 burning, 3 burnt
  var P = FLIP[s.kind], c = s.c[s.side];
  return c < P.secs ? 0 : c < P.secs + P.keep ? 1 : c < P.secs + P.keep + P.burn ? 2 : 3;
}
function sideColor(s, side) {
  var P = FLIP[s.kind], c = s.c[side];
  if (c < P.secs) return lerpC(P.raw, P.done, c / P.secs);
  return lerpC(P.done, BURNT, (c - P.secs - P.keep * .6) / (P.keep * .4 + P.burn));
}
function paintFlip(s) {
  var P = FLIP[s.kind], up = 1 - s.side, below = s.c[s.side] / P.secs;
  // the side facing up: raw at first, then the cooked side after the flip
  var top = s.side === 0 ? P.raw : sideColor(s, 0);
  s.base.setAttribute("fill", top);
  s.base.setAttribute("stroke", sideColor(s, s.side));            // the edge shows how the bottom is doing
  s.base.setAttribute("stroke-width", 1.2 + clamp(below, 0, 1.6) * 1.2);
  s.marks.setAttribute("opacity", s.side === 1 ? clamp(s.c[0] / P.secs, 0, 1) : (s.kind === "chicken" ? 0 : 0));
  if (s.holes) [].forEach.call(s.holes.children, function (h, i) { h.setAttribute("opacity", s.side === 0 && below > i / 10 ? .9 : 0); });
  if (s.kind === "tortilla" && s.side === 0) s.g.style.transform = "scaleY(" + (1 + clamp(below, 0, 1) * .12) + ")";
}
function flip(v, s) {
  var P = FLIP[s.kind];
  if (s.c[s.side] < P.secs * .7) { tell(s.kind === "pancake" ? "Not yet! Wait for the bubbles to pop." : "Not yet! Let the bottom get golden first.", null, true); return false; }
  if (s.side === 1) return takeOff(v, s);
  s.side = 1;
  anim(s.g, [{ transform: "none" }, { transform: "translateY(-34px) scaleY(.15)", offset: .45 }, { transform: "translateY(-10px) scaleY(-.4)", offset: .7 }, { transform: "none" }],
    { duration: 440, easing: "cubic-bezier(0.33,0,0.25,1)" });
  setTimeout(function () { paintFlip(s); splash(v, "#f2d36b"); }, reduceMotion ? 0 : 200);
  spatula(v, s.x);
  var st = flipStage(Object.assign({}, s, { side: 0 }));
  tell(st === 1 ? oneOf(["Perfect flip!", "Golden! Nice one.", "Look at that color!"]) : st >= 2 ? "Phew, just in time!" : "Nice flip!", "happy");
  return true;
}
function takeOff(v, s) {
  var P = FLIP[s.kind];
  if (s.c[1] < P.secs * .7) { tell("Give the second side a little longer.", null, true); return false; }
  s.off = true;
  spatula(v, s.x);
  var target = s.kind === "chicken" ? { x: BOARD.cx + (cook.board.length ? 12 : -10), y: 577 } : { x: PLATE.cx, y: PLATE.cy - 3 - cook.stack.length * 3 };
  anim(s.g, [{ transform: "none" }, { transform: "translate(" + (target.x - s.x) * .5 + "px," + ((target.y - s.y) * .5 - 50) + "px)", offset: .5 }, { transform: "translate(" + (target.x - s.x) + "px," + (target.y - s.y) + "px)" }],
    { duration: 560, easing: "cubic-bezier(0.45,0,0.25,1)", fill: "forwards" });
  setTimeout(function () {
    s.g.remove();
    v.slots.splice(v.slots.indexOf(s), 1);
    if (s.kind === "chicken") { cook.board.push(s); drawBoard(); }
    else { cook.stack.push(s); drawStack(); }
    if (cook.step && (cook.step.t === "batch" || cook.step.t === "finish")) updateCard();
  }, reduceMotion ? 0 : 560);
  tell(oneOf(["Onto the plate!", "Beautiful!", "Done and dusted!"]), "happy");
  return true;
}
function spatula(v, x) {
  var sp = S("g", { "class": "mv" }, v.fx);
  S("rect", { x: x + 6, y: v.icy - 40, width: 5, height: 34, rx: 2.5, fill: "#7a4a2a", transform: "rotate(30 " + (x + 8) + " " + (v.icy - 6) + ")" }, sp);
  S("rect", { x: x - 10, y: v.icy - 4, width: 20, height: 6, rx: 2, fill: "url(#ckSteel)", stroke: "#8a949a" }, sp);
  anim(sp, [{ transform: "translate(30px,4px)", opacity: 0 }, { transform: "none", opacity: 1, offset: .3 }, { transform: "translateY(-18px)", opacity: 1, offset: .6 }, { transform: "translateY(-18px)", opacity: 0 }], { duration: 480 });
  setTimeout(function () { sp.remove(); }, reduceMotion ? 0 : 500);
}

// ---------- stirring ----------
function stirVessel(v) {
  if (!cook) return false;
  var has = v.items.length || v.pasta || v.liquid;
  if (!has) return false;
  v.stir = 0; v.scorch = Math.max(0, v.scorch - .5);
  if (v.lid) anim(v.lidG, [{ transform: "none" }, { transform: "translate(18px,-26px) rotate(12deg)", offset: .3 }, { transform: "translate(18px,-26px) rotate(12deg)", offset: .7 }, { transform: "none" }], { duration: 900, easing: EASE_MOVE });
  v.spoon.setAttribute("opacity", 1);
  if (Date.now() - (v.follow || 0) > 250) {                 // the spoon goes round the pan in a circle
    anim(v.spoon, orbitFrames(v.irx * .55, v.iry * .55), { duration: 640, easing: "linear" });
    clearTimeout(v.spoonT); v.spoonT = setTimeout(function () { v.spoon.setAttribute("opacity", 0); }, reduceMotion ? 0 : 660);
  }
  shuffleIn(v);
  if (v.pasta) [].forEach.call(v.pastaIn.children, function (p) { p.style.transform = "translate(" + rnd(-6, 6) + "px," + rnd(-2, 2) + "px)"; });
  return true;
}

// ---------- the heat, food and burning, every frame ----------
function heatFactor(v) { return Math.max(0, v.temp - .15) / .52; }
function tickVessel(v, dt) {
  var target = v.knob / 3, rate = v.type === "pot" && v.water ? .55 : .9;
  v.temp += (target - v.temp) * (target > v.temp ? rate : .35) * dt;
  var hf = heatFactor(v);
  // water comes to a boil
  if (v.water) {
    if (v.temp > .88) v.boilT += dt; else v.boilT = Math.max(0, v.boilT - dt * 2);
    var was = v.boiling; v.boiling = v.boilT > 1.2;
    if (v.boiling && !was) tell("Rolling boil! Look at those bubbles.", "hop");
  }
  if (v.liquid) v.liquid.level = Math.min(1, v.liquid.level + dt * 1.5);
  // food in the pan
  var frying = !v.liquid && !v.water && v.items.length;
  v.items.forEach(function (it) {
    if (v.liquid) return;
    var r = it.latest ? 1 : .25;
    it.c += hf * r * dt;
    if (!it.latest) it.c = Math.min(it.c, it.secs + it.keep * .9);
    if (it.latest && !it.burnt && it.c > it.secs + it.keep + it.burn) {
      it.burnt = true;
      mistake("The " + it.name.toLowerCase() + " burned.", tipFor(it.name));
    }
  });
  if (v.pasta) v.pasta.c += (v.boiling ? 1 : .25) * dt;
  if (v.timer && !v.timer.done) {
    v.timer.t += (v.temp > .2 ? 1 : .2) * dt;
    if (v.timer.t >= v.timer.secs) { v.timer.done = true; tell("The sauce is done simmering. Smells amazing!", "happy", true); }
  }
  // flipping foods cook on the side that touches the pan
  v.slots.forEach(function (s) {
    if (s.off) return;
    s.c[s.side] += hf * dt;
    var P = FLIP[s.kind];
    if (!s.burntMarked[s.side] && s.c[s.side] > P.secs + P.keep + P.burn) {
      s.burntMarked[s.side] = true;
      mistake("A " + (s.kind === "chicken" ? "piece of chicken" : s.kind) + " burned on one side.", s.kind === "pancake" ? "Flip pancakes when bubbles pop and the edges look dry." : "Flip as soon as the bottom is golden.");
    }
  });
  // stirring: frying food and sauce need a stir now and then
  var needs = frying || (v.liquid && v.temp > .15) || (v.pasta && v.boiling);
  if (needs) {
    v.stir += dt * (frying ? hf / 5 : v.pasta ? 1 / 8 : (.25 + hf) / 6.5);
    if (v.stir >= 1) {
      if (!v.stirAsked) { v.stirAsked = true; tell(v.liquid ? "The sauce is bubbling up! Give it a stir." : v.pasta ? "Stir the pasta so it doesn't stick!" : "Give it a stir!", "oops"); }
      v.scorch += dt / 5;
      if (v.scorch >= 1) {
        v.scorch = 0; v.stir = .4;
        mistake(v.liquid ? "The sauce scorched on the bottom." : v.pasta ? "The pasta stuck together." : "A few bits stuck and burned.",
          v.liquid ? "Stir sauces now and then, and keep the heat low." : v.pasta ? "Stir pasta in the first couple of minutes." : "Keep food moving in a hot pan.");
      }
    } else v.stirAsked = false;
  } else { v.stir = 0; v.scorch = 0; }
}
function tipFor(name) {
  if (/garlic/i.test(name)) return "Garlic only needs about a minute. Add the next ingredient soon after.";
  if (/beef|meat|chicken/i.test(name)) return "When the meat is browned, move on or lower the heat.";
  return "When it looks done, move on to the next step or turn the heat down.";
}

// what a vessel shows on its bar, and what clicking it does
function vesselStatus(v) {
  var live = v.slots.filter(function (s) { return !s.off; });
  if (live.length) {
    var s = live.slice().sort(function (a, b) { return flipStage(b) - flipStage(a) || b.c[b.side] - a.c[a.side]; })[0], P = FLIP[s.kind];
    return { c: s.c[s.side], secs: P.secs, keep: P.keep, burn: P.burn, slot: s, act: flipStage(s) >= 1 ? (s.side ? "Take off!" : "Flip!") : null };
  }
  if (v.pasta) return { c: v.pasta.c, secs: v.pasta.secs, keep: v.pasta.keep, burn: 6, soft: true, act: v.stir >= 1 ? "Stir!" : null };
  if (v.timer && !v.timer.done) return { timer: v.timer.t / v.timer.secs, act: v.stir >= 1 ? "Stir!" : null };
  if (v.water && !v.boiling && v.knob) return { heat: v.temp / .88 };
  var cooking = v.items.filter(function (it) { return it.latest; }).sort(function (a, b) { return b.c - a.c; })[0];
  if (cooking && !v.liquid) return { c: cooking.c, secs: cooking.secs, keep: cooking.keep, burn: cooking.burn, act: v.stir >= 1 ? "Stir!" : null, item: cooking };
  if (v.liquid || v.items.length) return { act: v.stir >= 1 ? "Stir!" : null };
  return {};
}
function vesselAction(v, fromAlert) {
  if (!cook) return;
  var st = vesselStatus(v);
  if (st.slot) { if (flip(v, st.slot)) { updateCard(); return; } return; }
  if (cook.step && cook.step.t === "batch" && cook.step.v.indexOf(v.id) >= 0 && !cook.step.pour) { batchAdd(cook.step, v); return; }
  if (stirVessel(v)) return;
  if (!fromAlert) tell("Nothing to stir yet!", null);
}
function vesselDown(v, e) {
  e.preventDefault();
  var s = cook && cook.step; if (!s) return;
  if (s.t === "batch" && s.pour && s.v.indexOf(v.id) >= 0 && !vesselStatus(v).act) { holdStart(v); return; }
  if ((s.t === "pour" || s.t === "water") && s.v === v.id) { holdStart(); return; }
  if (s.t === "brush" && s.v.indexOf(v.id) >= 0) {           // brush butter on: drag back and forth
    startGesture(e, { mode: "shake", len: 22, count: function () { brushPan(s, v); }, tap: function () { tell("Drag left and right to brush the butter on.", null, true); nudge(); } });
    return;
  }
  startGesture(e, { mode: "circle", thr: 2.6,                 // stir: draw circles in the pan
    center: function () { var p = screenOf(v.icx, v.icy), r = view.getBoundingClientRect(); return { x: p.x + r.left, y: p.y + r.top }; },
    count: function () { if (stirVessel(v)) updateCard(); },
    move: function (a) {                                      // the spoon follows your circles
      if (!(v.items.length || v.liquid || v.pasta)) return;
      v.follow = Date.now(); v.spoon.getAnimations().forEach(function (x) { x.cancel(); });
      v.spoon.setAttribute("opacity", 1);
      v.spoon.style.transform = "translate(" + (Math.cos(a) * v.irx * .55).toFixed(1) + "px," + (Math.sin(a) * v.iry * .55).toFixed(1) + "px)";
      clearTimeout(v.spoonT); v.spoonT = setTimeout(function () { v.spoon.setAttribute("opacity", 0); v.spoon.style.transform = ""; }, 700);
    },
    tap: function () { vesselTap(v); } });
}
function vesselTap(v) {        // a tap flips, takes off, or lays down a tortilla; stirring needs circles
  if (!cook) return;
  var st = vesselStatus(v), s = cook.step;
  if (st.slot) { if (flip(v, st.slot)) updateCard(); return; }
  if (s && s.t === "batch" && s.v.indexOf(v.id) >= 0 && !s.pour) { batchAdd(s, v); return; }
  if (s && s.t === "lid" && s.v === v.id) { STEPS.lid.act(s); updateCard(); return; }
  if (s && s.t === "drain" && s.v === v.id && v.pasta && v.pasta.c >= v.pasta.secs * .9) { STEPS.drain.act(s); updateCard(); return; }
  if (s && s.t === "drain" && s.v === v.id && v.pasta) { tell("Taste a strand... still crunchy! Wait for the gold band.", null, true); return; }
  if (v.items.length || v.liquid || v.pasta) { tell("Draw circles in the " + (v.type === "pot" ? "pot" : "pan") + " to stir!", null, true); nudge(); }
}

// ---------- drawing what changed ----------
function renderVessel(v, dt) {
  v.flames.style.opacity = v.knob ? 1 : 0;
  v.oilEl.setAttribute("opacity", v.oil ? (v.items.length || v.liquid || v.slots.length ? .2 : .3 + v.temp * .2) : 0);
  v.shimmer.setAttribute("opacity", v.oil && !v.items.length && !v.liquid && !v.slots.length && v.temp > .45 ? clamp((v.temp - .45) * 2, 0, .8) : 0);
  // liquid level and color
  if (v.liquid) {
    var lc = v.liquid.color;
    if (v.timer) lc = lerpC(v.liquid.color, "#8e2817", v.timer.t / v.timer.secs);
    v.liqEl.setAttribute("fill", lc);
    v.liqEl.setAttribute("cy", v.icy + 2 + (1 - v.liquid.level) * 6);
  } else if (v.water) {
    v.liqEl.setAttribute("fill", v.pasta ? "#d8d6c2" : "#a9c9d6");
    v.liqEl.setAttribute("opacity", .9);
    v.liqEl.setAttribute("cy", v.icy + 4 + (1 - v.water) * 16);
  }
  // pieces change color as they cook
  v.items.forEach(function (it) {
    var col = it.burnt ? BURNT : it.c < it.secs ? lerpC(it.raw, it.done, it.c / it.secs) : lerpC(it.done, BURNT, (it.c - it.secs - it.keep) / (it.burn * 1.4));
    if (col !== it.col) { it.col = col; it.pieces.forEach(function (p) { p.sh.setAttribute("fill", col); }); }
    if (v.liquid) it.pieces.forEach(function (p, i) { p.g.style.opacity = i % 3 ? .85 : 0; });
  });
  v.slots.forEach(paintFlip);
  // spaghetti softens and sinks
  if (v.pasta && v.sticks) {
    var soft = clamp(v.pasta.c / (v.pasta.secs * .5), 0, 1);
    v.sticks.forEach(function (s) {
      var len = 50 * (1 - soft), lean = s.lean * (1 + soft * 3);
      s.el.setAttribute("x2", s.x + lean * (1 - soft * .3)); s.el.setAttribute("y2", v.icy - len);
      s.el.setAttribute("opacity", soft > .97 ? 0 : 1);
    });
    v.pastaIn.setAttribute("opacity", soft);
  }
  // bubbles, sizzle, steam and smoke
  var st = vesselStatus(v), burning = st.c !== undefined && !st.soft && st.c > st.secs + st.keep;
  var bubbleRate = v.water ? (v.boiling ? 14 : v.temp > .5 ? (v.temp - .5) * 12 : 0) : v.liquid ? v.temp * 7 : 0;
  var spitRate = (v.items.length && !v.liquid) || v.slots.length ? Math.max(0, v.temp - .4) * 14 : 0;
  var flipBurn = st.slot && flipStage(st.slot) >= 2;
  burning = burning || flipBurn;
  if (burning && !v.burnWarn) { v.burnWarn = true; tell(st.slot ? (st.slot.side ? "It's burning! Take it off!" : "Something's burning! Flip it!") : "It's starting to burn! Move on or turn the heat down.", "oops", true); }
  if (!burning) v.burnWarn = false;
  var smokeRate = burning ? 6 : v.stir >= 1 && !v.water ? 1.5 : 0;
  v.spawn.b += bubbleRate * dt; v.spawn.s += spitRate * dt; v.spawn.k += smokeRate * dt;
  while (v.spawn.b >= 1) { v.spawn.b--; bubble(v); }
  while (v.spawn.s >= 1) { v.spawn.s--; spit(v); }
  while (v.spawn.k >= 1) { v.spawn.k--; smoke(v, burning && st.c > st.secs + st.keep + st.burn * .5); }
  v.steam.setAttribute("opacity", clamp((v.water || v.liquid ? v.temp * 1.2 : (v.items.length || v.slots.length) ? v.temp * .6 : 0), 0, 1));
  v.lidG.querySelector(".lidwob").classList.toggle("lid", v.lid && v.temp > .2);
  // the bar above it
  var bar = v.bar, f = v.barFill;
  bar.classList.remove("ready", "burning", "timer", "heat");
  if (st.timer !== undefined) { bar.hidden = false; bar.classList.add("timer"); f.style.width = st.timer * 100 + "%"; }
  else if (st.heat !== undefined) { bar.hidden = false; bar.classList.add("heat"); f.style.width = clamp(st.heat, 0, 1) * 100 + "%"; }
  else if (st.c !== undefined) {
    bar.hidden = false;
    if (st.c < st.secs) f.style.width = st.c / st.secs * 100 + "%";
    else if (st.c < st.secs + st.keep) { bar.classList.add("ready"); f.style.width = (1 - (st.c - st.secs) / st.keep) * 100 + "%"; }
    else { bar.classList.add("burning"); f.style.width = "100%"; }
  } else bar.hidden = true;
  var al = st.act;
  if (al !== v.shownAlert) {
    v.shownAlert = al;
    v.alertBtn.hidden = !al;
    if (al) {
      v.alertBtn.textContent = al;
      v.alertBtn.setAttribute("aria-label", al.replace("!", "") + " the " + vName(v) + " " + (v.type === "pot" ? "pot" : "pan"));
      anim(v.alertBtn, [{ transform: "scale(.4)", opacity: 0 }, { transform: "scale(1.12)", offset: .6 }, { transform: "none", opacity: 1 }], { duration: 320, easing: EASE_OUT_CURVE });
    }
  }
  v.alertBtn.classList.toggle("hot", burning || (st.slot && flipStage(st.slot) >= 2) || v.scorch > .3);
}
function bubble(v) {
  if (v.bubblesG.childElementCount > 24) return;
  var s = spotIn(v, 8), r = v.water ? rnd(1.2, 2.6) : rnd(1.5, 3.5);
  var b = S("circle", { cx: s.x, cy: v.water ? v.icy + 4 + (1 - v.water) * 16 + rnd(-v.iry * .6, v.iry * .6) : s.y, r: r, fill: "none", stroke: v.water ? "#e8f2f5" : tint(v.liquid.color, .25), "stroke-width": 1 }, v.bubblesG);
  anim(b, [{ transform: "scale(.2)", opacity: 0 }, { transform: "scale(1)", opacity: 1, offset: .7 }, { transform: "scale(1.3)", opacity: 0 }], { duration: rnd(500, 900) });
  setTimeout(function () { b.remove(); }, reduceMotion ? 0 : 900);
}
function spit(v) {
  if (v.fx.childElementCount > 30) return;
  var x = v.icx + rnd(-v.irx * .7, v.irx * .7), d = S("circle", { cx: x, cy: v.icy, r: rnd(.7, 1.3), fill: "#f7e7a8" }, v.fx);
  anim(d, [{ transform: "none", opacity: 1 }, { transform: "translate(" + rnd(-6, 6) + "px," + rnd(-20, -8) + "px)", opacity: 1, offset: .5 }, { transform: "translate(" + rnd(-10, 10) + "px,-2px)", opacity: 0 }], { duration: rnd(300, 520), easing: "ease-out" });
  setTimeout(function () { d.remove(); }, reduceMotion ? 0 : 540);
}
function smoke(v, dark) {
  if (v.fx.childElementCount > 40) return;
  var x = v.icx + rnd(-v.irx * .5, v.irx * .5), d = S("circle", { cx: x, cy: v.icy - 4, r: dark ? 7 : 5, fill: dark ? "#4a423b" : "#a8a097", opacity: .7 }, v.fx);
  anim(d, [{ transform: "none", opacity: dark ? .8 : .6 }, { transform: "translate(" + rnd(-12, 12) + "px,-56px) scale(3.2)", opacity: 0 }], { duration: rnd(1200, 1800), easing: "ease-out" });
  setTimeout(function () { d.remove(); }, reduceMotion ? 0 : 1800);
}

// ---------- the plate and the cutting board ----------
function drawStack() {       // pancakes or tortillas pile up on the plate
  var g = cookStation.querySelector("#cStack"); g.innerHTML = "";
  cook.stack.forEach(function (s, i) {
    var P = FLIP[s.kind], y = PLATE.cy - 3 - i * (s.kind === "pancake" ? 4.5 : 2), rx = s.kind === "pancake" ? 26 * s.size : 34;
    S("ellipse", { cx: PLATE.cx, cy: y + 2, rx: rx, ry: 6, fill: tint(sideColor(s, 1), -.15) }, g);
    S("ellipse", { cx: PLATE.cx, cy: y, rx: rx, ry: 6, fill: sideColor(s, 0) }, g);
    if (s.kind === "tortilla") for (var k = 0; k < 5; k++) S("ellipse", { cx: PLATE.cx + rnd(-24, 24), cy: y + rnd(-3, 3), rx: 2.4, ry: 1.2, fill: "#a8742e", opacity: .7 }, g);
  });
}
function drawBoard() {
  var g = cookStation.querySelector("#cBoard"); g.innerHTML = "";
  if (!cook.board.length && !cook.boardOn) return;
  S("rect", { x: BOARD.x - 4, y: 585, width: 62, height: 4, rx: 2, fill: "#000", opacity: .2 }, g);
  S("rect", { x: BOARD.x - 2, y: 576, width: 58, height: 10, rx: 4, fill: "url(#ckWood)" }, g);
  S("rect", { x: BOARD.x - 2, y: 576, width: 58, height: 3, rx: 1.5, fill: "#e6b57c" }, g);
  if (cook.sliceN) {                                  // slicing: cut pieces lean apart, dashed lines show the next cuts
    var n = cook.sliceN, k = cook.sliceK, w = 48 / (n + 1), x0 = BOARD.x + 4, i;
    for (i = 0; i < k; i++) S("rect", { x: x0 + i * w - (k - i) * .9, y: 569, width: w - 1.4, height: 7, rx: 1.6, fill: "#c98a46", stroke: "#8a5a2a", "stroke-width": .8, transform: "rotate(-8 " + (x0 + i * w) + " 576)" }, g);
    if (k <= n) {
      S("rect", { x: x0 + k * w, y: 569, width: 48 - k * w, height: 7, rx: 3, fill: "#c98a46", stroke: "#8a5a2a", "stroke-width": .8 }, g);
      S("rect", { x: x0 + k * w + 1, y: 570, width: 48 - k * w - 2, height: 2, rx: 1, fill: "#f2dcc0", opacity: .7 }, g);
    }
    for (i = k + 1; i <= n; i++) {
      var lg = S("g", { "class": "cutline" + (i === k + 1 ? " cut-active" : "") }, g);
      S("line", { x1: x0 + i * w, y1: 560, x2: x0 + i * w, y2: 579, stroke: "#1d140c", "stroke-width": 2.4, opacity: .35 }, lg);
      S("line", { "class": "cl-top", x1: x0 + i * w, y1: 560, x2: x0 + i * w, y2: 579, stroke: "#fffdf6", "stroke-width": 1.2, "stroke-dasharray": "3 2.4" }, lg);
    }
  } else cook.board.forEach(function (s, i) {
    S("path", { d: "M" + (BOARD.cx - 16 + i * 14) + " 576q2-7 12-6q10-1 14 3q2 4-4 4z", fill: sideColor(s, 0), stroke: "#8a5a2a", "stroke-width": 1 }, g);
  });
}
// one layer of the finished dish on the plate
function plateLayer(word, th) {
  var g = S("g", {}, cookStation.querySelector("#cPlate")), x = PLATE.cx, y = PLATE.cy - 4 - cook.plateH, i;
  var w = word.toLowerCase();
  var dots = function (n, col, rx, ry, r, kind) {
    for (var k = 0; k < n; k++) {
      var a = Math.random() * 6.28, d = Math.sqrt(Math.random());
      var px = x + Math.cos(a) * d * rx, py = y + Math.sin(a) * d * ry;
      if (kind === "strip") S("rect", { x: px - 5, y: py - 1, width: 10, height: 2.4, rx: 1.2, fill: col, transform: "rotate(" + rnd(-40, 40) + " " + px + " " + py + ")" }, g);
      else if (kind === "string") S("path", { d: "M" + px + " " + py + "q3-4 6 0", stroke: col, "stroke-width": 1.6, fill: "none", "stroke-linecap": "round" }, g);
      else if (kind === "cube") S("rect", { x: px - 2.2, y: py - 2, width: 4.4, height: 4, rx: 1, fill: col, stroke: tint(col, -.25), "stroke-width": .6 }, g);
      else S("circle", { cx: px, cy: py, r: r, fill: col }, g);
    }
  };
  if (w === "pasta") {
    S("ellipse", { cx: x, cy: y + 1, rx: 26, ry: 6, fill: "#e3c57a" }, g);
    for (i = 0; i < 12; i++) S("path", { d: "M" + (x - 24 + rnd(0, 6)) + " " + (y + rnd(-4, 4)) + "q8 -6 16 0t16 0t14 0", stroke: i % 2 ? "#efd796" : "#d9b86a", "stroke-width": 1.8, fill: "none", "stroke-linecap": "round" }, g);
    cook.plateH += 3;
  } else if (w === "sauce" || w === "pan") {
    var L = cook.vessels.L, col = L && L.liquid ? lerpC(L.liquid.color, "#8e2817", L.timer ? L.timer.t / L.timer.secs : 0) : "#b5762c";
    S("path", { d: "M" + (x - 17) + " " + (y + 2) + "q2-9 17-9q15 0 17 9q-17 4-34 0z", fill: col }, g);
    if (L) L.items.forEach(function (it, k) { dots(5, it.burnt ? BURNT : it.done, 12, 3, 1.4, "cube"); });
    if (L && L.lid) { L.lid = false; anim(L.lidG, [{ transform: "none", opacity: 1 }, { transform: "translate(30px,-50px) rotate(14deg)", opacity: 0 }], { duration: 500, easing: EASE_OUT_CURVE }); L.lidG.setAttribute("opacity", 0); }
    if (L) { anim(L.liqEl, [{ opacity: 1 }, { opacity: .35 }], { duration: 500, fill: "forwards" }); L.items.forEach(function (it) { it.pieces.forEach(function (p) { p.g.style.opacity = 0; }); }); }
    cook.plateH += 3;
  } else if (/parmesan|cheese/.test(w)) dots(16, "#f3e3a2", 18, 4, 1, "string");
  else if (w === "tortilla") { S("ellipse", { cx: x, cy: y + 1, rx: 32, ry: 7, fill: "#efdcae", stroke: "#d9bd84" }, g); dots(6, "#a8742e", 26, 5, 1.4); cook.plateH += 1; }
  else if (w === "chicken") { dots(9, "#c98a46", 18, 4, 0, "strip"); cook.board = []; cook.sliceN = 0; cook.boardOn = false; drawBoard(); cook.plateH += 2; }
  else if (/lettuce/.test(w)) dots(16, "#8cc35a", 20, 4, 0, "strip");
  else if (/tomato/.test(w)) dots(10, "#d8352a", 16, 3.5, 0, "cube");
  else if (/salsa/.test(w)) { dots(5, "#c3361f", 10, 2.5, 2.6); dots(5, "#5d7a4a", 10, 2.5, .9); }
  else if (/sour cream|yogurt|cream/.test(w)) S("path", { d: "M" + (x - 6) + " " + (y - 2) + "q6-7 12 0q-6 3-12 0z", fill: "#fbfaf2", stroke: "#e2d9c4", "stroke-width": .8 }, g);
  else if (/lime|lemon/.test(w)) { S("path", { d: "M" + (x + 26) + " " + (y + 3) + "a8 8 0 0 1 14 -4z", fill: "#a9d26a", stroke: "#5d8a3a", "stroke-width": 1.6 }, g); }
  else if (/syrup|honey/.test(w)) { /* drawn by the drizzle */ }
  else { var c2 = th && th.bowl ? th.bowl : th && th.art ? (th.art.c || "#c9a04f") : "#c9a04f"; dots(10, /^#[0-9a-f]{6}$/i.test(c2) ? c2 : "#c9a04f", 16, 3.5, 0, "cube"); }
  anim(g, [{ transform: "translateY(-24px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 360, easing: "cubic-bezier(0.34,1.4,0.64,1)" });
}
function nextLayer(s) {
  for (var i = s.at || 0; i < s.layers.length; i++) {
    var w = s.layers[i];
    if (w === "pasta") { if (!cook.has.pasta) { s.at = i + 1; continue; } if (cook.has.pastaPlated) { s.at = i + 1; continue; } return { i: i, w: w }; }
    if (w === "sauce" || w === "pan") { if (!cook.vessels.L || (!cook.vessels.L.liquid && !cook.vessels.L.items.length)) { s.at = i + 1; continue; } return { i: i, w: w }; }
    if (w === "flipped") { s.at = i + 1; continue; }
    if (w === "chicken" && cook.board.length) return { i: i, w: w };
    var th = /^tr\d+$/.test(w) ? trayById(w) : trayFind(w);
    if (th && !th.used) return { i: i, w: th.name, tray: th };
    if (w === "tortilla" && cook.stack.length) { s.at = i + 1; continue; }
    s.at = i + 1;
  }
  return null;
}
function plateNext(s, th) {
  var nx = nextLayer(s);
  if (!nx) return;
  if (th && nx.tray !== th) { tell("Let's add the " + (nx.tray ? nx.tray.label : nx.w).toLowerCase() + " first.", null, true); wiggle(th.btn); return; }
  s.at = nx.i + 1;
  if (nx.tray) { useTray(nx.tray); flyTray(nx.tray, PLATE.cx, PLATE.cy - 10, function () { plateLayer(nx.w, nx.tray); }); }
  else { if (nx.w === "pasta") cook.has.pastaPlated = true; plateLayer(nx.w); }
  s.done = (s.done || 0) + 1;
}
function wiggle(el) { anim(el, [{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(-4px)" }, { transform: "none" }], { duration: 320 }); }

// ---------- holding to pour: oil, water, batter, syrup ----------
var hold = null;
function holdStart(v2) {
  var s = cook && cook.step; if (!s || hold || s.poured || s.finished) return;
  var v, target;
  if (s.t === "pour" || s.t === "water") v = cook.vessels[s.v];
  else if (s.t === "batch" && s.pour) {
    if (v2 && freeSlot(v2, s.kind) >= 0) v = v2;
    else v = s.v.map(function (id) { return cook.vessels[id]; }).filter(function (x) { return freeSlot(x, s.kind) >= 0; })[0];
    if (!v) { tell("Both pans are full. Flip or take one off first!", null, true); return; }
    if (cook.made >= s.count) return;
    if (v.temp < .45) { tell("Wait for the pan to heat up first.", null, true); return; }
  } else if (s.t !== "drizzle") return;
  hold = { v: v, level: s.t === "batch" ? 0 : s.level || 0, s: s, last: performance.now() };
  actionBtn.classList.add("pouring");
  var src = cookStation.querySelector("#cSrc"), x, y;
  if (s.t === "drizzle") { x = PLATE.cx + 34; y = PLATE.cy - 70; }
  else { x = v.cx + 34; y = v.rimY - 58; }
  if (s.t === "batch") {               // a ladle of batter
    src.innerHTML = '<g><path d="M' + (x - 14) + ' ' + y + 'a14 9 0 0 0 28 0z" fill="#b8c1c7"/><ellipse cx="' + x + '" cy="' + y + '" rx="14" ry="4" fill="#f1dba0"/><rect x="' + (x + 12) + '" y="' + (y - 36) + '" width="4" height="38" rx="2" fill="#8a949a" transform="rotate(20 ' + (x + 14) + ' ' + y + ')"/></g>';
  } else if (s.t === "water") {
    src.innerHTML = '<g><path d="M' + (x - 14) + ' ' + (y - 22) + 'h26l-3 44h-20z" fill="rgba(225,238,242,.55)" stroke="#9fb6be" stroke-width="2"/><rect x="' + (x - 11) + '" y="' + (y - 4) + '" width="20" height="24" fill="#a9c9d6" opacity=".8"/><path d="M' + (x + 12) + ' ' + (y - 16) + 'q10 2 8 14q-2 8-8 8" stroke="#9fb6be" stroke-width="3" fill="none"/></g>';
  } else {
    var th = stepItems(s)[0], art = th ? (th.art || groceryFor(th.name)) : groceryFor(s.t === "drizzle" ? "Maple syrup" : "Olive oil");
    src.innerHTML = drawGrocery(Object.assign({}, art, { noShadow: true }), ' x="' + (x - 26) + '" y="' + (y - 26) + '" width="52" height="52"');
  }
  src.style.transformOrigin = x + "px " + y + "px";
  src.style.transition = "transform 220ms var(--ease-out), opacity 160ms";
  src.style.opacity = 1;
  src.style.transform = "rotate(" + (s.t === "batch" ? -70 : -120) + "deg)";
  var col = s.t === "water" ? "#a9c9d6" : s.t === "batch" ? "#f1dba0" : s.t === "drizzle" ? "#b5692a" : "#d6b24a";
  var mouth = s.t === "batch" ? { x: x - 6, y: y + 6 } : { x: x - 21, y: y + 12 };
  var stream = cookStation.querySelector("#cStream");
  stream.setAttribute("fill", col); stream.setAttribute("x", mouth.x - 2); stream.setAttribute("y", mouth.y);
  var floor = s.t === "drizzle" ? PLATE.cy - 8 - cook.stack.length * 4.5 : s.t === "batch" ? v.icy : v.icy + 2;
  stream.setAttribute("height", Math.max(0, floor - mouth.y)); stream.setAttribute("opacity", .95);
  if (s.t === "batch") { hold.slot = addFlip(v, "pancake", .25); }
  (function tick(now) {
    if (!hold) return;
    now = performance.now(); var dt = Math.max(0, Math.min(.1, (now - hold.last) / 1000)); hold.last = now;
    hold.level = Math.min(1.05, hold.level + dt * (s.t === "batch" ? .9 : .6));
    if (s.t === "pour") v.oil = hold.level > .1 ? 1 : 0;
    if (s.t === "water") v.water = clamp(hold.level, 0, 1);
    if (hold.slot) { var k = .3 + hold.level * .9; hold.slot.size = k; hold.slot.base.setAttribute("rx", FLIP.pancake.rx * k); hold.slot.base.setAttribute("ry", FLIP.pancake.ry * k); }
    if (s.t === "drizzle") drawSyrup(hold.level);
    setMeter(hold.level);
    if (hold.level >= 1.05) { holdEnd(); return; }
    requestAnimationFrame(tick);
  })(hold.last);
}
function holdEnd() {
  if (!hold) return;
  var h = hold, s = h.s; hold = null;
  actionBtn.classList.remove("pouring");
  var src = cookStation.querySelector("#cSrc"); src.style.transform = "none"; src.style.opacity = 0;
  cookStation.querySelector("#cStream").setAttribute("opacity", 0);
  var lo = s.target - .09, hi = s.target + .09;
  if (s.t === "batch") {
    if (h.level < .35) { tell("That one's tiny! Pour a little longer next time.", "oops"); }
    else if (h.level > .85) { tell("Whoa, a big one! That's okay.", "oops"); }
    else tell(oneOf(["Perfect circle!", "Nice pour!", "Just the right size!"]), "happy");
    cook.made++;
    if (cook.made === 1) stepItems(s).forEach(useTray);
    updateCard();
    return;
  }
  if (h.level < lo) { tell("A little more! Hold again to keep pouring.", null, true); hold = null; s.level = h.level; return; }
  if (h.level > hi) mistake("A little too much " + (s.t === "water" ? "water" : s.t === "drizzle" ? "syrup" : "oil") + ".", "Watch the gold line and let go as it gets close.");
  else tell(oneOf(["Right on the line!", "Perfect pour!", "Spot on!"]), "happy");
  s.poured = true;
  stepItems(s).forEach(useTray);
}
function drawSyrup(level) {
  var g = cookStation.querySelector("#cSyrup"), top = PLATE.cy - 6 - cook.stack.length * 4.5;
  g.innerHTML = "";
  S("ellipse", { cx: PLATE.cx, cy: top, rx: 18 * clamp(level * 1.3, 0, 1), ry: 4 * clamp(level * 1.3, 0, 1), fill: "#b5692a", opacity: .9 }, g);
  for (var i = 0; i < Math.floor(level * 6); i++) {
    var x = PLATE.cx - 22 + i * 9;
    S("path", { d: "M" + x + " " + top + "q1 " + (6 + i % 3 * 4) + " 0 " + (8 + i % 3 * 6), stroke: "#b5692a", "stroke-width": 2.4, "stroke-linecap": "round", fill: "none", opacity: .9 }, g);
  }
}

// ---------- the steps ----------
function hotEnough(v, s) { return v.type === "pot" && v.water ? v.boiling : v.liquid ? true : v.temp >= .45; }   // stirring into a sauce needs no extra heat
var STEPS = {
  knob: {
    label: function (s) { return "Tap the " + vName(cook.vessels[s.v]) + " knob until it says " + LEVELS[s.level]; },
    hint: function (s) { return "It's on " + LEVELS[cook.vessels[s.v].knob] + " now. Each tap turns it up one notch."; },
    act: function (s) { turnKnob(cook.vessels[s.v], 1); },
    done: function (s) { return cook.vessels[s.v].knob === s.level; }
  },
  pour: {
    hold: true, label: function () { return "Press and hold the pan to pour"; },
    hint: function (s) { return "Let go at the gold line. Keyboard: hold Space."; },
    start: function (s) { s.target = rnd(.45, .75); },
    done: function (s) { return s.poured; }
  },
  water: { hold: true, label: function () { return "Press and hold the pot to fill it"; }, hint: function () { return "Let go at the gold line. Keyboard: hold Space."; }, start: function (s) { s.target = rnd(.5, .78); }, done: function (s) { return s.poured; } },
  add: {
    label: function (s) { var n = stepItems(s)[0]; return n ? "Tap the " + (n.short || n.label).toLowerCase() + " on the counter" : "Adding…"; },
    hint: function (s) { return (s.hot ? (cook.vessels[s.v].type === "pot" ? "The water must be boiling first. " : "Wait for the pan to get hot first. ") : "") + "Keyboard: Space."; },
    act: function (s, th) {
      var v = cook.vessels[s.v], items = stepItems(s);
      th = th || items[0]; if (!th) return;
      if (s.hot && !hotEnough(v)) { tell(v.type === "pot" ? "Wait until the water is boiling!" : "The pan isn't hot yet. Wait for the shimmer!", null, true); return; }
      useTray(th);
      flyTray(th, v.cx, v.icy, function () { addToVessel(v, th); if (cook.step === s) updateCard(); });
      s.adding = (s.adding || 0) + 1;
    },
    done: function (s) { return !stepItems(s).length && !cook.flying; },
    meter: function (s) { var v = cook.vessels[s.v]; return s.hot && !hotEnough(v) ? { v: v.type === "pot" ? v.temp / .88 * .9 : v.temp / .45 * .5, zone: [.5, 1] } : null; }
  },
  cook: {
    label: function () { return "Draw circles in the pan to stir"; },
    hint: function (s) { return "Keep it moving so nothing sticks. Keyboard: Space."; },
    act: function (s) { stirVessel(cook.vessels[s.v]); },
    done: function (s) { var its = cookItems(s); return its.length ? its.every(function (it) { return it.c >= it.secs; }) : true; },
    meter: function (s) { var its = cookItems(s); return { v: its.length ? Math.min.apply(null, its.map(function (it) { return it.c / it.secs; })) : 1 }; }
  },
  lid: {
    label: function () { return "Tap the pan to put the lid on"; }, hint: function () { return "A lid keeps the heat in so it simmers. Keyboard: Space."; },
    act: function (s) {
      var v = cook.vessels[s.v]; if (v.lid) return;
      v.lid = true; v.timer = { secs: s.secs || 24, t: 0, done: false };
      v.lidG.setAttribute("opacity", 1);
      anim(v.lidG, [{ transform: "translateY(-60px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 520, easing: EASE_OUT_CURVE });
    },
    done: function (s) { return cook.vessels[s.v].lid; }
  },
  wait: {
    label: function (s) { var v = cook.vessels[s.v]; return v.stir >= 1 ? "Draw circles to stir the sauce" : "Simmering…"; },
    hint: function (s) { return "Stir whenever it asks. Keyboard: Space."; },
    act: function (s) { stirVessel(cook.vessels[s.v]); },
    done: function (s) { var v = cook.vessels[s.v]; return !v.timer || v.timer.done; },
    meter: function (s) { var v = cook.vessels[s.v]; return { v: v.timer ? v.timer.t / v.timer.secs : 1 }; }
  },
  boil: {
    label: function (s) { var v = cook.vessels[s.v]; return v.knob < 3 ? "Tap the right knob up to High" : "Waiting for big bubbles…"; },
    hint: function () { return "Water only boils on high. Look for big, fast bubbles."; },
    act: function (s) { var v = cook.vessels[s.v]; if (v.knob < 3) turnKnob(v, 0, 3); else tell("A watched pot never boils... almost there!", null, true); },
    done: function (s) { return cook.vessels[s.v].boiling; },
    meter: function (s) { var v = cook.vessels[s.v]; return { v: v.temp / .88, zone: [.97, 1] }; }
  },
  drain: {
    label: function (s) { var p = cook.vessels[s.v].pasta; return p && p.c >= p.secs * .9 ? "Tap the pot to drain it" : "Cooking… drain in the gold band"; },
    hint: function () { return "Tender, with a little bite. Draw circles in the pot if it asks for a stir. Keyboard: Space."; },
    act: function (s) {
      var v = cook.vessels[s.v], p = v.pasta; if (!p) return;
      if (p.c < p.secs * .9) { tell("Taste a strand... still crunchy! A little longer.", null, true); return; }
      if (p.c > p.secs + p.keep) mistake("The spaghetti got a little mushy.", "Start tasting pasta a minute before the package time.");
      else tell("Al dente! Perfect.", "happy", true);
      drainPot(v); s.drained = true;
    },
    done: function (s) { return s.drained; },
    meter: function (s) { var p = cook.vessels[s.v].pasta, tot = p ? p.secs + p.keep + 4 : 1; return { v: p ? p.c / tot : 1, zone: p ? [p.secs / tot, (p.secs + p.keep) / tot] : null }; }
  },
  place: {
    label: function (s) { var n = stepItems(s)[0]; return "Tap the " + (n ? (n.short || n.label).toLowerCase() : "food") + " on the counter"; },
    hint: function () { return "Wait for the pan to get hot first. Keyboard: Space."; },
    act: function (s) {
      var v = cook.vessels[s.v], th = stepItems(s)[0];
      if (!hotEnough(v)) { tell("The pan isn't hot yet. Wait for the shimmer!", null, true); return; }
      if (th) useTray(th);
      var go = function () { addFlip(v, "chicken"); addFlip(v, "chicken"); s.placed = true; tell("Tssss! Lay it down and leave it alone to brown.", "happy", true); if (cook.step === s) updateCard(); };
      if (th) flyTray(th, v.cx, v.icy, go); else go();
    },
    done: function (s) { return s.placed; },
    meter: function (s) { var v = cook.vessels[s.v]; return !hotEnough(v) ? { v: v.temp / .45 * .5, zone: [.5, 1] } : null; }
  },
  batch: {
    hold: function (s) { return s.pour && batchMode(s) === "add"; },
    label: function (s) { var m = batchMode(s), k = " (" + Math.min(s.count, cook.made + 1) + " of " + s.count + ")"; return m === "add" ? (s.pour ? "Press and hold a pan to pour" + k : "Tap a pan to add a tortilla" + k) : m === "wait" ? "Cooking… watch for the bubbles" : "Tap the " + s.kind + " to " + (m === "Flip!" ? "flip it" : "take it off"); },
    hint: function (s) { return (s.pour ? "Flip when bubbles pop on top, then tap again to take it off." : "Flip when brown spots show, then tap again to take it off.") + " Keyboard: Space."; },
    start: function (s) { cook.made = 0; s.taken0 = cook.stack.length; },
    act: function (s) {
      var m = batchMode(s);
      if (m === "Flip!" || m === "Take off!") { var b = urgentSlot(s); flip(b.v, b.s); updateCard(); return; }
      if (m === "add" && !s.pour) { var v = s.v.map(function (id) { return cook.vessels[id]; }).filter(function (x) { return freeSlot(x, s.kind) >= 0; })[0]; if (v) batchAdd(s, v); return; }
      if (m === "wait") tell(s.kind === "pancake" ? "Watch for bubbles on top!" : "Almost ready to flip!", null);
    },
    done: function (s) { return cook.stack.length - s.taken0 >= s.count; },
    meter: function (s) { return { v: (cook.stack.length - s.taken0) / s.count }; }
  },
  finish: {
    label: function (s) { var st = vesselStatus(cook.vessels[s.v]); return st.act === "Flip!" ? "Tap the chicken to flip it" : st.act === "Take off!" ? "Tap the chicken to take it off" : "Searing… flip when golden"; },
    hint: function () { return "Golden on both sides, and 165°F (74°C) inside. Keyboard: Space."; },
    act: function (s) { var v = cook.vessels[s.v], st = vesselStatus(v); if (st.slot) flip(v, st.slot); },
    done: function (s) { return !cook.vessels[s.v].slots.length; },
    meter: function (s) { var v = cook.vessels[s.v], st = vesselStatus(v); return st.slot ? { v: (st.slot.side + Math.min(1, st.slot.c[st.slot.side] / FLIP.chicken.secs)) / 2 } : { v: 1 }; }
  },
  off: {
    label: function () { return "Tap each knob to Off"; }, hint: function () { return "Always turn the burners off when you're done. Keyboard: Space."; },
    act: function () { ["L", "R"].forEach(function (id) { var v = cook.vessels[id]; if (v && v.knob) turnKnob(v, 0, 0); }); },
    done: function () { return ["L", "R"].every(function (id) { return !cook.vessels[id] || !cook.vessels[id].knob; }); }
  },
  brush: {
    label: function () { return "Swipe left and right across each pan"; }, hint: function () { return "A thin layer of butter keeps pancakes from sticking. Keyboard: Space."; },
    start: function (s) { s.counts = {}; s.v.forEach(function (id) { s.counts[id] = 0; }); },
    act: function (s) { var id = s.v.filter(function (k) { return s.counts[k] < 3; })[0]; if (id) brushPan(s, cook.vessels[id]); },
    done: function (s) { return s.v.every(function (k) { return s.counts[k] >= 3; }); },
    meter: function (s) { var n = 0; s.v.forEach(function (k) { n += s.counts[k]; }); return { v: n / (s.v.length * 3) }; }
  },
  slice: {
    label: function () { return "Tap the glowing line to slice"; }, hint: function (s) { return "One line at a time, " + (s.n + 1) + " slices. Keyboard: Space."; },
    start: function (s) { cook.boardOn = true; cook.sliceN = s.n; cook.sliceK = 0; s.k = 0; drawBoard(); },
    act: function (s) {
      if (s.k >= s.n) return;
      s.k++; cook.sliceK = s.k;
      var kn = S("g", { "class": "mv" }, cookStation.querySelector("#cBoard"));
      var x = sliceX(s.k) - 3;
      S("path", { d: "M" + (x - 2) + " 574l2-30h6l-1 30z", fill: "url(#ckSteel)", stroke: "#8a949a" }, kn);
      S("rect", { x: x - 1, y: 528, width: 7, height: 18, rx: 3, fill: "#7a4a2a" }, kn);
      anim(kn, [{ transform: "translateY(-14px)" }, { transform: "none", offset: .4 }, { transform: "translateY(-14px)", opacity: 0 }], { duration: 300 });
      setTimeout(function () { drawBoard(); }, reduceMotion ? 0 : 140);
    },
    done: function (s) { return s.k >= s.n; },
    meter: function (s) { return { v: s.k / s.n }; }
  },
  plate: {
    label: function (s) { var nx = nextLayer(s); return !nx ? "All done!" : nx.tray ? "Tap the " + (nx.tray.short || nx.tray.label).toLowerCase() + " on the counter" : "Tap the plate to add the " + nx.w; },
    hint: function () { return "Build it one layer at a time. Keyboard: Space."; },
    start: function (s) { s.at = 0; s.done = 0; s.total = s.layers.length; cook.plateH = cook.stack.length * (cook.stack[0] && cook.stack[0].kind === "pancake" ? 4.5 : 2); },
    act: function (s, th) { plateNext(s, th); },
    done: function (s) { return !nextLayer(s); },
    meter: function (s) { return { v: (s.at || 0) / s.layers.length }; }
  },
  drizzle: {
    hold: true, label: function () { return "Press and hold the plate to drizzle"; }, hint: function () { return "Let go at the gold line. Keyboard: hold Space."; },
    start: function (s) { s.target = rnd(.5, .75); },
    done: function (s) { return s.poured; }
  }
};
function cookItems(s) {
  var v = cook.vessels[s.v];
  return v.items.filter(function (it) { return (s.items || []).some(function (w) { return it.name.toLowerCase().indexOf(w) >= 0; }) || (s.ids || []).some(function (id) { var t = trayById(id); return t && t.name === it.name; }); });
}
function urgentSlot(s) {
  var best = null;
  s.v.forEach(function (id) {
    var v = cook.vessels[id];
    v.slots.forEach(function (sl) { if (sl.off) return; var st = flipStage(sl); if (st >= 1 && (!best || st > best.st || (st === best.st && sl.c[sl.side] > best.s.c[best.s.side]))) best = { v: v, s: sl, st: st }; });
  });
  return best;
}
function batchMode(s) {            // pouring / adding comes first; flips are done by tapping the food or its bubble
  if (cook.made < s.count && s.v.some(function (id) { return freeSlot(cook.vessels[id], s.kind) >= 0; })) return "add";
  var b = urgentSlot(s);
  if (b) return b.s.side ? "Take off!" : "Flip!";
  return "wait";
}
function batchAdd(s, v) {
  if (cook.made >= s.count) { tell("That's all of them!", null); return; }
  if (!hotEnough(v)) { tell("Let the pan heat up first.", null, true); return; }
  if (freeSlot(v, s.kind) < 0) { tell("This pan is full!", null, true); return; }
  addFlip(v, s.kind); cook.made++;
  if (cook.made === 1) { var th = stepItems(s)[0]; if (th) useTray(th); }
  updateCard();
}
function brushPan(s, v) {
  if (!s.counts || s.counts[v.id] >= 3) return;
  s.counts[v.id]++;
  var b = S("g", { "class": "mv" }, v.fx);
  S("rect", { x: v.cx - 2, y: v.icy - 44, width: 5, height: 36, rx: 2.5, fill: "#a0673b" }, b);
  S("path", { d: "M" + (v.cx - 7) + " " + (v.icy - 10) + "h15l-2 9h-11z", fill: "#e6d3a3" }, b);
  anim(b, [{ transform: "translateX(-26px)" }, { transform: "translateX(26px)" }, { transform: "translateX(-10px)" }], { duration: 420 });
  setTimeout(function () { b.remove(); }, reduceMotion ? 0 : 440);
  v.oil = 1; v.oilEl.setAttribute("fill", "#f2d36b");
  updateCard();
}
function drainPot(v) {
  anim(v.body, [{ transform: "none" }, { transform: "translate(40px,-30px) rotate(28deg)", offset: .4 }, { transform: "translate(40px,-30px) rotate(28deg)", offset: .7 }, { transform: "none" }], { duration: 1300, easing: EASE_MOVE });
  for (var i = 0; i < 10; i++) setTimeout(function () { smoke(v, false); }, i * 90);
  setTimeout(function () {
    v.water = 0; v.pasta = null; v.pastaOut.innerHTML = ""; v.pastaIn.setAttribute("opacity", 0);
    v.liqEl.setAttribute("opacity", 0); v.boiling = false; v.boilT = 0;
    cook.has.pasta = true; cook.has.pastaPlated = true; plateLayer("pasta");
  }, reduceMotion ? 0 : 700);
}

// ---------- tickets, card and the flow ----------
function startCook(things) {
  var recipe = gather.recipe;
  cook = { vessels: {}, i: -1, step: null, mistakes: [], t0: Date.now(), stack: [], board: [], has: {}, plateH: 0, made: 0, last: performance.now() };
  buildTray(things);
  var plan = buildCookPlan(recipe, cook.tray);
  cook.plan = plan;
  cook.steps = plan.steps.map(function (s) { return Object.assign({}, s); });
  cookStation.querySelector("#cVessels").innerHTML = ""; cookStation.querySelector("#cKnobs").innerHTML = "";
  ["#cPlate", "#cStack", "#cBoard", "#cSyrup"].forEach(function (q) { cookStation.querySelector(q).innerHTML = ""; });
  [].forEach.call(cookOverlay.querySelectorAll(".vbar,.valert,.knob-btn"), function (e) { e.remove(); });
  [].forEach.call(cookStation.querySelectorAll("defs clipPath[id^=vclip]"), function (e) { e.remove(); });
  ["L", "R"].forEach(function (id) { if (plan.vessels[id]) cook.vessels[id] = makeVessel(id, plan.vessels[id]); });
  kitchenEl.classList.add("cooking-stove");
  moveCamera(COOK_CAM, 1700);
  say("To the stove! Food keeps cooking while you work, so keep an eye on every pan.", "hop");
  later(function () {
    cookStation.removeAttribute("hidden"); cookOverlay.hidden = false;
    prepHud.hidden = false; prepHud.classList.add("cooking"); trayEl.hidden = false;
    $("results").hidden = true; $("taskCard").hidden = false;
    ticketsEl.innerHTML = "";
    cook.steps.forEach(function (s) {
      var li = document.createElement("li");
      li.className = "ticket paper";
      li.innerHTML = cookIcon(s.t) + '<span class="t-name"></span><span class="t-time"><i></i></span><span class="visually-hidden t-state"></span>';
      li.querySelector(".t-name").textContent = shortTitle(s);
      s.ticket = li; ticketsEl.appendChild(li);
    });
    anim(trayEl, [{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }], { duration: 360, easing: EASE_OUT_CURVE });
    anim($("taskCard"), [{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: EASE_OUT_CURVE });
    nextCookStep();
    cook.last = performance.now();
    cook.raf = requestAnimationFrame(cookLoop);
  }, 1750);
}
function shortTitle(s) {
  var t = s.title;
  return t.length > 30 ? t.slice(0, 28).replace(/\s+\S*$/, "") + "…" : t;
}
function nextCookStep() {
  cook.i++;
  if (cook.step && cook.step.ticket) { var old = cook.step.ticket; old.classList.remove("now"); }
  if (cook.i >= cook.steps.length) { finishCook(); return; }
  var s = cook.step = cook.steps[cook.i], H = STEPS[s.t];
  s.start = Date.now();
  var wantCam = CLOSE_STEPS[s.t] ? PLATE_CAM : COOK_CAM;
  if (frame !== wantCam) { moveCamera(wantCam, 1100); s.start += 1100; }
  if (H.start) H.start(s);
  var bar = s.ticket.querySelector(".t-time i");                     // every step gets 10 seconds on its ticket
  bar.style.animation = "none"; bar.offsetWidth; bar.style.animation = "drain 10s linear forwards";
  if (window.attnReset) attnReset();
  [].forEach.call(ticketsEl.children, function (li, i) { li.classList.toggle("later", i > cook.i + 5); li.classList.toggle("gone", i < cook.i - 1); });
  s.ticket.classList.add("now");
  $("taskStep").textContent = "Step " + (cook.i + 1) + " of " + cook.steps.length;
  $("taskTitle").textContent = s.title;
  updateCard(true);
  markNeeded();
  ["L", "R"].forEach(function (id) { var v = cook.vessels[id]; if (v) v.knobBtn.classList.toggle("need", s.t === "knob" && s.v === id || s.t === "off" && v.knob > 0); });
  if (s.tip && cook.i > 0) tell(s.tip, null, true);
  else if (s.tip) setTimeout(function () { tell(s.tip, null, true); }, 2400);
}
function updateCard(first) {
  var s = cook && cook.step; if (!s) return;
  var H = STEPS[s.t];
  var hint = H.hint(s) + (s.real ? " In a real kitchen: " + s.real + "." : "");
  if ($("taskHint").textContent !== hint) $("taskHint").textContent = hint;
  var lbl = H.label(s);
  if (actionBtn.textContent !== lbl) actionBtn.textContent = lbl;
  var holdNow = typeof H.hold === "function" ? H.hold(s) : !!H.hold;
  actionBtn.dataset.hold = holdNow ? "1" : "";
  var m = H.meter ? H.meter(s) : null, pourStep = s.t === "pour" || s.t === "water" || s.t === "drizzle";
  taskMeter.hidden = !m && !pourStep;
  taskMeter.classList.toggle("hold", pourStep);
  var zone = pourStep ? [s.target - .09, s.target + .09] : m && m.zone;
  meterZone.hidden = !zone;
  if (zone) { meterZone.style.left = zone[0] * 100 + "%"; meterZone.style.width = (zone[1] - zone[0]) * 100 + "%"; }
  if (m && !hold) setMeter(m.v);
  if (pourStep && first) setMeter(0);
  var amt = $("taskAmount");
  amt.hidden = !(pourStep && s.real);
  if (pourStep && s.real) amt.textContent = s.real;
  markNeeded();
}
function completeCookStep(s) {
  s.finished = true; s.end = Date.now();
  s.ticket.classList.remove("now"); s.ticket.classList.add("done");
  s.ticket.querySelector(".t-state").textContent = " (done)";
  anim(s.ticket, [{ transform: "scale(1.12)" }, { transform: "" }], { duration: 260, easing: EASE_OUT_CURVE });
  cook.step = null;
  setTimeout(function () { if (cook) nextCookStep(); }, reduceMotion ? 0 : 600);
}
function mistake(msg, tip) {
  if (!cook) return;
  var same = cook.mistakes.filter(function (m) { return m.msg === msg; }).length;
  if (same >= 2) { tell(msg, "oops"); return; }                 // the same slip only counts twice
  cook.mistakes.push({ msg: msg, tip: tip });
  tell(msg + " It happens! " + (tip || ""), "oops", true);
}

// ---------- the loop ----------
var uiT = 0;
function cookLoop(now) {
  if (!cook) return;
  var dt = Math.min(.1, (now - cook.last) / 1000); cook.last = now;
  for (var id in cook.vessels) { tickVessel(cook.vessels[id], dt); renderVessel(cook.vessels[id], dt); }
  uiT += dt;
  if (uiT > .12) {
    uiT = 0;
    var s = cook.step;
    if (s && !s.finished) {
      updateCard();
      if (STEPS[s.t].done(s)) completeCookStep(s);
    }
  }
  cook.raf = requestAnimationFrame(cookLoop);
}

// ---------- the end: stars, tips, then dinner on the table ----------
function finishCook() {
  cancelAnimationFrame(cook.raf);
  var n = cook.mistakes.length, stars = n === 0 ? 3 : n <= 2 ? 2 : 1;
  var secs = Math.round((Date.now() - cook.t0) / 1000), time = Math.floor(secs / 60) + ":" + ("0" + secs % 60).slice(-2);
  $("taskCard").hidden = true; trayEl.hidden = true;
  $("resultsTitle").textContent = gather.recipe.name + "!";
  $("stars").innerHTML = [0, 1, 2].map(function (i) { return '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4l6 13 14 1.5-10.5 9.5 3 14L24 35l-12.5 7 3-14L4 18.5 18 17z" fill="' + (i < stars ? "#e0b558" : "#e9dcc0") + '" stroke="' + (i < stars ? "#9a7533" : "#cdb994") + '" stroke-width="2.5" stroke-linejoin="round"/></svg>'; }).join("");
  $("stars").setAttribute("aria-label", stars + " out of 3 stars");
  $("resultLine").textContent = "Cooked in " + time + (n ? " with " + n + " little slip" + (n > 1 ? "s" : "") + "." : " with no mistakes!");
  var tips = $("resultTips"); tips.innerHTML = "";
  var seen = {};
  cook.mistakes.forEach(function (m) { if (seen[m.tip] || tips.children.length >= 3) return; seen[m.tip] = 1; var li = document.createElement("li"); li.textContent = m.tip; tips.appendChild(li); });
  tips.hidden = !tips.children.length;
  $("serveLine").hidden = false; cook.served = false;
  $("results").hidden = false;
  [].forEach.call($("stars").children, function (st, i) {
    anim(st, [{ transform: "scale(.6)", opacity: 0 }, { transform: "scale(1.15)", offset: .7 }, { transform: "none", opacity: 1 }], { duration: 420, delay: 200 + i * 160, easing: EASE_OUT_CURVE, fill: "backwards" });
  });
  $("resultsTitle").focus({ preventScroll: true });
  say(stars === 3 ? "Three stars! You're ready to cook this for real." : stars === 2 ? "Two stars! Really nice cooking." : "You did it! Every cook burns something sometimes.", "happy");
}
function serveDish() {
  if (!cook) return;
  var dish = cookStation.querySelector("#cPlate").cloneNode(true), stack = cookStation.querySelector("#cStack").cloneNode(true), syr = cookStation.querySelector("#cSyrup").cloneNode(true);
  prepHud.hidden = true; prepHud.classList.remove("cooking"); $("serveLine").hidden = true; $("resultTips").hidden = true; cook.served = true;
  cookStation.setAttribute("hidden", ""); cookOverlay.hidden = true;
  // the finished plate sits on the dining table (the plate there is at 1714, 606)
  var t = $("tableDish"); t.innerHTML = "";
  var g = S("g", { transform: "translate(" + (1714 - PLATE.cx) + " " + (604 - PLATE.cy) + ")" }, t);
  [stack, dish, syr].forEach(function (n) { n.removeAttribute("id"); g.appendChild(n); });
  t.removeAttribute("hidden");
  kitchenEl.classList.remove("cooking-stove");
  moveCamera(null, 1700);
  var name = gather.recipe.name;
  later(function () {
    kitchenEl.classList.remove("gathering"); view.classList.remove("gathering");
    fitWorld(); kitchenFocus(true);
    say("Dinner is served! " + name + " is on the table. Now you're ready to make it for real.", "wave");
    anim(t, [{ opacity: 0, transform: "translateY(-12px)" }, { opacity: 1, transform: "none" }], { duration: 500, easing: EASE_OUT_CURVE });
    var back = $("changeRecipe"); if (back) back.focus({ preventScroll: true });
  }, 1750);
  cook = null;
}
function stopCook() {
  if (cook) cancelAnimationFrame(cook.raf);
  cook = null; hold = null;
  cookStation.setAttribute("hidden", ""); cookOverlay.hidden = true;
  if (trayEl) trayEl.hidden = true;
  prepHud.classList.remove("cooking");
  $("serveLine").hidden = true; $("resultTips").hidden = true;
  kitchenEl.classList.remove("cooking-stove");
  var t = $("tableDish"); if (t) { t.innerHTML = ""; t.setAttribute("hidden", ""); }
}

// ---------- controls ----------
function trayClick(th) {
  var s = cook && cook.step; if (!s || th.used) return;
  var need = stepItems(s);
  if ((s.t === "add") && need.indexOf(th) >= 0) { STEPS.add.act(s, th); return; }
  if (s.t === "place" && need.indexOf(th) >= 0) { STEPS.place.act(s); return; }
  if (s.t === "plate") { plateNext(s, th); return; }
  wiggle(th.btn);
  tell("Not yet! We'll use the " + th.label.toLowerCase() + " later.", null, true);
}
function cookPrimary() {                 // keyboard: Space does one move of the current step
  var s = cook && cook.step; if (!s) return;
  STEPS[s.t].act && STEPS[s.t].act(s);
  updateCard();
}
document.addEventListener("keydown", function (e) {
  if (!cook || e.key !== " " || /input|textarea|button/i.test(e.target.tagName)) return;
  if (!cook.step && cook.served === false) { e.preventDefault(); serveDish(); return; }
  if (!cook.step) return;
  e.preventDefault();
  if (actionBtn.dataset.hold) { if (!e.repeat) holdStart(); }
  else if (!e.repeat) cookPrimary();
});
document.addEventListener("keyup", function (e) { if (cook && e.key === " ") holdEnd(); });
document.addEventListener("pointerup", function () { if (cook && hold) holdEnd(); });
function sliceX(i) { return BOARD.x + 4 + 48 / (cook.sliceN + 1) * i; }
cookStation.querySelector("#cBoardHit").addEventListener("pointerdown", function (e) {
  var s = cook && cook.step; if (!s || s.t !== "slice") return;
  e.preventDefault();
  var pt = cookStation.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
  var p = pt.matrixTransform(cookStation.getScreenCTM().inverse());
  if (Math.abs(p.x - sliceX(s.k + 1)) <= Math.max(4, 48 / (s.n + 1) * .6)) STEPS.slice.act(s);
  else { tell("Tap the glowing dashed line to slice!", null, true); nudge(); }
});
cookStation.querySelector("#cPlateHit").addEventListener("pointerdown", function (e) {
  if (!cook) return;
  e.preventDefault();
  if (!cook.step && cook.served === false) { serveDish(); return; }
  var s = cook.step; if (!s) return;
  if (s.t === "drizzle") { holdStart(); return; }
  if (s.t === "plate") { var nx = nextLayer(s); if (nx && !nx.tray) { plateNext(s); updateCard(); } else { tell("Tap the glowing ingredient on the counter.", null, true); nudge(); } return; }
});
