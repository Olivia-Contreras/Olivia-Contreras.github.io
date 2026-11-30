// =====================================================================
//  STEP 1 OF THE GAME: GATHER THE INGREDIENTS
//  The book goes back on the counter → the camera glides in → the fridge and pantry
//  swing open → put everything on the list on the prep counter → the doors close and
//  the camera glides back out. The game plays every step in order; it never asks the
//  player to choose parts.
// =====================================================================
var view = document.getElementById("view");
var world = document.getElementById("world");
var worldbox = document.getElementById("worldbox");
var kitchenEl = document.getElementById("kitchen");
var fridgeStore = document.getElementById("fridgeStore");
var pantryStore = document.getElementById("pantryStore");
var counterZone = document.getElementById("counterZone");
var counterItemsEl = document.getElementById("counterItems");
var counterHint = document.getElementById("counterHint");
var ingList = document.getElementById("ingList");
var listProgress = document.getElementById("listProgress");
var EASE_OUT_CURVE = "cubic-bezier(0.23,1,0.32,1)", EASE_MOVE = "cubic-bezier(0.77,0,0.175,1)";
var gather = null;                    // everything about the current round
var timers = [];
function later(fn, ms) { timers.push(setTimeout(fn, reduceMotion ? Math.min(ms, 50) : ms)); }
function say(msg, mood) { if (window.chefSay) chefSay(msg, mood); }
function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

// ---------- the camera ----------
// It frames the fridge, the pantry and the prep counter: kitchen units x 0–1330, y 176–806.
var CAM = { x: 0, y: 176, w: 1330 }, frame = null;      // frame = where the camera is pointed (null = whole kitchen)
function unit() { return view.clientWidth / 1900; }                 // screen pixels per kitchen unit (camera out)
function pxPerUnit() { return unit() * (frame ? 1900 / frame.w : 1); }
function camTransform(fr) {
  if (fr === true) fr = CAM;
  if (!fr) return "none";
  var u = unit(), z = 1900 / fr.w;
  return "translate(" + (-fr.x * u * z) + "px," + (-fr.y * u * z) + "px) scale(" + z + ")";
}
function fitWorld() {
  worldbox.style.transform = "scale(" + unit() + ")";
  if (frame) { world.getAnimations().forEach(function (a) { a.cancel(); }); world.style.transform = camTransform(frame); }
}
window.addEventListener("resize", fitWorld);
fitWorld();
function moveCamera(on, ms) {
  var from = getComputedStyle(world).transform;
  world.getAnimations().forEach(function (a) { a.cancel(); });
  frame = on === true ? CAM : on || null;
  var to = camTransform(frame);
  world.style.transform = to;
  if (!reduceMotion && ms) world.animate([{ transform: from }, { transform: to }], { duration: ms, easing: EASE_MOVE });
}

// ---------- keyboard: kitchen spots step aside while gathering ----------
function kitchenFocus(on) {
  document.querySelectorAll(".zone.opens").forEach(function (z) {
    if (on && kitchenEl.classList.contains("cooking")) z.setAttribute("tabindex", "0"); else z.removeAttribute("tabindex");
  });
  document.getElementById("openBook").setAttribute("tabindex", on ? "0" : "-1");
}

// ---------- start: called when the player presses Start cooking ----------
function startGathering(recipe) {
  stopGathering();
  gather = { recipe: recipe, needed: [], placed: 0 };
  var round = gather;
  recipeWords(recipe).then(function (text) {
    if (gather !== round) return;
    var lines = recipe.ingredients || ingredientLines(text || "");
    var names = ingredientNames(lines);
    gather.pairs = ingredientPairs(lines).map(function (p) { p.art = groceryFor(p.name); return p; });
    gather.steps = recipeSteps(recipe, text);
    if (!names.length) {
      say("Hmm, I couldn't find the ingredient list in this recipe. Add it again with each ingredient on its own line, then press Change recipe.", "oops");
      return;
    }
    buildRound(names);
    kitchenEl.classList.add("gathering");
    view.classList.add("gathering");
    fitWorld();
    kitchenFocus(false);
    later(function () { moveCamera(true, 1400); }, 250);        // the camera glides toward the fridge and pantry
    later(openStores, 1350);                                      // the doors open as the camera settles
  }).catch(function () {
    say("Hmm, I couldn't read that file. Try adding the recipe as typed text instead, then press Change recipe.", "oops");
  });
}

