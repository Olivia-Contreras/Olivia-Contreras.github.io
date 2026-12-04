// =====================================================================
//  STEP 2 OF THE GAME: PREP
//  The camera glides from the fridge to the left counter. Each prep task from the
//  recipe gets an order ticket; the player does them one after another (never chooses).
//  Tap jobs: chop, dice, mince, slice, shred, cut, grate, crack, season, open a can.
//  Hold job: measure (let go at the line). Stir job: whisk/mix (tap, or draw circles in the bowl).
// =====================================================================
var PREP_CAM = { x: 560, y: 340, w: 640 };       // the props sit left of the task card
var station = document.getElementById("station");
var stScene = document.getElementById("stScene");
var prepHud = document.getElementById("prepHud");
var ticketsEl = document.getElementById("tickets");
var actionBtn = document.getElementById("actionBtn");
var meterFill = document.getElementById("meterFill");
var meterZone = document.getElementById("meterZone");
var taskMeter = document.getElementById("taskMeter");
var prep = null;
function $(id) { return document.getElementById(id); }
function rnd(a, b) { return a + Math.random() * (b - a); }
var SVGNS = "http://www.w3.org/2000/svg";
function addSvg(parent, markup) {           // add svg markup to a group and return the new element
  var g = document.createElementNS(SVGNS, "g");
  g.innerHTML = markup; parent.appendChild(g); return g;
}
function anim(el, frames, opts) { if (!reduceMotion && el) return el.animate(frames, opts); }

// ---------- ticket icons (simple line drawings) ----------
var ICONS = {
  knife: '<path d="M3 20L15 8l3 3L6 21z" fill="currentColor" opacity=".25"/><path d="M3 20L15 8l3 3L6 21zM15 8l3-3a2 2 0 0 1 3 3l-3 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  grate: '<path d="M7 4h10l2 17H5z M10 8h1M13 8h1M10 11h1M13 11h1M10 14h1M13 14h1M10 17h1M13 17h1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  mix: '<path d="M3 11h18a9 7 0 0 1-18 0z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M14 3l-3 11M10 5c3 1 4 4 2 8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  measure: '<path d="M5 5h12l-1 15H6z M17 8h2a2 2 0 0 1 0 6h-2.5 M8 10h3M8 14h3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>',
  crack: '<path d="M12 3c4 0 7 6 7 10a7 7 0 0 1-14 0c0-4 3-10 7-10z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7 12l2.5-2 2 2.5 2.5-2.5 2.5 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  season: '<path d="M8 9h8v12H8z M9 5h6v4H9z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="11" cy="7" r=".9" fill="currentColor"/><circle cx="13" cy="7" r=".9" fill="currentColor"/>',
  open: '<ellipse cx="12" cy="7" rx="7" ry="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5 7v11c0 1.5 3 2.5 7 2.5s7-1 7-2.5V7" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5 12h14" stroke="currentColor" stroke-width="1.8"/>'
};
function iconFor(t) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[t.type === "knife" ? "knife" : t.type] + '</svg>'; }

// ---------- props, drawn in kitchen units (counter top at y 588) ----------
function boardSVG() {
  return '<rect x="672" y="588" width="276" height="5" rx="2.5" fill="#000" opacity=".2"/>' +
    '<rect x="676" y="574" width="268" height="16" rx="6" fill="url(#stWood)"/>' +
    '<rect x="676" y="574" width="268" height="4" rx="2" fill="#e6b57c"/><circle cx="930" cy="583" r="3.5" fill="#7a4a2a"/>';
}
function knifeSVG() {
  return '<g class="mv" id="knifeArm" style="transform:translate(836px,574px);transition:transform 140ms var(--ease-out)">' +
    '<g class="mv" id="knife" style="transform:translateY(-44px)">' +
    '<path d="M-17 0Q0 5 17 0L18-74L-17-79Z" fill="url(#stSteel)" stroke="#8a949a" stroke-width="1.5"/>' +
    '<path d="M-15-4Q0 0 15-4" stroke="#fff" stroke-opacity=".7" stroke-width="2" fill="none"/>' +
    '<rect x="-10" y="-126" width="22" height="50" rx="9" fill="#7a4a2a"/><rect x="-6" y="-122" width="5" height="42" rx="2.5" fill="#a0673b"/>' +
    '<circle cx="1" cy="-112" r="2.6" fill="#c9a04f"/><circle cx="1" cy="-92" r="2.6" fill="#c9a04f"/></g></g>';
}
function bowlSVG() {
  return '<ellipse cx="760" cy="589" rx="74" ry="5" fill="#000" opacity=".2"/>' +
    '<path d="M680 512Q684 586 760 588Q836 586 840 512Z" fill="url(#stBowl)"/>' +
    '<path d="M689 544Q760 560 831 544" stroke="#6f8a5e" stroke-width="7" fill="none"/>' +
    '<ellipse cx="760" cy="512" rx="80" ry="13" fill="#e4d6b8"/>' +
    '<g id="bowlIn" clip-path="url(#bowlClip)"><ellipse id="bowlBase" cx="760" cy="515" rx="72" ry="10" fill="#e4d6b8"/><g id="blobs" class="mv" style="transform-origin:760px 515px"></g></g>' +
    '<ellipse cx="760" cy="512" rx="80" ry="13" fill="none" stroke="#cdb994" stroke-width="3"/>';
}
function lyingItem(p, x, size) {        // an ingredient lying on the board, bottom at y 574
  var long = ["carrot", "celery", "banana", "box"].indexOf(p.art.kind) >= 0;
  var art = drawGrocery(Object.assign({}, p.art, { noShadow: true }), ' x="' + (x - size / 2) + '" y="' + (574 - size * 57 / 64) + '" width="' + size + '" height="' + size + '"');
  return long ? '<g transform="translate(0 ' + size * .4 + ') rotate(-90 ' + x + ' ' + (574 - size / 2) + ')">' + art + '</g>' : art;
}

