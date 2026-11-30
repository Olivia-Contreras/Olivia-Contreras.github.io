// ---------- Chef Cat: says what to do at each step ----------
// Personality: a warm, eager little chef who is a bit proud of the kitchen.
//  - eager  → hops a little when there's news (crouch first, then hop, then a squishy landing)
//  - warm   → waves hello, squints happily when you pick a recipe
//  - proud  → the chef hat wobbles behind every move, and the head tilts now and then
var chefText = document.getElementById("chefText");
var chefBubble = document.getElementById("chefBubble");
var cat = document.getElementById("cat");
var hat = document.getElementById("hat");
var catHead = document.getElementById("catHead");
var pawWave = document.getElementById("pawWave");
var pawRest = document.getElementById("pawRest");
var talkTimer = null;
var EASE_OUT = "cubic-bezier(0.23,1,0.32,1)";

// Mouth opens and closes while the bubble "speaks"
function talk(message) {
  var mouthOpen = document.getElementById("mouthOpen");
  var mouthClosed = document.getElementById("mouthClosed");
  clearInterval(talkTimer);
  var flaps = Math.min(12, Math.max(4, Math.round(message.length / 9)));
  var open = false;
  talkTimer = setInterval(function () {
    open = !open;
    mouthOpen.style.opacity = open ? 1 : 0;
    mouthClosed.style.opacity = open ? 0 : 1;
    if (--flaps <= 0 && !open) clearInterval(talkTimer);
  }, 120);
}

// Crouch (anticipation) → hop (stretch) → land (squash) → settle
function hop() {
  cat.animate([
    { transform: "none" },
    { transform: "translateY(0) scale(1.05,.93)", offset: 0.22, easing: "cubic-bezier(0.23,1,0.32,1)" },
    { transform: "translateY(-14px) scale(.96,1.05)", offset: 0.5, easing: "cubic-bezier(0.55,0,0.8,0.4)" },
    { transform: "translateY(0) scale(1.04,.95)", offset: 0.72, easing: "cubic-bezier(0.23,1,0.32,1)" },
    { transform: "none" }
  ], { duration: 640 });
  // the hat lags behind and wobbles to a stop
  hat.animate([
    { transform: "none" },
    { transform: "rotate(-7deg) translateY(-2px)", offset: 0.5 },
    { transform: "rotate(5deg)", offset: 0.72 },
    { transform: "rotate(-2deg)", offset: 0.88 },
    { transform: "none" }
  ], { duration: 760, delay: 60, easing: "ease-in-out" });
}

// Wave hello: raise the paw, wave twice, put it down
function wave() {
  pawRest.style.opacity = 0;
  var w = pawWave.animate([
    { opacity: 0, transform: "rotate(30deg)" },
    { opacity: 1, transform: "rotate(0deg)", offset: 0.15 },
    { opacity: 1, transform: "rotate(-18deg)", offset: 0.35 },
    { opacity: 1, transform: "rotate(8deg)", offset: 0.55 },
    { opacity: 1, transform: "rotate(-18deg)", offset: 0.75 },
    { opacity: 1, transform: "rotate(0deg)", offset: 0.9 },
    { opacity: 0, transform: "rotate(30deg)" }
  ], { duration: 1300, easing: "ease-in-out" });
  setTimeout(function () { pawRest.style.opacity = ""; }, 1300);
}

// Happy squint (^ ^)
function happy() {
  var open = document.getElementById("eyesOpen"), joy = document.getElementById("eyesHappy");
  open.style.opacity = 0; joy.style.opacity = 1;
  setTimeout(function () { open.style.opacity = ""; joy.style.opacity = ""; }, 1100);
}

// Little "hmm, no" head shake
function shake() {
  catHead.animate([
    { transform: "none" }, { transform: "rotate(-7deg)", offset: 0.25 },
    { transform: "rotate(6deg)", offset: 0.55 }, { transform: "rotate(-3deg)", offset: 0.8 }, { transform: "none" }
  ], { duration: 650, easing: "ease-in-out" });
}

// mood: "hop", "wave", "happy", "oops", or nothing (just talks)
function chefSay(message, mood) {
  if (chefText.textContent === message) return;
  chefText.textContent = message;
  // the bubble pops from the cat's side (where its tail points)
  chefBubble.animate(
    reduceMotion ? [{ opacity: 0 }, { opacity: 1 }]
                 : [{ transform: "scale(.94)", opacity: 0 }, { transform: "none", opacity: 1 }],
    { duration: 220, easing: EASE_OUT }
  );
  if (reduceMotion) return;          // reduced motion: words still change; the cat stays still
  talk(message);
  if (mood === "wave") { hop(); setTimeout(wave, 250); }
  else if (mood === "happy") { happy(); hop(); }
  else if (mood === "oops") { shake(); }
  else if (mood === "hop") { hop(); }
}

// Entrance: the cat pops up from the bottom of the screen, then says hi
(function () {
  if (reduceMotion) return;
  var chef = document.getElementById("chef");
  cat.animate([
    { transform: "translateY(110%) scale(.95,1.05)" },
    { transform: "translateY(-6%) scale(.97,1.03)", offset: 0.7 },
    { transform: "translateY(0) scale(1.04,.96)", offset: 0.85 },
    { transform: "none" }
  ], { duration: 700, easing: EASE_OUT, fill: "backwards" });
  chefBubble.animate(
    [{ transform: "scale(.94)", opacity: 0 }, { transform: "none", opacity: 1 }],
    { duration: 220, delay: 600, easing: EASE_OUT, fill: "backwards" }
  );
  setTimeout(function () { talk(chefText.textContent); wave(); }, 650);
})();

// Wrap the cookbook steps so Chef Cat talks after each one
var _floatIn = floatIn, _openCover = openCover, _floatOut = floatOut;

floatIn = function (then) {
  _floatIn(function () {
    chefSay("Here's the cookbook! Click the cover to open it.", "hop");
    if (then) then();
  });
};

openCover = function () {
  _openCover();
  if (stage.classList.contains("open")) {
    chefSay("Pick a favorite on the left, or write, paste or attach your own recipe on the right.", "hop");
  }
};

floatOut = function (then) {
  _floatOut(function () {
    if (then) then();
    if (document.getElementById("kitchen").classList.contains("cooking")) {
      chefSay("Let's get your ingredients from the fridge and the pantry!", "wave");
    } else {
      chefSay("Click the cookbook on the counter whenever you want to pick a recipe.");
    }
  });
};

// Picking a recipe card
// Adding a recipe
window.onRecipeAdded = function (recipe) {
  chefSay("Got it! " + recipe.name + " is in the book now. Press Start cooking when you're ready.", "happy");
};
window.onRecipeProblem = function (kind) {
  if (kind === "wrongFile") chefSay("Hmm, I can't read that kind of file. Try a PDF, Word or text file.", "oops");
  else if (kind === "short") chefSay("That's a bit short! Add the ingredients and the steps so I can help you cook it.", "oops");
  else chefSay("Write or paste your recipe in the lined box, or attach a file.", "oops");
};