// ---------- fill the fridge, the pantry and the list ----------
var FRIDGE_EXTRAS = ["Ketchup", "Pickles", "Orange juice", "Yogurt", "Mustard", "Grapes", "Jam", "Mayo", "Apple"];
var PANTRY_EXTRAS = ["Cereal", "Peanut butter", "Crackers", "Canned soup", "Coffee", "Chips", "Honey", "Rice"];
var KIND_ORDER = ["spice", "shakers", "smallBottle", "bottle", "jar", "can", "tub", "carton", "butter", "cheese", "eggs",
  "box", "cereal", "stack", "bread", "bag", "meat", "leafy", "celery", "carrot", "citrus", "apple", "grapes", "banana", "tomato", "onion", "garlic"];

function pickExtras(pool, names) {
  var lower = names.map(function (n) { return n.toLowerCase(); });
  return shuffle(pool.slice()).filter(function (e) {
    var w = e.toLowerCase().split(" ").pop();
    return !lower.some(function (n) { return n.indexOf(w) >= 0 || w.indexOf(n) >= 0; });
  }).slice(0, 5).map(function (n) { return { name: n, needed: false }; });
}

function buildRound(names) {
  var needed = names.map(function (n) { return { name: n, needed: true, art: groceryFor(n) }; });
  needed.forEach(function (it) { it.place = it.art.cold ? "fridge" : "pantry"; });
  var fridgeItems = needed.filter(function (i) { return i.place === "fridge"; }).concat(pickExtras(FRIDGE_EXTRAS, names));
  var pantryItems = needed.filter(function (i) { return i.place === "pantry"; }).concat(pickExtras(PANTRY_EXTRAS, names));
  [fridgeItems, pantryItems].forEach(function (list, k) {
    list.forEach(function (it) { if (!it.art) it.art = groceryFor(it.name); it.place = k ? "pantry" : "fridge"; it.r = Math.random(); });
    // like a real kitchen: small jars and bottles up top, produce at the bottom
    list.sort(function (a, b) { return (KIND_ORDER.indexOf(a.art.kind) - KIND_ORDER.indexOf(b.art.kind)) || (a.r - b.r); });
  });
  fillStore(fridgeStore, fridgeItems, 6);
  fillStore(pantryStore, pantryItems, 6);
  counterItemsEl.innerHTML = "";

  gather.needed = needed;                                        // the list follows the recipe's own order
  ["fridge", "pantry"].forEach(function (place) {
    var ul = document.getElementById(place === "fridge" ? "listFridge" : "listPantry");
    ul.innerHTML = "";
    var mine = needed.filter(function (i) { return i.place === place; });
    document.getElementById(place === "fridge" ? "secFridge" : "secPantry").hidden = !mine.length;
    ul.hidden = !mine.length;
    mine.forEach(function (it) {
      var li = document.createElement("li");
      li.innerHTML = '<span class="box" aria-hidden="true"></span><span class="txt"></span><span class="visually-hidden state"></span>';
      li.querySelector(".txt").textContent = it.name;
      it.li = li; ul.appendChild(li);
    });
  });
  ingList.classList.remove("all-done");
  updateProgress();
}

// spread the groceries evenly over the shelves (up to 3 per shelf)
function fillStore(el, items, rows) {
  el.innerHTML = "";
  var next = 0;
  for (var r = 0; r < rows; r++) {
    var row = document.createElement("div"); row.className = "store-row";
    var count = Math.min(3, Math.floor((items.length + r) / rows));
    for (var c = 0; c < count && next < items.length; c++) {
      var slot = document.createElement("div"); slot.className = "slot";
      slot.appendChild(makeItem(items[next++]));
      row.appendChild(slot);
    }
    var shelf = document.createElement("div"); shelf.className = "store-shelf";
    el.appendChild(row); el.appendChild(shelf);
  }
}

