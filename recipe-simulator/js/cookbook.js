// ---------- Recipe data ----------
// Three very popular meals so the cookbook isn't empty. The full ingredients and steps
// are kept here so the game can use them later (the game will play every step in order,
// it never asks the player to choose which parts to play).
var exampleRecipes = [
  {
    name: "Spaghetti Bolognese", time: "45 min", serves: 4,
    ingredients: [
      "1 tbsp olive oil", "1 onion, finely chopped", "1 carrot, finely chopped", "1 celery stalk, finely chopped",
      "2 garlic cloves, minced", "1 lb (450 g) ground beef", "2 tbsp tomato paste", "1 can (28 oz) crushed tomatoes",
      "1 tsp dried oregano", "Salt and pepper", "12 oz (340 g) spaghetti", "Grated parmesan, to serve"
    ],
    steps: [
      "Heat the oil in a large pan over medium heat. Cook the onion, carrot and celery for 5 minutes until soft.",
      "Add the garlic and cook for 1 minute.",
      "Add the beef, break it up with a spoon, and cook until browned, 6 to 8 minutes.",
      "Stir in the tomato paste, crushed tomatoes, oregano, salt and pepper. Simmer for 20 minutes, stirring now and then.",
      "Meanwhile, boil the spaghetti in salted water until tender, about 9 to 10 minutes. Drain.",
      "Toss the spaghetti with the sauce and top with parmesan."
    ]
  },
  {
    name: "Chicken Tacos", time: "30 min", serves: 4,
    ingredients: [
      "1 lb (450 g) boneless, skinless chicken thighs", "1 tbsp olive oil", "1 tsp chili powder", "1 tsp ground cumin",
      "1/2 tsp garlic powder", "1/2 tsp salt", "8 small flour tortillas", "1 cup shredded lettuce",
      "1 tomato, diced", "1/2 cup shredded cheese", "1 lime, cut into wedges", "Salsa, to serve", "Sour cream, to serve"
    ],
    steps: [
      "Mix the chili powder, cumin, garlic powder and salt. Rub the oil and spices all over the chicken.",
      "Cook the chicken in a skillet over medium-high heat, 6 to 7 minutes per side, until it reaches 165°F (74°C) inside.",
      "Let the chicken rest for 5 minutes, then slice it thinly.",
      "Warm the tortillas in a dry skillet, about 30 seconds per side.",
      "Fill each tortilla with chicken, lettuce, tomato and cheese.",
      "Top with salsa and sour cream, and squeeze lime over the top."
    ]
  },
  {
    name: "Fluffy Pancakes", time: "25 min", serves: 4,
    ingredients: [
      "1 1/2 cups (190 g) all-purpose flour", "2 tbsp sugar", "2 tsp baking powder", "1/2 tsp salt",
      "1 1/4 cups (300 ml) milk", "1 egg", "3 tbsp melted butter, plus more for the pan", "1 tsp vanilla extract",
      "Maple syrup, to serve"
    ],
    steps: [
      "Whisk the flour, sugar, baking powder and salt in a large bowl.",
      "In another bowl, whisk the milk, egg, melted butter and vanilla.",
      "Pour the wet ingredients into the dry ones and stir until just combined. A few lumps are fine. Let it rest for 5 minutes.",
      "Heat a skillet over medium heat and brush it with a little butter.",
      "Pour 1/4 cup of batter per pancake. Cook until bubbles form on top and the edges look set, 2 to 3 minutes.",
      "Flip and cook 1 to 2 minutes more, until golden. Serve with maple syrup."
    ]
  }
];
var myRecipes = [];   // recipes the player adds (only kept while the page is open)
var selected = null;  // the recipe card the player picked


var stage     = document.getElementById("bookLayer");
var flight    = document.getElementById("flight");
var bob       = document.getElementById("bob");
var book      = document.getElementById("book");
var cover     = document.getElementById("cover");
var smallBook = document.getElementById("openBook");   // the little book on the counter
var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var busy = false;     // ignore clicks while an animation is running


// ---------- Where is the little book, relative to the big one? ----------
// Returns a transform that makes the floating book sit exactly on top of the little book.
function onTheCounter() {
  // match the little book's cover to the big book's cover (which sticks out 7px top/bottom and 8px right)
  var from = document.getElementById("smallCover").getBoundingClientRect();
  var to = book.getBoundingClientRect();
  var dx = (from.left + from.width / 2) - (to.left + to.width / 2 + 4);
  var dy = (from.top + from.height / 2) - (to.top + to.height / 2);
  var s = from.height / (to.height + 14);
  return { dx: dx, dy: dy, s: s };
}

