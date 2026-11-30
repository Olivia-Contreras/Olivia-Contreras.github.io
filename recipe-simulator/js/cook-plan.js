// =====================================================================
//  STEP 3 OF THE GAME: COOK — the plan
//  Each recipe becomes a list of stove steps. The example recipes have hand-written,
//  detailed plans; uploaded recipes are read sentence by sentence.
//  Vessels: L = left burner, R = right burner.
//  Step types: knob, pour, water, add, cook, lid, wait, boil, drain, place, batch,
//              finish, slice, plate, drizzle, off
// =====================================================================
var LEVELS = ["Off", "Low", "Medium", "High"];

var COOK_PLANS = {
  "Spaghetti Bolognese": {
    vessels: { L: "skillet", R: "pot" },
    dish: "pasta",
    steps: [
      { t: "knob", v: "L", level: 2, title: "Turn the left burner to medium", tip: "Medium heat softens veggies without browning them too fast." },
      { t: "pour", v: "L", item: "oil", title: "Pour in the olive oil", real: "1 tbsp" },
      { t: "add", v: "L", items: ["onion", "carrot", "celery"], hot: true, title: "Add the onion, carrot and celery", tip: "Wait until the oil shimmers. A cold pan makes soggy veggies." },
      { t: "cook", v: "L", items: ["onion", "carrot", "celery"], title: "Cook the veggies until soft", real: "about 5 minutes", tip: "Stir every so often so nothing sticks." },
      { t: "add", v: "L", items: ["garlic"], title: "Add the garlic" },
      { t: "cook", v: "L", items: ["garlic"], title: "Cook the garlic until it smells good", real: "1 minute", tip: "Garlic burns fast! Keep it moving." },
      { t: "add", v: "L", items: ["beef"], title: "Add the ground beef" },
      { t: "cook", v: "L", items: ["beef"], title: "Break up the beef and brown it", real: "6 to 8 minutes", tip: "Stir to break the beef into crumbles. No pink should be left." },
      { t: "add", v: "L", items: ["paste"], title: "Stir in the tomato paste" },
      { t: "cook", v: "L", items: ["paste"], title: "Toast the paste for a moment", real: "1 minute" },
      { t: "add", v: "L", items: ["crushed", "oregano", "salt"], title: "Add the tomatoes, oregano, salt and pepper" },
      { t: "knob", v: "L", level: 1, title: "Turn the sauce down to low", tip: "Low heat lets the sauce bubble gently without burning." },
      { t: "lid", v: "L", secs: 18, title: "Cover the sauce to simmer", real: "20 minutes", tip: "While it simmers, start the pasta. Stir the sauce when it asks!" },
      { t: "water", v: "R", title: "Fill the pot with water" },
      { t: "knob", v: "R", level: 3, title: "Turn the pot to high" },
      { t: "boil", v: "R", title: "Wait for a rolling boil", tip: "Big, fast bubbles all over means it's boiling." },
      { t: "add", v: "R", items: ["spaghetti"], hot: true, title: "Add the spaghetti" },
      { t: "drain", v: "R", title: "Cook the spaghetti, then drain it", real: "9 to 10 minutes", tip: "Drain it while it's tender but still has a little bite." },
      { t: "wait", v: "L", title: "Let the sauce finish simmering" },
      { t: "off", title: "Turn off the burners" },
      { t: "plate", layers: ["pasta", "sauce", "parmesan"], title: "Plate the spaghetti", tip: "Pasta first, then sauce, then a snowfall of parmesan." }
    ]
  },
  "Chicken Tacos": {
    vessels: { L: "skillet", R: "skillet" },
    dish: "tacos",
    steps: [
      { t: "knob", v: "L", level: 3, title: "Turn the left burner to medium-high", tip: "High heat gives the chicken a golden crust." },
      { t: "place", v: "L", item: "chicken", hot: true, title: "Lay the chicken in the hot pan", tip: "Lay it away from you so the oil doesn't splash." },
      { t: "knob", v: "R", level: 2, title: "Turn the right burner to medium", tip: "While the chicken sears, warm the tortillas. Flip the chicken when it's golden!" },
      { t: "batch", v: ["R"], kind: "tortilla", item: "tortilla", count: 2, hot: true, title: "Warm 2 tortillas", real: "30 seconds per side", tip: "Flip when brown spots show. Don't forget the chicken!" },
      { t: "finish", v: "L", title: "Flip the chicken and take it off when done", real: "6 to 7 minutes per side", tip: "It's done at 165°F (74°C) inside. Golden on both sides." },
      { t: "off", title: "Turn off the burners" },
      { t: "slice", item: "chicken", n: 6, title: "Rest, then slice the chicken thinly", real: "rest 5 minutes" },
      { t: "plate", layers: ["tortilla", "chicken", "lettuce", "tomato", "cheese", "salsa", "sour cream", "lime"], title: "Build your taco", tip: "Chicken first so the juices soak into the tortilla." }
    ]
  },
  "Fluffy Pancakes": {
    vessels: { L: "skillet", R: "skillet" },
    dish: "pancakes",
    steps: [
      { t: "knob", v: "L", level: 2, title: "Turn the left burner to medium", tip: "Too hot and the outside burns before the middle cooks." },
      { t: "knob", v: "R", level: 2, title: "Turn the right burner to medium too", tip: "Two pans means twice the pancakes!" },
      { t: "brush", v: ["L", "R"], title: "Brush both pans with butter" },
      { t: "batch", v: ["L", "R"], kind: "pancake", item: "batter", count: 4, hot: true, pour: true, title: "Cook 4 pancakes", real: "2 to 3 minutes, then 1 to 2 more", tip: "Flip when bubbles pop on top and the edges look dry." },
      { t: "off", title: "Turn off the burners" },
      { t: "drizzle", item: "syrup", title: "Drizzle the maple syrup", tip: "Let it run down the sides!" }
    ]
  }
};

