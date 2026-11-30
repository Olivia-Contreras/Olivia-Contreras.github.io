// =====================================================================
//  PREP PLAN: turn a recipe into prep tasks (no choices for the player)
//  · steps before the first cooking step → measure, mix, crack eggs, season
//  · ingredient lines → chop, dice, mince, slice, shred, grate, cut, open cans
// =====================================================================
var HEAT_WORDS = /\b(heat|heated|cook|cooked|boil|simmer|skillet|pan|oven|bake|fry|grill|saut[eé]|warm|toast|brown|roast|microwave|griddle|preheat)\b/i;
var GENERIC_WORDS = { powder: 1, extract: 1, sauce: 1, paste: 1, ground: 1, fresh: 1, dried: 1, juice: 1 };

function ingredientPairs(lines) {
  var seen = {}, pairs = [];
  lines.forEach(function (l) {
    var n = shortName(l);
    if (n && n.length > 1 && !seen[n.toLowerCase()]) { seen[n.toLowerCase()] = true; pairs.push({ name: n, line: l }); }
  });
  return pairs.slice(0, 18);
}

function recipeSteps(recipe, text) {
  if (recipe.steps) return recipe.steps;
  var lines = (text || "").split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
  var at = -1;
  lines.forEach(function (l, i) { if (at < 0 && /^(directions|instructions|method|steps|preparation|how to make)\b/i.test(l)) at = i; });
  var out = at >= 0 ? lines.slice(at + 1) : lines.filter(function (l) { return NUMBERED_STEP.test(l); });
  return out.map(function (l) { return l.replace(/^(step\s*)?\d+\s*[.):]\s*/i, ""); });
}

// does this sentence talk about this ingredient?
function mentions(sentence, name) {
  var s = sentence.toLowerCase(), n = name.toLowerCase();
  if (s.indexOf(n) >= 0) return true;
  var words = n.split(" "), last = words[words.length - 1];
  var keys = words.filter(function (w) { return w.length >= 4 && !GENERIC_WORDS[w]; });
  if (!GENERIC_WORDS[last] && keys.indexOf(last) < 0) keys.push(last);
  return keys.some(function (w) {
    var stem = w.replace(/(es|s)$/, "");
    return new RegExp("\\b" + stem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(e?s)?\\b").test(s);
  });
}

// the amount at the start of a line: "1 1/2 cups (190 g) all-purpose flour" → "1 1/2 cups"
function amountOf(line) {
  var s = line.replace(/^[-*•·\s]+/, "").replace(/\([^)]*\)/g, " ").trim();
  var q = s.match(QTY); if (!q) return "";
  var rest = s.slice(q[0].length), u = rest.match(UNITS);
  return (q[0] + (u ? u[0] : "")).trim();
}

// the color something turns into once it's prepped or poured
function prepColor(p) {
  var k = p.art.kind, n = p.name.toLowerCase();
  if (/flour/.test(n)) return "#f4efe4";
  if (/sugar|salt\b|baking/.test(n)) return "#f7f4ec";
  if (/milk|cream/.test(n)) return "#fbfaf2";
  if (/butter/.test(n)) return "#f2d36b";
  if (/vanilla/.test(n)) return "#5a3a1e";
  if (/syrup|honey/.test(n)) return "#b5692a";
  if (/oil/.test(n)) return "#c9b04a";
  if (/egg/.test(n)) return "#f2c14e";
  var map = { onion: "#f3e3c0", carrot: "#ee7d2a", celery: "#a9cc78", garlic: "#f6f1e4", tomato: "#d8352a", leafy: "#8cc35a",
    can: "#b8321f", meat: "#c8743a", shakers: "#d9d2c4" };
  return map[k] || p.art.c || "#c9a04f";
}
function mixColor(colors) {
  if (!colors.length) return "#efe3c8";
  var r = 0, g = 0, b = 0;
  colors.forEach(function (c) { var v = parseInt(c.slice(1), 16); r += v >> 16; g += (v >> 8) & 255; b += v & 255; });
  var n = colors.length;
  return "#" + ((1 << 24) + (Math.round(r / n) << 16) + (Math.round(g / n) << 8) + Math.round(b / n)).toString(16).slice(1);
}

// knife and grater jobs, read from words like "finely chopped" in an ingredient line
function knifeJob(p) {
  var l = p.line.toLowerCase(), k = p.art.kind;
  if (/\bminced?\b/.test(l)) return { verb: "Mince", n: 10, piece: "dot" };
  if (/\b(diced?|cubed)\b/.test(l)) return { verb: "Dice", n: 8, piece: "cube" };
  if (/\bchop(ped)?\b/.test(l)) return { verb: "Chop", n: 7, piece: "cube" };
  if (/\bslic(ed|e)\b/.test(l)) return { verb: "Slice", n: 6, piece: "disc" };
  if (/\b(shredded|shred|grated|grate|zested)\b/.test(l)) {
    if (k === "cheese" || /cheese|parmesan|ginger|zest|nutmeg/.test(l)) return { verb: "Grate", n: 8, piece: "string", tool: "grater" };
    return { verb: "Shred", n: 8, piece: "strip" };
  }
  if (/\b(wedges|quartered|halved|cut into)\b/.test(l)) return { verb: "Cut", n: 4, piece: "wedge" };
  return null;
}