// ---------- Keyboard + screen reader support ----------
// While the cookbook is up, everything behind it is "inert" (can't be tabbed to or read out),
// the pages are inert while the book is closed, and focus moves to where you need it next.
var root = document.documentElement;
root.lang = "en";
document.addEventListener("keydown", function (e) { if (e.key === "Tab") root.classList.add("kb"); });
document.addEventListener("pointerdown", function () { root.classList.remove("kb"); });

var leftPage = document.querySelector(".page.left");
var addPageEl = document.getElementById("addPage");
var behindBook = [document.querySelector(".top"), document.getElementById("cookbar"), document.getElementById("kitchen")];
function setInert(el, on) { if (el) { if (on) el.setAttribute("inert", ""); else el.removeAttribute("inert"); } }
function bookState(state) {            // "away" | "closed" | "open"
  behindBook.forEach(function (el) { setInert(el, state !== "away"); });
  var open = state === "open";
  setInert(leftPage, !open);
  setInert(addPageEl, !open);
  if (open) { cover.removeAttribute("role"); cover.setAttribute("tabindex", "-1"); cover.removeAttribute("aria-label"); }
  else { cover.setAttribute("role", "button"); cover.setAttribute("tabindex", "0"); cover.setAttribute("aria-label", "Open the cookbook"); }
}
bookState("away");

// Tab and Shift+Tab stay inside the cookbook while it's up
document.addEventListener("keydown", function (e) {
  if (e.key !== "Tab" || stage.hidden) return;
  var items = Array.prototype.filter.call(book.querySelectorAll('button, textarea, input, [tabindex="0"]'), function (el) {
    return !el.disabled && !el.closest("[inert]") && el.getClientRects().length;
  });
  if (!items.length) return;
  var first = items[0], last = items[items.length - 1], here = document.activeElement;
  if (e.shiftKey && (here === first || !book.contains(here))) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && (here === last || !book.contains(here))) { e.preventDefault(); first.focus(); }
});

// ---------- 1. Float up from the counter ----------
function floatIn(then) {
  bookState("closed");
  stage.hidden = false;
  stage.offsetWidth;
  stage.classList.add("show");
  if (reduceMotion) {                    // gentler version: just fade in
    flight.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: "ease-out" });
    bob.classList.add("floating");
    cover.focus({ preventScroll: true });
    if (then) then();
    return;
  }
  var p = onTheCounter();
  smallBook.style.opacity = "0";         // the little book "lifts off" the stand
  busy = true;
  flight.animate([
    { transform: "translate(" + p.dx + "px," + p.dy + "px) scale(" + p.s + ")", opacity: 0.9 },
    // arc upward on the way, like it's being lifted
    { transform: "translate(" + p.dx * 0.45 + "px," + (p.dy * 0.45 - 70) + "px) scale(" + (p.s + (1 - p.s) * 0.6) + ") rotate(4deg)", opacity: 1, offset: 0.55 },
    { transform: "none", opacity: 1 }
  ], { duration: 1300, easing: "cubic-bezier(0.23,1,0.32,1)" });
  setTimeout(function () {                // when the trip is done (1.3s)...
    busy = false;
    bob.classList.add("floating");        // ...it hovers gently, waiting to be opened
    cover.focus({ preventScroll: true });
    if (then) then();
  }, 1320);
}

// ---------- 2. Open the cover ----------
function openCover() {
  if (busy || stage.classList.contains("open")) return;
  bob.classList.remove("floating");
  stage.classList.add("open");
  bookState("open");
  // move focus to the "Recipes" heading so the next Tab lands on the first recipe
  setTimeout(function () { document.getElementById("recipesTitle").focus({ preventScroll: true }); }, reduceMotion ? 0 : 600);
}

// ---------- 3. Close the cover and float back down ----------
function floatOut(then) {
  if (busy) return;
  busy = true;
  var wasOpen = stage.classList.contains("open");
  stage.classList.remove("open");
  bob.classList.remove("floating");
  var wait = (wasOpen && !reduceMotion) ? 950 : 0;   // let the cover close first
  setTimeout(function () {
    stage.classList.remove("show");
    function finish() {
      stage.hidden = true;
      smallBook.style.opacity = "";
      busy = false;
      bookState("away");
      if (then) then();
      // give focus back: to "Change recipe" while cooking, otherwise to the little book on the counter
      var back = document.getElementById("kitchen").classList.contains("cooking") ? document.getElementById("changeRecipe") : smallBook;
      back.focus({ preventScroll: true });
    }
    if (reduceMotion) {
      flight.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: "forwards" });
      setTimeout(function () { finish(); flight.getAnimations().forEach(function (a) { a.cancel(); }); }, 260);
      return;
    }
    var p = onTheCounter();
    flight.animate([
      { transform: "none", opacity: 1 },
      { transform: "translate(" + p.dx * 0.5 + "px," + (p.dy * 0.5 - 50) + "px) scale(" + (p.s + (1 - p.s) * 0.5) + ") rotate(3deg)", opacity: 1, offset: 0.45 },
      { transform: "translate(" + p.dx + "px," + p.dy + "px) scale(" + p.s + ")", opacity: 0.9 }
    ], { duration: 1000, easing: "cubic-bezier(0.77,0,0.175,1)", fill: "forwards" });
    setTimeout(function () { finish(); flight.getAnimations().forEach(function (a) { a.cancel(); }); }, 1020);
  }, wait);
}

// The kitchen eases in when the page opens (first-time moment)
if (!reduceMotion) {
  document.querySelector(".scene").animate(
    [{ opacity: 0, transform: "translateY(14px) scale(.985)" }, { opacity: 1, transform: "none" }],
    { duration: 600, easing: "cubic-bezier(0.23,1,0.32,1)", fill: "backwards" }
  );
}

// Float in a moment after the homepage loads
window.addEventListener("load", function () { setTimeout(function () { floatIn(); }, 700); });

// Clicking the little book on the counter brings the cookbook back
function reopen() { if (stage.hidden) floatIn(); }
smallBook.addEventListener("click", reopen);
smallBook.addEventListener("keydown", function (e) {
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); reopen(); }
});

cover.addEventListener("click", function (e) { if (!stage.classList.contains("open")) openCover(); });
cover.addEventListener("keydown", function (e) {
  if ((e.key === "Enter" || e.key === " ") && !stage.classList.contains("open") && e.target === cover) { e.preventDefault(); openCover(); }
});
document.getElementById("closeBook").addEventListener("click", function () { floatOut(); });
document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !stage.hidden) floatOut(); });

// ---------- Recipe cards (left page) ----------
function makeCard(recipe) {
  var card = document.createElement("button");
  card.type = "button";
  card.className = "card";
  card.setAttribute("aria-pressed", recipe === selected ? "true" : "false");
  card.innerHTML = '<span class="name"></span><span class="meta"></span>';
  card.querySelector(".name").textContent = recipe.name;
  card.querySelector(".meta").textContent = recipe.time
    ? recipe.time + " · serves " + recipe.serves
    : recipe.source;
  card.addEventListener("click", function () {
    selected = recipe;
    renderCards();
    var again = [].filter.call(document.querySelectorAll("#recipeList .card"), function (c) { return c._recipe === recipe; })[0];
    if (again) again.focus({ preventScroll: true });
    document.getElementById("bookStatus").textContent = "Selected: " + recipe.name;
    document.getElementById("startBtn").disabled = false;
    if (window.chefSay) chefSay("Yum, " + recipe.name + "! Press Start cooking when you're ready.", "happy");
  });
  card._recipe = recipe;
  return card;
}