function makeItem(it) {
  var b = document.createElement("button");
  b.type = "button"; b.className = "item";
  b.innerHTML = drawGrocery(it.art) + '<span class="lbl"><span></span></span>';
  b.querySelector(".lbl span").textContent = it.name;
  b.setAttribute("aria-label", it.name);
  b._item = it; it.btn = b;
  b.addEventListener("click", onItemClick);
  b.addEventListener("pointerdown", onDown);
  b.addEventListener("pointermove", onMove);
  b.addEventListener("pointerup", onUp);
  b.addEventListener("pointercancel", onUp);
  return b;
}

function updateProgress() {
  var n = gather.needed.length;
  listProgress.textContent = gather.placed === n ? "All " + n + " on the counter!" : gather.placed + " of " + n + " on the counter";
}

// ---------- doors open: the shelves are revealed in step with the doors ----------
// fridge doors hinge on the left, so the inside shows from the right edge first;
// pantry doors hinge on the outside edges, so the inside shows from the middle out
var FRIDGE_SHUT = "inset(0 0 0 100%)", PANTRY_SHUT = "inset(0 50% 0 50%)";
function revealStore(el, shut, open) {
  if (open) el.hidden = false;
  if (reduceMotion) { el.hidden = !open; return; }
  var a = el.animate([{ clipPath: open ? shut : "inset(0 0 0 0)" }, { clipPath: open ? "inset(0 0 0 0)" : shut }],
    { duration: 900, easing: EASE_MOVE, fill: open ? "none" : "forwards" });
  if (!open) a.onfinish = function () { el.hidden = true; a.cancel(); };
}

function openStores() {
  kitchenEl.classList.add("fridge-open");
  revealStore(fridgeStore, FRIDGE_SHUT, true);
  later(function () { kitchenEl.classList.add("pantry-open"); revealStore(pantryStore, PANTRY_SHUT, true); }, 250);
  later(function () {
    ingList.hidden = false; counterHint.hidden = false;
    if (!reduceMotion) {
      ingList.animate([{ opacity: 0, transform: "translateY(-12px) rotate(-2deg)" }, { opacity: 1, transform: "rotate(1deg)" }],
        { duration: 420, easing: EASE_OUT_CURVE });
      counterHint.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 150, fill: "backwards" });
    }
    document.getElementById("listTitle").focus({ preventScroll: true });
    say("The fridge and pantry are open! Put everything on the list on the prep counter. Drag it there, or just click it.", "hop");
  }, 1050);
}

// ---------- picking things up ----------
var drag = null, skipClick = false;
function onItemClick(e) { if (skipClick) { skipClick = false; return; } pick(e.currentTarget); }
function onDown(e) {
  var b = e.currentTarget;
  if (b.disabled || e.button > 0) return;
  drag = { b: b, x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
  try { b.setPointerCapture(e.pointerId); } catch (err) {}
}
function onMove(e) {
  if (!drag || e.pointerId !== drag.id) return;
  var dx = e.clientX - drag.x, dy = e.clientY - drag.y, k = pxPerUnit();
  if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 8) return;
  if (!drag.moved) { drag.moved = true; drag.b.classList.add("dragging"); }
  drag.b.style.transform = "translate(" + dx / k + "px," + dy / k + "px)";
  counterZone.classList.toggle("target", overCounter(e));
}
function onUp(e) {
  if (!drag || e.pointerId !== drag.id) return;
  var d = drag; drag = null;
  counterZone.classList.remove("target");
  if (!d.moved) return;                        // a plain click: the click handler takes it
  skipClick = true; setTimeout(function () { skipClick = false; }, 0);
  d.b.classList.remove("dragging");
  if (e.type === "pointerup" && overCounter(e)) pick(d.b); else snapBack(d.b);
}
function overCounter(e) {
  var r = counterZone.getBoundingClientRect(), pad = 24;
  return e.clientX > r.left - pad && e.clientX < r.right + pad && e.clientY > r.top - pad * 2 && e.clientY < r.bottom + pad;
}
function snapBack(b) {
  var from = b.style.transform; b.style.transform = "";
  if (from && !reduceMotion) b.animate([{ transform: from }, { transform: "none" }], { duration: 300, easing: EASE_OUT_CURVE });
}

function pick(b) {
  var it = b._item;
  if (!gather || b.disabled) return;
  if (!it.needed) {
    snapBack(b);
    if (!reduceMotion) b.animate([{ transform: "none" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" },
      { transform: "translateX(-3px)" }, { transform: "translateX(3px)" }, { transform: "none" }], { duration: 360, easing: "ease-in-out" });
    say("We don't need " + it.name.toLowerCase() + " for " + gather.recipe.name + ". Check the list!", "oops");
    return;
  }
  gather.placed++;
  flyToCounter(b, gather.placed - 1);
  it.li.classList.add("done");
  it.li.querySelector(".state").textContent = " (on the counter)";
  updateProgress();
  counterHint.hidden = true;
  if (gather.placed === gather.needed.length) finishRound();
  else say(nicePhrase(it.name), null);
}
var PHRASES = ["Got the {x}!", "{X}: check!", "Nice, the {x}.", "{X} is on the counter.", "Perfect, {x}!"];
function nicePhrase(name) {
  var p = PHRASES[Math.floor(Math.random() * PHRASES.length)];
  return p.replace("{x}", name.toLowerCase()).replace("{X}", name) + " " + (gather.needed.length - gather.placed) + " to go.";
}

// spots on the prep counter, right of the cookbook: rows of 5, each new row a step further back
function counterSpot(i) {
  var row = Math.floor(i / 5), col = i % 5;
  return { left: 688 + col * 56 + (row % 2) * 14, top: 590 - 48 - row * 22, z: 20 - row };
}

// the item travels in an arc from the shelf to its spot on the counter, then lands with a little squash
function flyToCounter(b, index) {
  var hadFocus = document.activeElement === b;
  var first = b.getBoundingClientRect();
  var spot = counterSpot(index);
  b.style.transform = "";
  b.classList.add("placed");
  b.style.left = spot.left + "px"; b.style.top = spot.top + "px"; b.style.zIndex = spot.z;
  counterItemsEl.appendChild(b);
  var last = b.getBoundingClientRect();
  if (hadFocus) focusNextItem();
  b.disabled = true;
  if (reduceMotion) return;
  var k = pxPerUnit();
  var dx = (first.left + first.width / 2 - (last.left + last.width / 2)) / k;
  var dy = (first.top + first.height / 2 - (last.top + last.height / 2)) / k;
  b.animate([
    { transform: "translate(" + dx + "px," + dy + "px)" },
    { transform: "translate(" + dx * .45 + "px," + (dy * .45 - 72) + "px) rotate(-6deg)", offset: .5 },
    { transform: "translate(0,0) scale(1.08,.9)", offset: .88 },
    { transform: "none" }
  ], { duration: 680, easing: EASE_MOVE });
}
function focusNextItem() {
  var left = worldbox.querySelectorAll(".store .item:not(:disabled)");
  if (left.length) left[0].focus({ preventScroll: true });
  else document.getElementById("listTitle").focus({ preventScroll: true });
}

// ---------- done: the doors close and the camera glides back out ----------
function finishRound() {
  ingList.classList.add("all-done");
  say("That's everything for " + gather.recipe.name + "! Nice work.", "happy");
  later(function () {
    if (!reduceMotion) ingList.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" }).onfinish = function () { ingList.hidden = true; this.cancel(); };
    else ingList.hidden = true;
    kitchenEl.classList.remove("fridge-open", "pantry-open");
    revealStore(fridgeStore, FRIDGE_SHUT, false);
    revealStore(pantryStore, PANTRY_SHUT, false);
    later(startPrep, 750);                                        // step 2: the camera glides to the prep station
  }, 1500);
}

// ---------- reset (Change recipe) ----------
function stopGathering() {
  timers.forEach(clearTimeout); timers = [];
  gather = null; drag = null;
  world.getAnimations().forEach(function (a) { a.cancel(); });
  frame = null; world.style.transform = "";
  if (window.stopPrep) stopPrep();
  if (window.stopCook) stopCook();
  kitchenEl.classList.remove("gathering", "fridge-open", "pantry-open");
  view.classList.remove("gathering");
  fitWorld();
  [fridgeStore, pantryStore].forEach(function (el) { el.getAnimations().forEach(function (a) { a.cancel(); }); el.hidden = true; el.innerHTML = ""; });
  counterItemsEl.innerHTML = "";
  ingList.hidden = true; counterHint.hidden = true;
  kitchenFocus(true);
}