// ---------- start prep ----------
function startPrep() {
  var plan = buildPrepTasks(gather.pairs, gather.steps);
  prep = { tasks: plan.tasks, used: plan.used, i: -1, t0: Date.now(), late: 0, overpours: 0, task: null };
  if (!prep.tasks.length) {
    say("Nothing needs prepping for this one! Next up: cooking.", "hop");
    later(function () { endPrep(); }, 1200);
    return;
  }
  // the raw ingredients step aside while you work; the camera moves to the left counter
  anim(counterItemsEl, [{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: "forwards" });
  later(function () { counterItemsEl.hidden = true; counterItemsEl.getAnimations().forEach(function (a) { a.cancel(); }); }, 420);
  moveCamera(PREP_CAM, 1500);
  say("Now let's prep! I'll hand you each job. Follow the tickets.", "hop");
  later(function () {
    ticketsEl.innerHTML = "";
    prep.tasks.forEach(function (t, i) {
      var li = document.createElement("li");
      li.className = "ticket paper";
      li.innerHTML = iconFor(t) + '<span class="t-name"></span><span class="t-time"><i></i></span><span class="visually-hidden t-state"></span>';
      li.querySelector(".t-name").textContent = t.short.charAt(0).toUpperCase() + t.short.slice(1);
      t.ticket = li; ticketsEl.appendChild(li);
    });
    prepHud.hidden = false; station.removeAttribute("hidden");
    $("taskCard").hidden = false; $("results").hidden = true;
    [].forEach.call(ticketsEl.children, function (li, i) {   // the tickets slide in, Overcooked style
      anim(li, [{ opacity: 0, transform: "translateX(48px)" }, { opacity: 1 }], { duration: 320, delay: i * 70, easing: EASE_OUT_CURVE, fill: "backwards" });
    });
    anim($("taskCard"), [{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: EASE_OUT_CURVE });
    nextTask();
  }, 1550);
}

// ---------- one task at a time ----------
function nextTask() {
  prep.i++;
  if (prep.i >= prep.tasks.length) { finishPrep(); return; }
  var t = prep.task = prep.tasks[prep.i];
  t.done = 0; t.start = Date.now(); t.pour = 0;
  [].forEach.call(ticketsEl.children, function (li) { li.classList.remove("now"); });
  t.ticket.classList.add("now");
  var bar = t.ticket.querySelector(".t-time i");
  bar.style.animation = "none"; bar.offsetWidth; bar.style.animation = "drain " + t.budget + "s linear forwards";

  $("taskStep").textContent = "Task " + (prep.i + 1) + " of " + prep.tasks.length;
  $("taskTitle").textContent = t.title;
  taskMeter.classList.toggle("hold", t.type === "measure");
  meterZone.hidden = t.type !== "measure";
  $("taskAmount").hidden = t.type !== "measure";
  actionBtn.textContent = {
    knife: "Tap the glowing line", grate: "Swipe the cheese down the grater", mix: "Draw circles in the bowl", open: "Draw circles on the can",
    season: "Swipe left and right to shake", crack: "Tap the egg", measure: "Press and hold the cup to pour" }[t.type] || t.verb;
  var what = t.items[0] ? t.items[0].name.toLowerCase() : "";
  $("taskHint").textContent =
    t.type === "measure" ? "Let go when it reaches the gold band. Keyboard: hold Space." :
    t.type === "knife" ? "Cut on each dashed line, one at a time. Keyboard: Space." :
    t.type === "grate" ? "Drag the cheese down the grater, again and again. Keyboard: Space." :
    t.type === "mix" ? "Draw circles in the bowl to " + t.verb.toLowerCase() + ". Keyboard: Space." :
    t.type === "open" ? "Draw circles on the can to turn the opener. Keyboard: Space." :
    t.type === "season" ? "Drag left and right over the " + what + " to shake. Keyboard: Space." :
    "Click the egg to tap it on the bowl, or press Space.";
  setMeter(0);
  drawScene(t);
  if (t.type === "measure") startPourItem(t);
  if (prep.i > 0) say(introLine(t), null);
  if (window.attnReset) attnReset();
}
var INTROS = { knife: "Next: {t}!", grate: "Time to {t}.", mix: "Now {t}.", measure: "Let's {t}. Watch the line!", crack: "Gently now: {t}.", season: "{T}!", open: "Let's {t}." };
function introLine(t) { var s = INTROS[t.type] || "{T}."; return s.replace("{t}", t.title.charAt(0).toLowerCase() + t.title.slice(1)).replace("{T}", t.title); }

function setMeter(v) {
  v = Math.max(0, Math.min(1, v));
  meterFill.style.width = (v * 100) + "%";
  taskMeter.setAttribute("aria-valuenow", Math.round(v * 100));
}

// ---------- the scene for each kind of task ----------
function drawScene(t) {
  stScene.innerHTML = "";
  var p = t.items[0];
  if (t.type === "knife") {
    stScene.innerHTML = boardSVG() + '<g id="pile"></g><g clip-path="url(#cutClip)"><g class="sq" id="item">' + lyingItem(p, 770, 120) + '</g></g>' + knifeSVG();
    t.L = 712; t.R = 828; t.cut = t.R;
    $("cutRect").setAttribute("width", t.R + 30 - 600);
    // dashed lines show where to cut: one cut per line, starting from the end
    var lines = '<g id="cutLines">', step = (t.R - t.L) / (t.n + 1);
    for (var ci = 1; ci <= t.n; ci++) {
      var lx = t.R - step * ci;
      lines += '<g class="cutline" id="cl' + ci + '"><line x1="' + lx + '" y1="456" x2="' + lx + '" y2="578" stroke="#1d140c" stroke-width="3.5" opacity=".35"/>' +
        '<line class="cl-top" x1="' + lx + '" y1="456" x2="' + lx + '" y2="578" stroke="#fffdf6" stroke-width="1.6" stroke-dasharray="5 4"/></g>';
    }
    addSvg(stScene, lines + '</g>');
    markCutLine(t);
  } else if (t.type === "grate") {
    stScene.innerHTML = boardSVG() +
      '<path d="M806 452L866 452L874 574L798 574Z" fill="url(#stSteel)" stroke="#8a949a" stroke-width="2"/>' +
      (function () { var h = ""; for (var y = 468; y < 566; y += 12) for (var x = 814; x < 860; x += 11) h += '<rect x="' + (x + (y % 24 ? 4 : 0)) + '" y="' + y + '" width="6" height="3" rx="1.5" fill="#6f777c" opacity=".55"/>'; return h; })() +
      '<path d="M820 452q16-24 32 0" stroke="#7a4a2a" stroke-width="8" fill="none" stroke-linecap="round"/>' +
      '<g class="mv" id="cheeseMove"><g class="sq" id="cheese" style="transform-origin:50% 0%">' +
      '<path d="M812 476l8-6h46l-8 6z" fill="' + tint(t.color, .3) + '"/><rect x="812" y="476" width="46" height="44" rx="2" fill="' + t.color + '"/>' +
      '<path d="M858 476l8-6v44l-8 6z" fill="' + tint(t.color, -.2) + '"/></g></g><g id="mound"></g>';
  } else if (t.type === "mix" || t.type === "crack") {
    stScene.innerHTML = bowlSVG();
    var colors = t.type === "mix" ? t.colors : [];
    prep.bowlColors = t.type === "mix" ? colors.slice() : (prep.bowlColors || []);
    if (t.type === "mix") {
      colors.forEach(function (c, i) {
        var a = i / colors.length * Math.PI * 2;
        addSvg($("blobs"), '<ellipse cx="' + (760 + Math.cos(a) * 34) + '" cy="' + (515 + Math.sin(a) * 4) + '" rx="22" ry="6" fill="' + c + '"/>');
      });
      $("bowlBase").setAttribute("fill", colors.length ? tint(t.color, .1) : "#e4d6b8");
      addSvg(stScene, '<g class="mv" id="whisk"><rect x="756" y="410" width="9" height="62" rx="4.5" fill="#7a4a2a"/>' +
        '<g fill="none" stroke="#b8c1c7" stroke-width="2.5"><path d="M760 470c-16 14-14 40 0 46c14-6 16-32 0-46z"/><path d="M760 470c-8 14-7 40 0 46c7-6 8-32 0-46z"/></g></g>');
    } else {
      addSvg(stScene, '<g class="mv" id="egg"><ellipse cx="760" cy="462" rx="15" ry="19" fill="#fbf4e6" stroke="#e2d6be" stroke-width="1.5"/>' +
        '<ellipse cx="754" cy="455" rx="4" ry="6" fill="#fff" opacity=".7"/>' +
        '<path id="crackLine" d="M745 466l5-4 5 5 5-6 5 5 5-4 5 3" stroke="#8a7656" stroke-width="1.6" fill="none" stroke-dasharray="44" stroke-dashoffset="44"/></g>');
    }
  } else if (t.type === "measure") {
    stScene.innerHTML = bowlSVG() +
      '<g class="mv" id="mcup" style="transform-origin:896px 502px">' +
      '<rect id="mcFill" x="894" y="586" width="48" height="0" clip-path="url(#mcClip)" fill="#f4efe4"/>' +
      '<path d="M894 500h48l-4 88h-40z" fill="rgba(225,238,242,.4)" stroke="#9fb6be" stroke-width="2"/>' +
      '<path d="M942 512q16 4 12 30q-2 10-12 12" stroke="#9fb6be" stroke-width="5" fill="none"/>' +
      '<g stroke="#9fb6be" stroke-width="1.5"><path d="M896 565h8M896 544h12M896 523h8"/></g>' +
      '<rect id="mcZone" x="890" y="540" width="56" height="10" fill="rgba(201,160,79,.45)" stroke="#4a2b17" stroke-width="1.5"/></g>' +
      '<rect id="stream" x="914" y="456" width="6" height="0" rx="3" fill="#f4efe4" opacity="0"/>' +
      '<g class="mv" id="src" style="transform-origin:946px 432px"></g>';
    prep.bowlColors = [];
  } else if (t.type === "season") {
    stScene.innerHTML = boardSVG() + '<g class="sq" id="item">' + lyingItem(p, 790, 120) + '</g><g id="specks"></g>' +
      '<g class="mv" id="shaker" style="transform-origin:796px 440px"><g transform="rotate(160 796 440)">' +
      drawGrocery({ kind: "spice", c: "#b8461f", c2: "#3a2a1e", noShadow: true }, ' x="756" y="400" width="80" height="80"') + '</g></g>';
  } else if (t.type === "open") {
    stScene.innerHTML = boardSVG() + '<g transform="translate(0 15)">' + drawGrocery(Object.assign({}, p.art, { noShadow: true }), ' x="735" y="458" width="110" height="110"') +
      '<ellipse id="canInside" cx="790" cy="479" rx="24" ry="5" fill="' + t.color + '" opacity="0"/>' +
      '<g class="mv" id="lid"><ellipse cx="790" cy="479" rx="24" ry="5" fill="#dfe3e6" stroke="#aab1b6"/></g>' +
      '<g class="mv" id="opener" style="transform-origin:790px 478px">' +
      '<rect x="764" y="470" width="52" height="8" rx="4" fill="url(#stSteel)" stroke="#8a949a"/>' +
      '<circle cx="790" cy="466" r="10" fill="#c9a04f" stroke="#9a7533" stroke-width="2"/><rect x="788" y="438" width="5" height="28" rx="2.5" fill="#7a4a2a"/>' +
      '<circle cx="790" cy="438" r="5" fill="#7a4a2a"/></g></g>';
  }
}

// ---------- doing the work ----------
function act() {
  var t = prep && prep.task;
  if (!t || t.finished || t.type === "measure") return;
  t.done++;
  setMeter(t.done / t.n);
  var f = t.done / t.n;
  if (t.type === "knife") chop(t, f);
  else if (t.type === "grate") grate(t, f);
  else if (t.type === "mix") stir(t, f);
  else if (t.type === "crack") crack(t);
  else if (t.type === "season") shakeSeason(t);
  else if (t.type === "open") turn(t, f);
  if (t.done >= t.n) completeTask(t);
}

function cutX(t, i) { return t.R - (t.R - t.L) / (t.n + 1) * i; }
function markCutLine(t) {
  for (var i = 1; i <= t.n; i++) {
    var l = $("cl" + i); if (!l) continue;
    l.style.display = i <= t.done ? "none" : "";
    l.classList.toggle("cut-active", i === t.done + 1);
  }
}
function chop(t, f) {
  var x = cutX(t, t.done);
  markCutLine(t);
  t.cut = x;
  $("knifeArm").style.transform = "translate(" + x + "px,574px)";
  anim($("knife"), [{ transform: "translateY(-44px)" }, { transform: "translateY(0)", offset: .35 }, { transform: "translateY(-44px)" }],
    { duration: 260, delay: 60, easing: "cubic-bezier(0.55,0,0.45,1)" });
  setTimeout(function () {
    if (!$("pile") || !$("item")) return;                       // the player left prep mid-chop
    $("cutRect").setAttribute("width", Math.max(0, x - 600));
    anim($("item"), [{ transform: "scale(1.03,.95)" }, { transform: "none" }], { duration: 180, easing: EASE_OUT_CURVE });
    var count = t.piece === "dot" ? 6 : t.piece === "strip" ? 4 : t.piece === "wedge" ? 1 : 3;
    for (var i = 0; i < count; i++) addPiece($("pile"), t.piece, t.color, x, 520, 880, 936, t.done * count + i);
    if (t.done >= t.n) {                                        // the last cut: the end piece goes to the pile too
      $("cutRect").setAttribute("width", 0);
      for (var j = 0; j < count; j++) addPiece($("pile"), t.piece, t.color, t.L + 10, 520, 880, 936, (t.done + 1) * count + j);
    }
  }, reduceMotion ? 0 : 150);
}
function addPiece(pile, kind, c, fromX, fromY, x0, x1, n) {
  var x = rnd(x0, x1), y = 571 - Math.random() * Math.min(26, 4 + n * 1.1), d = tint(c, -.25), r = rnd(-40, 40), m;
  if (kind === "dot") m = '<circle cx="' + x + '" cy="' + y + '" r="2.4" fill="' + c + '" stroke="' + d + '" stroke-width=".8"/>';
  else if (kind === "strip") m = '<rect x="' + (x - 8) + '" y="' + y + '" width="16" height="3" rx="1.5" fill="' + c + '" transform="rotate(' + r / 2 + ' ' + x + ' ' + y + ')"/>';
  else if (kind === "disc") m = '<ellipse cx="' + x + '" cy="' + y + '" rx="7" ry="3.5" fill="' + c + '" stroke="' + d + '"/>';
  else if (kind === "wedge") m = '<path d="M' + (x - 10) + ' ' + y + 'a10 10 0 0 1 20 0z" fill="' + tint(c, .25) + '" stroke="' + d + '" stroke-width="2"/>';
  else if (kind === "string") m = '<path d="M' + x + ' ' + y + 'q4-6 8 0" stroke="' + c + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
  else m = '<rect x="' + (x - 4.5) + '" y="' + (y - 4) + '" width="9" height="8" rx="2" fill="' + c + '" stroke="' + d + '" stroke-width=".8" transform="rotate(' + r + ' ' + x + ' ' + y + ')"/>';
  var g = addSvg(pile, m);
  anim(g, [{ transform: "translate(" + (fromX - x) + "px," + (fromY - y) + "px)", opacity: .6 }, { transform: "translate(" + (fromX - x) * .4 + "px," + ((fromY - y) * .4 - 24) + "px)", offset: .5 }, { transform: "none", opacity: 1 }],
    { duration: 320, easing: EASE_OUT_CURVE });
}
function grate(t, f) {
  anim($("cheeseMove"), [{ transform: "none" }, { transform: "translateY(48px)" }, { transform: "none" }], { duration: 260, easing: "ease-in-out" });
  $("cheese").style.transform = "scaleY(" + (1 - f * .8) + ")";
  for (var i = 0; i < 4; i++) addPiece($("mound"), "string", t.color, 836, 560, 780, 900, t.done * 4 + i);
}
function orbitFrames(rx, ry, start) {          // keyframes that move a utensil once around a circle
  var f = [];
  for (var k = 0; k <= 12; k++) { var a = (start || 0) + k / 12 * Math.PI * 2; f.push({ transform: "translate(" + (Math.cos(a) * rx).toFixed(1) + "px," + (Math.sin(a) * ry).toFixed(1) + "px)" }); }
  return f;
}
function stir(t, f) {
  if (Date.now() - (t.follow || 0) > 250) anim($("whisk"), orbitFrames(30, 6), { duration: 480, easing: "linear" });
  var blobs = $("blobs");
  [].forEach.call(blobs.children, function (b, i) {
    var a = i / blobs.children.length * Math.PI * 2 + t.done * .7, e = b.firstChild;
    e.setAttribute("cx", 760 + Math.cos(a) * 34 * (1 - f * .6)); e.setAttribute("cy", 515 + Math.sin(a) * 4);
    b.style.opacity = Math.max(0, 1 - f * 1.1);
  });
}
function crack(t) {
  var line = $("crackLine");
  anim($("egg"), [{ transform: "none" }, { transform: "translateY(32px)", offset: .45 }, { transform: "none" }], { duration: 280, easing: "ease-in-out" });
  line.setAttribute("stroke-dashoffset", Math.max(0, 44 - t.done * 18));
  if (t.done >= t.n) {
    $("egg").style.opacity = 0;
    var drop = addSvg(stScene, '<ellipse cx="760" cy="515" rx="26" ry="6" fill="#fff8e8"/><circle cx="760" cy="514" r="8" fill="#f2b81c"/>');
    anim(drop, [{ transform: "translateY(-50px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 360, easing: "cubic-bezier(0.55,0,1,0.45)" });
    var shells = addSvg(stScene, '<path d="M744 462a16 14 0 0 1 16-14l-2 14z" fill="#fbf4e6" stroke="#e2d6be"/><path d="M776 462a16 14 0 0 0-16-14l2 14z" fill="#fbf4e6" stroke="#e2d6be"/>');
    anim(shells.firstChild, [{ transform: "none" }, { transform: "translate(-28px,-18px) rotate(-30deg)", opacity: 0 }], { duration: 500, fill: "forwards" });
    anim(shells.lastChild, [{ transform: "none" }, { transform: "translate(28px,-18px) rotate(30deg)", opacity: 0 }], { duration: 500, fill: "forwards" });
  }
}
function shakeSeason(t) {
  anim($("shaker"), [{ transform: "none" }, { transform: "rotate(-14deg)" }, { transform: "rotate(12deg)" }, { transform: "none" }], { duration: 260 });
  var colors = ["#b8461f", "#a8742e", "#e6d3a3", "#6b4a2a"];
  for (var i = 0; i < 6; i++) {
    var x = rnd(756, 826), y = rnd(512, 528);
    var g = addSvg($("specks"), '<circle cx="' + x + '" cy="' + y + '" r="1.8" fill="' + colors[i % 4] + '"/>');
    anim(g, [{ transform: "translate(" + (796 - x) + "px," + (476 - y) + "px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 300, delay: i * 25, easing: "cubic-bezier(0.55,0,1,0.45)", fill: "backwards" });
  }
}
function turn(t, f) {
  $("opener").style.transition = "transform 200ms var(--ease-out)";
  $("opener").style.transform = "rotate(" + t.done * 64 + "deg)";
  if (t.done >= t.n) {
    $("canInside").setAttribute("opacity", 1);
    anim($("lid"), [{ transform: "none" }, { transform: "translate(40px,-60px) rotate(40deg)", opacity: 0 }], { duration: 500, easing: EASE_OUT_CURVE, fill: "forwards" });
    anim($("opener"), [{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" });
  }
}

// ---------- measuring: hold to pour, let go at the band ----------
function startPourItem(t) {
  var p = t.items[t.pour];
  t.level = 0; t.target = rnd(.45, .78); t.zone = .09;
  var amt = amountOf(p.line);
  $("taskAmount").textContent = (amt ? amt + " " : "Some ") + p.name.toLowerCase() + " (" + (t.pour + 1) + " of " + t.items.length + ")";
  meterZone.style.left = ((t.target - t.zone) * 100) + "%";
  meterZone.style.width = (t.zone * 200) + "%";
  setMeter(0);
  var c = prepColor(p); t.fillColor = c;
  $("mcFill").setAttribute("fill", c); $("mcFill").setAttribute("height", 0); $("mcFill").setAttribute("y", 586);
  $("stream").setAttribute("fill", c);
  var zy = 586 - 84 * (t.target + t.zone);
  $("mcZone").setAttribute("y", zy); $("mcZone").setAttribute("height", 84 * t.zone * 2);
  $("src").innerHTML = drawGrocery(Object.assign({}, p.art, { noShadow: true }), ' x="914" y="400" width="64" height="64"');
  anim($("src"), [{ opacity: 0, transform: "translateY(-16px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: EASE_OUT_CURVE });
}
function pourDown() {
  var t = prep && prep.task;
  if (!t || t.type !== "measure" || t.pouring || t.finished || t.busy) return;
  t.pouring = true; actionBtn.classList.add("pouring");
  $("src").style.transition = "transform 220ms var(--ease-out)"; $("src").style.transform = "rotate(-120deg)";
  var last = performance.now();
  (function tick(now) {
    if (!t.pouring) return;
    now = performance.now(); var dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now;   // steady speed even on slow frames
    t.level = Math.min(1, t.level + dt * .8);
    var h = 84 * t.level;
    $("mcFill").setAttribute("height", h); $("mcFill").setAttribute("y", 586 - h);
    var s = $("stream"); s.setAttribute("opacity", 1); s.setAttribute("y", 452); s.setAttribute("height", Math.max(0, 586 - h - 452));
    setMeter(t.level);
    if (t.level >= 1) { pourUp(); return; }
    requestAnimationFrame(tick);
  })(last);
}
function pourUp() {
  var t = prep && prep.task;
  if (!t || !t.pouring) return;
  t.pouring = false; actionBtn.classList.remove("pouring");
  $("src").style.transform = "none"; $("stream").setAttribute("opacity", 0);
  if (t.level < t.target - t.zone) { say("A little more! Hold again to keep pouring.", null); return; }
  if (t.level > t.target + t.zone) { prep.overpours++; say("Oops, a bit too much. That's okay, it'll still taste great!", "oops"); }
  else say(["Right on the line!", "Perfect pour!", "Spot on!"][Math.floor(Math.random() * 3)], null);
  // tip the cup into the bowl
  t.busy = true;
  anim($("mcup"), [{ transform: "none" }, { transform: "translate(-96px,-40px) rotate(-100deg)", offset: .5 }, { transform: "translate(-96px,-40px) rotate(-100deg)", offset: .7 }, { transform: "none" }],
    { duration: 560, easing: EASE_MOVE });
  setTimeout(function () {
    if (prep.task !== t) return;
    prep.bowlColors.push(t.fillColor);
    var a = prep.bowlColors.length * 1.7;
    addSvg($("blobs"), '<ellipse cx="' + (760 + Math.cos(a) * 30) + '" cy="' + (515 + Math.sin(a) * 4) + '" rx="22" ry="6" fill="' + t.fillColor + '"/>');
    $("mcFill").setAttribute("height", 0);
  }, reduceMotion ? 0 : 280);
  setTimeout(function () {
    if (prep.task !== t) return;
    t.busy = false;
    t.pour++;
    if (t.pour >= t.items.length) { setMeter(1); completeTask(t); }
    else startPourItem(t);
  }, reduceMotion ? 0 : 600);
}

// ---------- finishing a task ----------
var PRAISE = { knife: ["Nice knife work!", "Look at that!", "Chef's kiss!"], grate: ["So fluffy!", "Perfectly grated!"], mix: ["Smooth and mixed!", "Nicely done!"],
  measure: ["All measured!", "Measured like a pro!"], crack: ["No shells. Perfect!", "Clean crack!"], season: ["Seasoned!", "Smells great already!"], open: ["Can's open!", "Pop!"] };
function completeTask(t) {
  t.finished = true; t.end = Date.now();
  var secs = (Date.now() - t.start) / 1000;
  if (secs > t.budget) prep.late++;
  t.ticket.classList.remove("now"); t.ticket.classList.add("done");
  t.ticket.querySelector(".t-state").textContent = " (done)";
  anim(t.ticket, [{ transform: "scale(1.12)" }, { transform: "" }], { duration: 260, easing: EASE_OUT_CURVE });
  var list = PRAISE[t.type] || ["Done!"];
  say(list[Math.floor(Math.random() * list.length)], prep.i === prep.tasks.length - 1 ? null : null);
  if (t.type === "mix") { var b = $("bowlBase"); if (b) b.setAttribute("fill", t.color); }
  later(nextTask, 900);
}

// ---------- the end of prep: stars, then back to the kitchen ----------
function finishPrep() {
  var mistakes = prep.late + prep.overpours;
  var stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
  var secs = Math.round((Date.now() - prep.t0) / 1000), time = Math.floor(secs / 60) + ":" + ("0" + secs % 60).slice(-2);
  $("taskCard").hidden = true;
  var starSvg = function (on) {
    return '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4l6 13 14 1.5-10.5 9.5 3 14L24 35l-12.5 7 3-14L4 18.5 18 17z" fill="' + (on ? "#e0b558" : "#e9dcc0") +
      '" stroke="' + (on ? "#9a7533" : "#cdb994") + '" stroke-width="2.5" stroke-linejoin="round"/></svg>';
  };
  $("stars").innerHTML = [0, 1, 2].map(function (i) { return starSvg(i < stars); }).join("");
  $("stars").setAttribute("aria-label", stars + " out of 3 stars");
  $("resultLine").textContent = "All " + prep.tasks.length + " jobs done in " + time + ".";
  $("resultsTitle").textContent = "Prep done!";
  if ($("resultTips")) { $("resultTips").hidden = true; $("serveLine").hidden = true; }
  $("results").hidden = false;
  [].forEach.call($("stars").children, function (s, i) {
    anim(s, [{ transform: "scale(.6)", opacity: 0 }, { transform: "scale(1.15)", offset: .7 }, { transform: "none", opacity: 1 }], { duration: 420, delay: 200 + i * 160, easing: EASE_OUT_CURVE, fill: "backwards" });
  });
  $("resultsTitle").focus({ preventScroll: true });
  say(stars === 3 ? "Three stars! You're a natural." : stars === 2 ? "Two stars! Great prepping." : "All prepped! Practice makes perfect.", "happy");
  later(endPrep, 3200);
}

function endPrep() {
  prepHud.hidden = true; station.setAttribute("hidden", ""); stScene.innerHTML = "";
  var things = [];
  if (prep) {
    // what's ready for the stove: little bowls of prepped food, then anything not used yet
    var PAST = { Chop: "Chopped", Dice: "Diced", Mince: "Minced", Slice: "Sliced", Shred: "Shredded", Grate: "Grated", Cut: "Cut" };
    var seasoned = prep.tasks.some(function (o) { return o.type === "season"; });
    prep.tasks.forEach(function (t) {
      if (t.type === "measure" || t.type === "crack") return;
      if (t.type === "mix" && prep.tasks.some(function (o) { return o.combine && o !== t; }) && !t.combine) return;
      if (t.type === "mix" && !t.combine && seasoned) return;            // the spice mix is already on the meat
      var p = t.items[0], what = p ? p.name.toLowerCase() : "";
      var names = t.items.map(function (x) { return x.name; });
      if (t.type === "open") { things.push({ art: p.art, name: p.name, names: names, label: "Opened " + what, short: shortLabel(p.name) }); return; }
      if (t.type === "season") { things.push({ art: p.art, name: p.name, names: names, label: "Seasoned " + what, short: shortLabel(p.name) }); return; }
      if (t.type === "mix") {
        var all = prep.tasks.reduce(function (a, o) { return o.type === "mix" || o.type === "crack" || o.type === "measure" ? a.concat(o.items.map(function (x) { return x.name; })) : a; }, []);
        var lbl = t.combine ? "Batter" : "Mixed " + t.short.replace(/^\w+ /, "");
        things.push({ bowl: t.color, name: lbl, names: all, label: lbl, short: t.combine ? "Batter" : "Mix" });
        return;
      }
      things.push({ bowl: t.color, name: p.name, names: names, label: PAST[t.verb] + " " + what, short: shortLabel(p.name) });
    });
    gather.needed.forEach(function (it) { if (!prep.used[it.name]) things.push({ art: it.art, name: it.name, names: [it.name], label: it.name, short: shortLabel(it.name) }); });
  }
  counterItemsEl.innerHTML = ""; counterItemsEl.hidden = true;
  prep = null;
  startCook(things);                                  // step 3: the camera glides along the counter to the stove
}
function shortLabel(n) { return n.length > 11 ? n.split(" ").slice(-1)[0] : n; }

// a small cream bowl (like the mixing bowl) holding prepped food
function prepBowlSVG(c) {
  return '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><ellipse cx="32" cy="60" rx="20" ry="3" fill="#000" opacity=".18"/>' +
    '<path d="M10 34Q12 57 32 58Q52 57 54 34Z" fill="#f1e5cb"/><path d="M13 44Q32 50 51 44" stroke="#6f8a5e" stroke-width="3" fill="none"/>' +
    '<ellipse cx="32" cy="34" rx="22" ry="5" fill="#e4d6b8"/><ellipse cx="32" cy="33" rx="17" ry="5" fill="' + c + '"/>' +
    '<g fill="' + tint(c, -.2) + '"><circle cx="25" cy="32" r="1.6"/><circle cx="33" cy="31" r="1.6"/><circle cx="39" cy="33" r="1.4"/></g>' +
    '<ellipse cx="32" cy="34" rx="22" ry="5" fill="none" stroke="#cdb994" stroke-width="1.5"/></svg>';
}

// ---------- controls ----------
// chopping, grating, mixing, shaking and opening are done with real hand movements on the counter;
// a keyboard press (Space) does one stroke for anyone who can't drag
var GESTURE_TASKS = { knife: "down", grate: "down", mix: "circle", open: "circle", season: "shake" };
// Space works even when the button isn't focused
document.addEventListener("keydown", function (e) {
  if (!prep || !prep.task || e.key !== " " || e.target === actionBtn || /input|textarea|button/i.test(e.target.tagName)) return;
  e.preventDefault();
  if (prep.task.type === "measure") { if (!e.repeat) pourDown(); } else if (!e.repeat) act();
});
document.addEventListener("keyup", function (e) {
  if (prep && prep.task && prep.task.type === "measure" && e.key === " " && e.target !== actionBtn) pourUp();
});
function stationPt(x, y) { var r = station.getBoundingClientRect(), k = r.width / 640; return { x: r.left + (x - 480) * k, y: r.top + (y - 340) * k }; }
station.addEventListener("pointerdown", function (e) {
  if (!prep || !prep.task || prep.task.finished) return;
  e.preventDefault();
  var t = prep.task, mode = GESTURE_TASKS[t.type];
  if (t.type === "measure") { pourDown(); return; }
  if (!mode) { act(); return; }                                    // cracking an egg is a tap
  if (t.type === "knife") {                                         // tap the glowing line to cut there
    var r = station.getBoundingClientRect(), k = r.width / 640, sx = 480 + (e.clientX - r.left) / k, sy = 340 + (e.clientY - r.top) / k;
    var gap = (t.R - t.L) / (t.n + 1), ax = cutX(t, t.done + 1);
    if (Math.abs(sx - ax) <= Math.max(7, gap * .55) && sy > 420 && sy < 600) act();
    else { say("Tap the glowing dashed line to cut!", null); nudge(); }
    return;
  }
  var c = t.type === "mix" ? [760, 515] : [790, 478];
  startGesture(e, { mode: mode, thr: 1.6, len: t.type === "grate" ? 36 : 44,
    center: function () { return stationPt(c[0], c[1]); },
    count: function () { if (prep && prep.task === t) act(); },
    move: t.type === "mix" ? function (a) {                         // the whisk follows your circles
      var w = $("whisk"); if (!w) return;
      t.follow = Date.now(); w.getAnimations().forEach(function (x) { x.cancel(); });
      w.style.transform = "translate(" + (Math.cos(a) * 30).toFixed(1) + "px," + (Math.sin(a) * 6).toFixed(1) + "px)";
    } : null,
    tap: function () { nudge(); } });
});
["pointerup", "pointercancel"].forEach(function (ev) {
  station.addEventListener(ev, function () { if (prep && prep.task && prep.task.type === "measure") pourUp(); });
});
// after 10 seconds Chef Cat finishes the job with you
function prepAutoHelp(t) {
  if (t.type === "measure") {
    if (t.pouring || t.busy) { t.helped = false; return; }
    while (t.pour < t.items.length) { prep.bowlColors.push(prepColor(t.items[t.pour])); t.pour++; }
    setMeter(1); completeTask(t);
  } else { var left = t.n - t.done; for (var i = 0; i < left; i++) act(); }
  say("Let me help you finish that one!", "hop");
}

function stopPrep() {
  if (prep && prep.task) prep.task.pouring = false;
  prep = null;
  prepHud.hidden = true; station.setAttribute("hidden", ""); stScene.innerHTML = "";
  counterItemsEl.hidden = false;
}