// The left page never scrolls: recipes are split into pages, and you flip between them.
var leftPage = document.querySelector(".face.back-of-cover .page.left");
var recipeList = document.getElementById("recipeList");
var recipePages = null, recipePage = 0, flipping = false;
function listItems() {
  var items = [{ label: "Favorites" }];
  exampleRecipes.forEach(function (r) { items.push({ recipe: r }); });
  items.push({ label: "Your recipes" });
  if (!myRecipes.length) items.push({ empty: true });
  myRecipes.forEach(function (r) { items.push({ recipe: r, mine: true }); });
  return items;
}
function fillList(list, items) {
  list.innerHTML = "";
  var box = null;
  items.forEach(function (it) {
    if (it.label) { var p = document.createElement("p"); p.className = "section-label"; p.textContent = it.label; list.appendChild(p); box = null; return; }
    if (it.empty) { var e = document.createElement("p"); e.className = "empty"; e.textContent = "Nothing here yet. Add one on the right."; list.appendChild(e); return; }
    if (!box) { box = document.createElement("div"); box.className = "cards"; list.appendChild(box); }
    box.appendChild(makeCard(it.recipe));
  });
}
function paginate() {
  var items = listItems(), pages = [], cur = [];
  var nav = document.getElementById("pageNav");
  if (!leftPage.clientHeight) { recipePages = [items]; return; }
  nav.hidden = false;                                   // measure with room for the page buttons
  items.forEach(function (it) {
    cur.push(it); fillList(recipeList, cur);
    if (leftPage.scrollHeight > leftPage.clientHeight + 1 && cur.length > 1) {
      cur.pop(); pages.push(cur);
      cur = it.mine ? [{ label: "Your recipes" }, it] : [it];
    }
  });
  pages.push(cur);
  for (var i = 0; i < pages.length - 1; i++) {          // never leave a heading alone at the bottom of a page
    var last = pages[i][pages[i].length - 1];
    if (last.label) { pages[i].pop(); if (pages[i + 1][0].label !== last.label) pages[i + 1].unshift(last); }
  }
  recipePages = pages.filter(function (p) { return p.length; });
}
function renderPageInto(list, idx) { fillList(list, recipePages[idx] || []); }
function setNav() {
  var nav = document.getElementById("pageNav"), n = recipePages.length;
  nav.hidden = n < 2;
  document.getElementById("pgNum").textContent = "Page " + (recipePage + 1) + " of " + n;
  document.getElementById("pgPrev").disabled = recipePage === 0;
  document.getElementById("pgNext").disabled = recipePage >= n - 1;
}
function renderCards() {
  paginate();
  recipePage = Math.min(recipePage, recipePages.length - 1);
  renderPageInto(recipeList, recipePage);
  setNav();
}
function pageOf(recipe) {
  for (var i = 0; i < recipePages.length; i++) if (recipePages[i].some(function (it) { return it.recipe === recipe; })) return i;
  return recipePage;
}
// turning a page: a paper sheet swings over the spine
function flipTo(idx) {
  if (flipping || idx === recipePage || idx < 0 || idx >= recipePages.length) return;
  var fwd = idx > recipePage, right = document.getElementById("addPage");
  var sheet = document.createElement("div");
  sheet.className = "flip-sheet"; sheet.setAttribute("aria-hidden", "true");
  var front = document.createElement("div"); front.className = "sf front-side";
  var copy = right.cloneNode(true); copy.removeAttribute("id"); [].forEach.call(copy.querySelectorAll("[id]"), function (n) { n.removeAttribute("id"); });
  front.appendChild(copy);
  var back = document.createElement("div"); back.className = "sf back-side";
  var bp = document.createElement("section"); bp.className = "page left";
  bp.innerHTML = '<h2 class="page-title">Recipes</h2><p class="page-sub">Pick one to practice.</p><div class="rlist"></div><nav class="page-nav"><span class="pg">‹ Back</span><span class="pg-num">Page ' + ((fwd ? idx : recipePage) + 1) + ' of ' + recipePages.length + '</span><span class="pg">Next ›</span></nav>';
  renderPageInto(bp.querySelector(".rlist"), fwd ? idx : recipePage);
  back.appendChild(bp); sheet.appendChild(front); sheet.appendChild(back);
  var old = recipePage;
  recipePage = idx;
  if (!fwd) { renderPageInto(recipeList, idx); setNav(); }     // going back: the old page lifts off the new one
  if (reduceMotion) { renderPageInto(recipeList, idx); setNav(); return; }
  right.parentNode.appendChild(sheet);
  flipping = true;
  var a = sheet.animate(fwd ? [{ transform: "rotateY(0deg)" }, { transform: "rotateY(-180deg)" }] : [{ transform: "rotateY(-180deg)" }, { transform: "rotateY(0deg)" }],
    { duration: 800, easing: "cubic-bezier(0.65,0,0.35,1)" });
  a.onfinish = function () {
    if (fwd) { renderPageInto(recipeList, idx); setNav(); }
    sheet.remove(); flipping = false;
  };
}
document.getElementById("pgPrev").addEventListener("click", function () { flipTo(recipePage - 1); });
document.getElementById("pgNext").addEventListener("click", function () { flipTo(recipePage + 1); });
if (window.ResizeObserver) new ResizeObserver(function () { if (leftPage.clientHeight && !flipping) renderCards(); }).observe(leftPage);

// ---------- Adding your own recipe (right page) ----------
// Two ways in: type or paste the recipe text, or attach a file (PDF, Word or text).
// You can also do both: the text names the recipe and the file is kept with it.
var recipeText = document.getElementById("recipeText");
var fileInput  = document.getElementById("fileInput");
var fileChip   = document.getElementById("fileChip");
var attached   = null;   // the file waiting to be added
var OK_TYPES   = /\.(pdf|txt|docx?)$/i;