// how each kind of food behaves in a hot pan (seconds at medium heat in the game)
//   secs: until done · keep: stays perfect this long · burn: then burns over this long
function foodProps(name) {
  var n = name.toLowerCase();
  var P = function (o) { return o; };
  if (/garlic|ginger/.test(n)) return P({ secs: 3, keep: 5, burn: 3, piece: "dot", done: "#e2b45e" });
  if (/paste/.test(n)) return P({ secs: 2.5, keep: 6, burn: 4, piece: "smear", done: "#8f2a17" });
  if (/ground|mince|sausage/.test(n)) return P({ secs: 6, keep: 10, burn: 5, piece: "crumble", raw: "#cf6f7a", done: "#7a4a2e" });
  if (/onion|shallot|leek/.test(n)) return P({ secs: 6, keep: 10, burn: 5, piece: "cube", done: "#e6b862" });
  if (/carrot/.test(n)) return P({ secs: 6, keep: 10, burn: 5, piece: "cube", done: "#d8621f" });
  if (/celery|pepper|zucchini|broccoli|bean/.test(n)) return P({ secs: 6, keep: 10, burn: 5, piece: "cube", done: "#7f9c4c" });
  if (/mushroom/.test(n)) return P({ secs: 6, keep: 10, burn: 5, piece: "disc", done: "#8a6440" });
  if (/potato/.test(n)) return P({ secs: 10, keep: 10, burn: 5, piece: "cube", done: "#d9a24a" });
  if (/chicken|steak|pork|beef|fish|salmon|thigh|breast|tofu/.test(n)) return P({ secs: 9, keep: 6, burn: 5, piece: "cube", raw: "#efb0a0", done: "#c98a46" });
  return P({ secs: 6, keep: 10, burn: 5, piece: "cube" });
}
function isLiquid(name) { return /crushed|diced tomato|tomatoes|broth|stock|sauce|milk|cream|water|wine|coconut|beans/i.test(name) && !/sour cream|paste/i.test(name); }
function isSeasoning(name) { return /salt|pepper|oregano|basil|thyme|cumin|chili|paprika|spice|seasoning|herb|parsley|cinnamon|powder/i.test(name) && !/bell pepper|peppers\b/i.test(name); }
function isStarch(name) { return /spaghetti|pasta|penne|macaroni|noodle|rice|linguine|fettuccine/i.test(name); }