// can this be poured into a measuring cup? (has a cup/spoon amount, or is a pinch of seasoning)
function measurable(p) {
  var amt = amountOf(p.line);
  if (/(cup|tbsp|tablespoon|tsp|teaspoon|ml|millilit|\bg\b|gram|oz|ounce|lit(er|re)|pinch|dash)/i.test(amt)) return true;
  return !amt && (p.art.kind === "spice" || p.art.kind === "shakers");
}

function buildPrepTasks(pairs, steps) {
  var tasks = [], used = {}, knifed = {}, inStep = {}, bowls = 0;
  function the(n) { return n.toLowerCase(); }

  // 1) the ingredient list: chopping, grating, cutting, opening cans
  pairs.forEach(function (p) {
    var job = knifeJob(p);
    if (job) {
      var pieces = job.tool === "grater" ? "" : " into " + (job.n + 1) + (job.piece === "wedge" ? " wedges" : " pieces");
      tasks.push({ type: job.tool === "grater" ? "grate" : "knife", verb: job.verb, title: job.verb + " the " + the(p.name) + pieces, short: job.verb + " " + the(p.name),
        n: job.n, piece: job.piece, items: [p], color: prepColor(p) });
      used[p.name] = knifed[p.name] = true;
    } else if (p.art.kind === "can") {
      tasks.push({ type: "open", verb: "Turn", title: "Open the " + the(p.name), short: "Open " + the(p.name), n: 5, items: [p], color: prepColor(p) });
      used[p.name] = knifed[p.name] = true;
    }
  });

  // 2) steps before the first cooking step: measure, mix, crack eggs, season
  for (var i = 0; i < steps.length; i++) {
    if (HEAT_WORDS.test(steps[i])) break;
    steps[i].split(/(?<=[.!?])\s+/).forEach(function (s) {
      var inv = pairs.filter(function (p) { return !inStep[p.name] && mentions(s, p.name); });
      if (/\b(rub|season|coat)\b/i.test(s)) {
        var meat = inv.filter(function (p) { return p.art.kind === "meat"; })[0];
        if (meat) {
          tasks.push({ type: "season", verb: "Shake", title: "Season the " + the(meat.name), short: "Season " + the(meat.name), n: 6, items: [meat], color: prepColor(meat) });
          inv.forEach(function (p) { used[p.name] = inStep[p.name] = true; });
          return;
        }
      }
      if (/\b(whisk|beat|mix|stir|combine|fold|mash)\b/i.test(s)) {
        var verb = /\b(whisk|beat)\b/i.test(s) ? "Whisk" : /\bmix\b/i.test(s) ? "Mix" : "Stir";
        var eggs = inv.filter(function (p) { return p.art.kind === "eggs"; });
        var pour = inv.filter(function (p) { return p.art.kind !== "eggs" && p.art.kind !== "meat" && !knifed[p.name] && measurable(p); });
        var fresh = inv.filter(function (p) { return !knifed[p.name]; });
        var label = pour.some(function (p) { return /flour|sugar/i.test(p.name); }) ? "dry ingredients"
          : fresh.some(function (p) { return /milk|cream|butter|oil|vanilla|banana/i.test(p.name); }) || eggs.length ? "wet ingredients"
          : pour.length && pour.every(function (p) { return p.art.kind === "spice" || p.art.kind === "shakers"; }) ? "spices" : "ingredients";
        var colors = [];
        eggs.forEach(function (e) {
          tasks.push({ type: "crack", verb: "Crack", title: "Crack the egg", short: "Crack egg", n: 3, items: [e], color: "#f2c14e" });
          colors.push("#f2c14e");
        });
        if (pour.length) {
          tasks.push({ type: "measure", verb: "Hold to pour", title: "Measure the " + label, short: "Measure " + label.replace(" ingredients", ""), items: pour });
          pour.forEach(function (p) { colors.push(prepColor(p)); });
        }
        fresh.forEach(function (p) { if (pour.indexOf(p) < 0 && eggs.indexOf(p) < 0) colors.push(prepColor(p)); });
        inv.forEach(function (p) { used[p.name] = inStep[p.name] = true; });
        if (fresh.length) {
          bowls++;
          tasks.push({ type: "mix", verb: verb, title: verb + " the " + label, short: verb + " " + label.replace(" ingredients", ""), n: 10, items: fresh, color: mixColor(colors), colors: colors });
        } else if (bowls >= 1) {
          tasks.push({ type: "mix", verb: verb, title: verb + " it all together", short: verb + " together", n: 8, items: [], color: "#f1d9a0", colors: ["#f4efe4", "#f2d36b", "#efe3c8"], combine: true });
        }
      }
    });
  }
  tasks.forEach(function (t) {
    t.budget = 10;                                   // every job fits in 10 seconds (Chef Cat helps after that)
  });
  return { tasks: tasks, used: used };
}