function setStatus(message, isError) {
  var status = document.getElementById("boxStatus");
  status.className = isError ? "note error" : "note";
  // with no message, the line lists the file types (unless a file is attached: then its name shows instead)
  status.textContent = message || (attached ? "" : "PDF, Word or text file");
}

function attachFile(file) {
  if (!file) return;
  if (!OK_TYPES.test(file.name)) {
    setStatus("Use a PDF, Word or text file.", true);
    if (window.onRecipeProblem) onRecipeProblem("wrongFile");
    return;
  }
  attached = file;
  document.getElementById("fileName").textContent = file.name;
  fileChip.hidden = false;
  setStatus("");
}

function removeFile() {
  attached = null;
  fileChip.hidden = true;
  fileInput.value = "";
  setStatus("");
}

// "garlic-butter_pasta.pdf" → "Garlic butter pasta"
function nameFromFile(file) {
  var n = file.name.replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ").trim();
  return n.charAt(0).toUpperCase() + n.slice(1);
}

// The first line of typed text is the recipe's name
function nameFromText(text) {
  var first = text.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean)[0] || "";
  first = first.replace(/^#+\s*/, "");
  return first.length > 40 ? first.slice(0, 38).trim() + "…" : first;
}

function addRecipe() {
  var text = recipeText.value.trim();
  if (!text && !attached) {
    setStatus("Add some text or a file first.", true);
    if (window.onRecipeProblem) onRecipeProblem("empty");
    recipeText.focus();
    return;
  }
  if (text && !attached && text.length < 25) {
    setStatus("Add the ingredients and steps too.", true);
    if (window.onRecipeProblem) onRecipeProblem("short");
    return;
  }
  var recipe = {
    name: text ? nameFromText(text) : nameFromFile(attached),
    text: text,
    file: attached,
    source: attached ? (text ? "Written + file" : "From a file") : "Written by you"
  };
  // a plain-text file can be read right away so its words are saved with the recipe
  if (attached && /\.txt$/i.test(attached.name) && !text) {
    attached.text().then(function (t) { recipe.text = t; }).catch(function () {});
  }
  myRecipes.push(recipe);
  selected = recipe;                        // a new recipe is picked right away
  renderCards();
  setTimeout(function () { flipTo(pageOf(recipe)); }, 150);   // turn to the page with the new recipe
  recipeText.value = "";
  removeFile();
  setStatus("");
  document.getElementById("bookStatus").textContent = "Selected: " + recipe.name;
  document.getElementById("startBtn").disabled = false;
  if (window.onRecipeAdded) onRecipeAdded(recipe);
}

document.getElementById("addBtn").addEventListener("click", addRecipe);
document.getElementById("removeFile").addEventListener("click", removeFile);
fileInput.addEventListener("change", function (e) { attachFile(e.target.files[0]); });

// Drop a file anywhere on the right page
var addPage = document.getElementById("addPage");
["dragenter", "dragover"].forEach(function (t) {
  addPage.addEventListener(t, function (e) { e.preventDefault(); addPage.classList.add("over"); });
});
["dragleave", "drop"].forEach(function (t) {
  addPage.addEventListener(t, function (e) {
    if (t === "dragleave" && addPage.contains(e.relatedTarget)) return;
    e.preventDefault(); addPage.classList.remove("over");
  });
});
addPage.addEventListener("drop", function (e) {
  if (e.dataTransfer.files.length) attachFile(e.dataTransfer.files[0]);
});

// ---------- Start cooking ----------
// The book closes, floats back to the counter, and the kitchen switches to cooking mode.
document.getElementById("startBtn").addEventListener("click", function () {
  if (!selected) return;
  floatOut(function () {
    document.getElementById("kitchen").classList.add("cooking");
    document.querySelectorAll(".zone.opens").forEach(function (z) { z.setAttribute("tabindex", "0"); });
    document.getElementById("cookingName").textContent = selected.name;
    document.getElementById("cookbar").hidden = false;
    startGathering(selected);
    document.querySelector(".cookbar-in").animate(
      [{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }],
      { duration: 250, easing: "cubic-bezier(0.23,1,0.32,1)" }
    );
  });
});

// Go back and pick a different recipe
document.getElementById("changeRecipe").addEventListener("click", function () {
  stopGathering();
  document.getElementById("kitchen").classList.remove("cooking");
  document.querySelectorAll(".zone.opens").forEach(function (z) { z.removeAttribute("tabindex"); });
  document.getElementById("cookbar").hidden = true;
  floatIn(openCover);
});

renderCards();