// ---------- reading an uploaded recipe ----------
function buildCookPlan(recipe, tray) {
  if (COOK_PLANS[recipe.name]) return COOK_PLANS[recipe.name];
  var steps = gather.steps || [], out = [], vessels = { L: "skillet", R: null }, used = {}, started = false, lidOn = false;
  var level = function (s) { return /\bhigh\b/i.test(s) && !/medium/i.test(s) ? 3 : /medium[- ]high/i.test(s) ? 3 : /\blow\b/i.test(s) ? 1 : 2; };
  var trayHits = function (s) {
    return tray.filter(function (it) { return !used[it.id] && it.names.some(function (n) { return mentions(s, n); }); });
  };
  var heatL = false, heatR = false;
  steps.forEach(function (step) {
    if (!started && !HEAT_WORDS.test(step)) return;
    started = true;
    step.split(/(?<=[.!?])\s+/).forEach(function (s) {
      var hits = trayHits(s);
      var starch = hits.filter(function (h) { return isStarch(h.name); });
      if (/\bboil\b/i.test(s) && (starch.length || /water/i.test(s))) {
        vessels.R = "pot";
        if (!heatR) { out.push({ t: "water", v: "R", title: "Fill the pot with water" }, { t: "knob", v: "R", level: 3, title: "Turn the pot to high" }, { t: "boil", v: "R", title: "Wait for a rolling boil" }); heatR = true; }
        starch.forEach(function (h) { used[h.id] = 1; out.push({ t: "add", v: "R", ids: [h.id], hot: true, title: "Add the " + h.label.toLowerCase() }); });
        if (starch.length) out.push({ t: "drain", v: "R", title: "Cook it, then drain", real: minutes(s) });
        return;
      }
      if (/\b(heat|preheat|warm)\b/i.test(s) && /\b(pan|skillet|pot|oil|butter|griddle|saucepan|wok)\b/i.test(s) && !heatL) {
        heatL = true;
        out.push({ t: "knob", v: "L", level: level(s), title: "Turn the left burner to " + LEVELS[level(s)].toLowerCase() });
        var oil = hits.filter(function (h) { return /oil|butter/i.test(h.name); })[0];
        if (oil) { used[oil.id] = 1; out.push({ t: "pour", v: "L", ids: [oil.id], title: "Add the " + oil.label.toLowerCase() }); }
        hits = hits.filter(function (h) { return h !== oil; });
      }
      var flipper = hits.filter(function (h) { return /tortilla|batter|bread|pancake/i.test(h.name); })[0];
      if (flipper || /\bflip\b|per side/i.test(s)) {
        if (!heatL) { heatL = true; out.push({ t: "knob", v: "L", level: level(s), title: "Turn the left burner to " + LEVELS[level(s)].toLowerCase() }); }
        var meat = hits.filter(function (h) { return h.kind === "meat" && !/ground/i.test(h.name); })[0];
        if (flipper) { used[flipper.id] = 1; out.push({ t: "batch", v: ["L"], kind: /batter|pancake/i.test(flipper.name) ? "pancake" : "tortilla", ids: [flipper.id], count: 2, hot: true, pour: /batter/i.test(flipper.name), title: "Cook the " + flipper.label.toLowerCase() }); return; }
        if (meat) { used[meat.id] = 1; out.push({ t: "place", v: "L", ids: [meat.id], hot: true, title: "Lay the " + meat.label.toLowerCase() + " in the pan" }, { t: "finish", v: "L", title: "Flip it and take it off when done", real: minutes(s) }); return; }
      }
      if (hits.length && /\b(add|stir in|cook|saut[eé]|fry|brown|toss|put|place|pour)\b/i.test(s)) {
        if (!heatL) { heatL = true; out.push({ t: "knob", v: "L", level: 2, title: "Turn the left burner to medium" }); }
        hits.forEach(function (h) { used[h.id] = 1; });
        var ids = hits.map(function (h) { return h.id; });
        out.push({ t: "add", v: "L", ids: ids, hot: true, title: "Add the " + listWords(hits.map(function (h) { return h.label.toLowerCase(); })) });
        var cookable = hits.filter(function (h) { return !isLiquid(h.name) && !isSeasoning(h.name); });
        if (cookable.length && /\b(cook|saut[eé]|fry|brown|until|minutes?)\b/i.test(s))
          out.push({ t: "cook", v: "L", ids: cookable.map(function (h) { return h.id; }), title: "Cook until done", real: minutes(s) });
      }
      if (/\b(simmer|reduce)\b/i.test(s) && heatL && !lidOn) {
        lidOn = true;
        out.push({ t: "knob", v: "L", level: 1, title: "Turn the heat down to low" }, { t: "lid", v: "L", secs: 16, title: "Cover and simmer", real: minutes(s) }, { t: "wait", v: "L", title: "Let it finish simmering" });
      }
    });
  });
  if (!out.length) out.push({ t: "knob", v: "L", level: 2, title: "Turn the left burner to medium" }, { t: "pour", v: "L", item: "oil", title: "Warm a little oil" });
  out.push({ t: "off", title: "Turn off the burners" });
  var layers = (vessels.R === "pot" ? ["pasta"] : []).concat(out.some(function (s) { return s.t === "add" && s.v === "L"; }) ? ["pan"] : []);
  tray.forEach(function (it) { if (!used[it.id]) layers.push(it.id); });
  if (out.some(function (s) { return s.t === "batch" || s.t === "finish"; })) layers.unshift("flipped");
  out.push({ t: "plate", layers: layers.slice(0, 8), title: "Plate it up" });
  return { vessels: vessels, steps: out, dish: "plate" };
}
function minutes(s) { var m = s.match(/(\d+(?:\s*(?:to|-|–)\s*\d+)?)\s*(minutes?|mins?|seconds?)/i); return m ? m[1] + " " + m[2] : ""; }
function listWords(a) { return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }
