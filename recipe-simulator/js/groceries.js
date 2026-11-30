// =====================================================================
//  GROCERIES: little illustrations of food, drawn in code (64 × 64 box)
// =====================================================================
function tint(hex, amt) {             // amt < 0 darkens, amt > 0 lightens
  var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  function f(c) { return Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt); }
  return "#" + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1);
}
var artCount = 0;
function stops(list) { return list.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"/>'; }).join(""); }
function cyl(c) { return [[0, tint(c, -.3)], [.3, c], [.45, tint(c, .25)], [.62, c], [1, tint(c, -.35)]]; }
function ball(c) { return [[0, tint(c, .4)], [.55, c], [1, tint(c, -.32)]]; }
var HL = function (x, y, h) { return '<rect x="' + x + '" y="' + y + '" width="3" height="' + h + '" rx="1.5" fill="#fff" opacity=".45"/>'; };

// One drawing per kind of grocery. C = round shading, B = ball shading, M = metal.
var ART = {
  bottle: function (c, c2, C) { return '<rect x="27" y="4" width="10" height="7" rx="2" fill="' + tint(c2 === "#f3e9d8" ? c : c2, -.35) + '"/>' +
    '<path d="M28 10h8v6c0 3 7 5 7 11v29a4 4 0 0 1-4 4H25a4 4 0 0 1-4-4V27c0-6 7-8 7-11z" fill="' + C + '"/>' +
    '<rect x="21" y="32" width="22" height="14" fill="' + c2 + '"/>' + HL(25, 18, 36); },
  smallBottle: function (c, c2, C) { return '<rect x="27" y="16" width="10" height="7" rx="2" fill="#2b1d14"/>' +
    '<path d="M28 22h8v4c0 2 5 3 5 8v22a3 3 0 0 1-3 3H26a3 3 0 0 1-3-3V34c0-5 5-6 5-8z" fill="' + C + '"/>' +
    '<rect x="23" y="38" width="18" height="12" fill="' + c2 + '"/>' + HL(26, 28, 26); },
  jar: function (c, c2, C) { return '<rect x="18" y="10" width="28" height="9" rx="2" fill="' + c2 + '"/>' +
    '<rect x="16" y="18" width="32" height="40" rx="7" fill="' + C + '"/>' +
    '<rect x="16" y="30" width="32" height="14" fill="#fffaf0" opacity=".9"/>' + HL(20, 21, 32); },
  can: function (c, c2, C, B, M, s) { var t = s.small ? 30 : 12, h = 58 - t;
    return '<rect x="18" y="' + t + '" width="28" height="' + h + '" rx="3" fill="' + M + '"/>' +
    '<rect x="18" y="' + (t + 4) + '" width="28" height="' + (h - 8) + '" fill="' + C + '"/>' +
    '<rect x="18" y="' + (t + h / 2 - 3) + '" width="28" height="6" fill="' + c2 + '"/>' +
    '<ellipse cx="32" cy="' + t + '" rx="14" ry="3" fill="#dfe3e6" stroke="#aab1b6"/>' + HL(22, t + 5, h - 10); },
  carton: function (c, c2) { return '<path d="M18 22h24v38H18z" fill="' + c + '"/><path d="M42 22l8-4v38l-8 4z" fill="' + tint(c, -.22) + '"/>' +
    '<path d="M18 22l6-10h24l2 6-8 4z" fill="' + tint(c, .18) + '"/><path d="M24 12h24v-4H24z" fill="' + tint(c, -.1) + '"/>' +
    '<rect x="21" y="32" width="18" height="14" rx="2" fill="' + c2 + '"/>' + HL(20, 24, 32); },
  tub: function (c, c2, C) { return '<path d="M14 30h36l-4 26a4 4 0 0 1-4 3H22a4 4 0 0 1-4-3z" fill="' + C + '"/>' +
    '<rect x="13" y="25" width="38" height="7" rx="3" fill="' + c2 + '"/><rect x="20" y="38" width="24" height="10" rx="2" fill="' + c2 + '" opacity=".85"/>'; },
  box: function (c, c2, C) { return '<rect x="20" y="6" width="24" height="54" rx="2" fill="' + C + '"/>' +
    '<rect x="24" y="16" width="16" height="26" rx="3" fill="#f4dca4"/>' +
    '<g stroke="#e0b25e" stroke-width="1.2"><path d="M27 17v24M30 17v24M33 17v24M36 17v24"/></g>' +
    '<rect x="20" y="47" width="24" height="7" fill="' + c2 + '"/>'; },
  bag: function (c, c2, C) { return '<path d="M16 18h32l2 39a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3z" fill="' + C + '"/>' +
    '<path d="M16 18l4-9h24l4 9z" fill="' + tint(c, -.1) + '"/><rect x="15" y="32" width="34" height="13" fill="' + c2 + '"/>'; },
  spice: function (c, c2, C) { return '<rect x="24" y="16" width="16" height="9" rx="2" fill="' + c2 + '"/>' +
    '<rect x="22" y="24" width="20" height="34" rx="4" fill="' + C + '"/>' +
    '<rect x="22" y="35" width="20" height="12" fill="#fffaf0" opacity=".92"/>' + HL(25, 27, 28); },
  shakers: function () { return '<rect x="15" y="16" width="14" height="8" rx="3" fill="#b8bfc4"/><rect x="13" y="22" width="18" height="36" rx="6" fill="#f2f0ea" stroke="#d6d2c8"/>' +
    '<rect x="35" y="16" width="14" height="8" rx="3" fill="#b8bfc4"/><rect x="33" y="22" width="18" height="36" rx="6" fill="#4a403b"/>' +
    '<g fill="#8b9399"><circle cx="20" cy="19" r="1"/><circle cx="24" cy="19" r="1"/><circle cx="42" cy="19" r="1"/></g>' + HL(16, 26, 26) + HL(36, 26, 26); },
  onion: function (c, c2, C, B) { return '<path d="M32 18c-1-4 0-8 2-10" stroke="#8a6a32" stroke-width="2" fill="none" stroke-linecap="round"/>' +
    '<path d="M32 16C18 22 12 36 16 48c4 10 28 10 32 0 4-12-2-26-16-32z" fill="' + B + '"/>' +
    '<path d="M32 18c-6 10-6 28-2 39M32 18c6 10 6 28 2 39" stroke="' + tint(c, -.3) + '" stroke-width="1.2" fill="none" opacity=".55"/>'; },
  tomato: function (c, c2, C, B) { return '<ellipse cx="32" cy="40" rx="20" ry="17" fill="' + B + '"/>' +
    '<path d="M32 26l-7-3 5-1-2-5 4 3 4-3-2 5 5 1z" fill="#3f7a2e"/><ellipse cx="25" cy="33" rx="5" ry="3" fill="#fff" opacity=".35"/>'; },
  citrus: function (c, c2, C, B) { return '<ellipse cx="32" cy="42" rx="19" ry="15" fill="' + B + '"/><circle cx="13.5" cy="42" r="2" fill="' + tint(c, -.25) + '"/>' +
    '<circle cx="50.5" cy="42" r="2" fill="' + tint(c, -.25) + '"/><ellipse cx="26" cy="36" rx="5" ry="3" fill="#fff" opacity=".3"/>'; },
  apple: function (c, c2, C, B) { return '<path d="M32 22c-10-6-20 2-18 16 2 14 10 20 18 18 8 2 16-4 18-18 2-14-8-22-18-16z" fill="' + B + '"/>' +
    '<path d="M32 22c0-5 1-9 3-11" stroke="#5a3a1e" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
    '<path d="M35 16c6-4 10-2 11 0-4 3-8 3-11 0z" fill="#5f9a3c"/><ellipse cx="24" cy="32" rx="4" ry="3" fill="#fff" opacity=".35"/>'; },
  carrot: function (c, c2, C) { return '<g stroke="#4f8a34" stroke-width="3" fill="none" stroke-linecap="round"><path d="M30 15c-5-7-9-6-8-2M32 15c0-9 4-10 4-6M34 15c5-6 9-4 6 0"/></g>' +
    '<path d="M25 16c0-2 14-2 14 0l-6 42c-1 2-1 2-2 0z" fill="' + C + '"/>' +
    '<path d="M27 26h4M30 36h4M29 46h3" stroke="' + tint(c, -.3) + '" stroke-width="1.4" stroke-linecap="round"/>'; },
  celery: function () { return '<g stroke-linecap="round" fill="none"><path d="M24 58c-2-16 0-30 2-44" stroke="#a9cc78" stroke-width="7"/>' +
    '<path d="M32 58c0-16 0-32 0-46" stroke="#bcd98e" stroke-width="7"/><path d="M40 58c2-16 0-30-2-44" stroke="#9cc46a" stroke-width="7"/></g>' +
    '<g fill="#5f9a3c"><circle cx="25" cy="12" r="5"/><circle cx="32" cy="9" r="5"/><circle cx="39" cy="12" r="5"/></g>'; },
  garlic: function () { return '<path d="M32 18c0-4 0-8 2-11" stroke="#d6caa9" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<path d="M32 18c-12 4-18 16-16 26 2 12 30 12 32 0 2-10-4-22-16-26z" fill="#f6f1e4" stroke="#d6caa9"/>' +
    '<path d="M32 20c-4 10-4 26 0 35M32 20c-8 8-10 24-8 32M32 20c8 8 10 24 8 32" stroke="#d6caa9" stroke-width="1.2" fill="none"/>'; },
  leafy: function () { return '<circle cx="32" cy="40" r="19" fill="#6fa544"/>' +
    '<path d="M14 42c2-14 12-20 18-18 8-4 18 4 18 18-4-6-10-8-18-6-8-2-14 0-18 6z" fill="#a5cf72"/>' +
    '<path d="M32 26v30M32 42l-9-8M32 48l9-9" stroke="#e4f2c8" stroke-width="1.6" fill="none" stroke-linecap="round"/>'; },
  banana: function () { return '<path d="M12 30c4 18 24 26 40 16 2-2 0-4-2-3-14 6-28 0-34-15-1-2-4-1-4 2z" fill="#f2cf3b" stroke="#c9a12a"/>' +
    '<path d="M14 26c-1-3 2-5 3-2" stroke="#5a3a1e" stroke-width="3" fill="none" stroke-linecap="round"/>'; },
  grapes: function () { var g = ""; [[26, 26], [34, 26], [42, 28], [22, 34], [30, 34], [38, 35], [26, 42], [34, 43], [30, 50]].forEach(function (p) {
      g += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="6" fill="#7b3f8a"/><circle cx="' + (p[0] - 2) + '" cy="' + (p[1] - 2) + '" r="1.6" fill="#fff" opacity=".4"/>'; });
    return '<path d="M32 20c0-6 2-10 6-12" stroke="#5a3a1e" stroke-width="2.5" fill="none" stroke-linecap="round"/>' + g; },
  meat: function (c, c2, C, B) { return '<path d="M8 38h48l-3 18a3 3 0 0 1-3 2H14a3 3 0 0 1-3-2z" fill="#f4f1ea" stroke="#d8d2c4"/>' +
    '<path d="M12 39c2-10 12-14 20-12 10-2 20 4 20 12z" fill="' + B + '"/>' +
    '<g fill="' + tint(c, .45) + '" opacity=".8"><circle cx="22" cy="34" r="1.6"/><circle cx="30" cy="31" r="1.4"/><circle cx="40" cy="33" r="1.6"/><circle cx="46" cy="36" r="1.2"/></g>' +
    '<path d="M10 35q22-14 44 0" stroke="#fff" stroke-opacity=".7" stroke-width="2" fill="none"/>' +
    '<rect x="36" y="44" width="14" height="8" rx="1" fill="#fffaf0" stroke="#d8c8a8"/>'; },
  eggs: function () { return '<path d="M8 36l4-14h40l4 14z" fill="#ddd2bb"/>' +
    '<g fill="#fbf4e6" stroke="#e2d6be"><ellipse cx="17" cy="34" rx="5.5" ry="7"/><ellipse cx="27" cy="34" rx="5.5" ry="7"/><ellipse cx="37" cy="34" rx="5.5" ry="7"/><ellipse cx="47" cy="34" rx="5.5" ry="7"/></g>' +
    '<path d="M8 36h48v14a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" fill="#c9b994"/>' +
    '<path d="M14 40c2 6 6 6 8 0M24 40c2 6 6 6 8 0M34 40c2 6 6 6 8 0M44 40c2 6 6 6 8 0" stroke="#b3a27c" fill="none"/>'; },
  butter: function () { return '<path d="M10 36l6-6h40l-6 6z" fill="#fbe9a0"/><path d="M50 36l6-6v16l-6 6z" fill="#d9bb52"/>' +
    '<rect x="10" y="36" width="40" height="16" fill="#f4d870"/><path d="M28 36h22v16H28z" fill="#fffaf0"/>' +
    '<path d="M28 36l2 16" stroke="#e2d4b4"/><rect x="34" y="40" width="12" height="8" rx="1" fill="#3d74b8" opacity=".8"/>'; },
  cheese: function (c, c2, C, B, M, s) { return '<path d="M10 44L40 28l14 8z" fill="' + tint(c, .25) + '"/><path d="M10 44l44-8v18H10z" fill="' + c + '"/>' +
    '<path d="M54 36v18" stroke="' + tint(c, -.3) + '" stroke-width="3"/>' +
    (s.holes ? '<g fill="' + tint(c, -.2) + '"><circle cx="20" cy="48" r="2.5"/><circle cx="32" cy="45" r="2"/><circle cx="42" cy="50" r="2.5"/></g>' :
               '<path d="M10 54h44" stroke="' + tint(c, -.35) + '" stroke-width="3"/>'); },
  stack: function () { var s = ""; for (var i = 0; i < 6; i++) s += '<ellipse cx="32" cy="' + (52 - i * 4) + '" rx="24" ry="7" fill="#efdcae" stroke="#cfb47a"/>';
    return s + '<g fill="#c49a54" opacity=".6"><circle cx="24" cy="31" r="1.5"/><circle cx="38" cy="30" r="2"/><circle cx="31" cy="34" r="1.2"/></g>'; },
  cereal: function (c, c2, C) { return '<rect x="16" y="8" width="30" height="52" rx="2" fill="' + C + '"/><path d="M46 8l6 4v46l-6 2z" fill="' + tint(c, -.25) + '"/>' +
    '<rect x="19" y="13" width="24" height="9" rx="2" fill="' + c2 + '"/><ellipse cx="31" cy="38" rx="11" ry="4" fill="#fffaf0"/>' +
    '<path d="M20 38a11 9 0 0 0 22 0z" fill="' + c2 + '"/><g fill="#e0a64a"><circle cx="26" cy="36" r="2"/><circle cx="31" cy="35" r="2"/><circle cx="36" cy="36.5" r="2"/></g>'; },
  bread: function () { return '<path d="M10 46c0-14 10-20 22-20s22 6 22 20v8a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3z" fill="#c98a43"/>' +
    '<path d="M18 34l4 6M28 30l4 6M38 30l4 6" stroke="#f1d39a" stroke-width="2.5" stroke-linecap="round"/>'; }
};

// Draws one grocery. extra = extra attributes for the outer <svg> (position and size when used in the kitchen)
function drawGrocery(spec, extra) {
  var id = "g" + (++artCount), c = spec.c || "#c9a04f", c2 = spec.c2 || "#fffaf0";
  var defs = '<defs><linearGradient id="' + id + 'c" x1="0" x2="1">' + stops(cyl(c)) + '</linearGradient>' +
    '<radialGradient id="' + id + 'b" cx=".38" cy=".32" r=".75">' + stops(ball(c)) + '</radialGradient>' +
    '<linearGradient id="' + id + 'm" x1="0" x2="1">' + stops(cyl("#c9cfd4")) + '</linearGradient></defs>';
  var body = (ART[spec.kind] || ART.jar)(c, c2, "url(#" + id + "c)", "url(#" + id + "b)", "url(#" + id + "m)", spec);
  return '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"' + (extra || "") + '>' + defs +
    (spec.noShadow ? '' : '<ellipse cx="32" cy="60" rx="20" ry="3" fill="#000" opacity=".18"/>') + body + '</svg>';
}

// Picks a drawing for an ingredient from the words in its name, and whether it's kept cold (fridge) or dry (pantry)
var COLD_KINDS = ["meat", "eggs", "butter", "cheese", "tub", "carton", "leafy", "celery", "carrot", "citrus", "grapes", "apple"];
function groceryFor(name) {
  var spec = pickDrawing(name);
  spec.cold = COLD_KINDS.indexOf(spec.kind) >= 0 || /ketchup|mustard|mayo|pickle|jam|jelly|salsa|juice/i.test(name);
  return spec;
}
function pickDrawing(name) {
  var n = name.toLowerCase();
  function has() { for (var i = 0; i < arguments.length; i++) if (n.indexOf(arguments[i]) >= 0) return true; return false; }
  if (has("salt and pepper", "salt & pepper")) return { kind: "shakers", group: 0 };
  if (has("peanut butter")) return { kind: "jar", c: "#c98a43", c2: "#c8102e", group: 0 };
  if (has("cereal")) return { kind: "cereal", c: "#e8b923", c2: "#3d74b8", group: 0 };
  if (has("cracker")) return { kind: "cereal", c: "#c8321f", c2: "#f2c94c", group: 0 };
  if (has("soup")) return { kind: "can", c: "#f4efe4", c2: "#c8102e", group: 0 };
  if (has("coffee")) return { kind: "bag", c: "#4a2b17", c2: "#c9a04f", group: 0 };
  if (has("chips")) return { kind: "bag", c: "#f2c230", c2: "#c8102e", group: 0 };
  if (has("powder", "oregano", "cumin", "paprika", "cinnamon", "basil", "thyme", "nutmeg", "seasoning", "spice", "flakes", "baking soda", "rosemary", "ginger")) {
    var col = has("oregano", "basil", "thyme", "rosemary") ? "#6b7f3a" : has("chili", "paprika", "flakes") ? "#b8461f" : has("cumin", "nutmeg", "ginger") ? "#a8742e"
      : has("cinnamon") ? "#8a4b25" : has("baking") ? "#f4f1ea" : has("garlic", "onion") ? "#e6d3a3" : "#a0733a";
    return { kind: "spice", c: col, c2: has("baking") ? "#c8102e" : "#3a2a1e", group: 0 };
  }
  if (has("salt")) return { kind: "spice", c: "#f7f5ef", c2: "#9aa3ab", group: 0 };
  if (has("pepper") && !has("bell")) return { kind: "spice", c: "#3b3330", c2: "#9aa3ab", group: 0 };
  if (has("tomato paste")) return { kind: "can", c: "#c8321f", c2: "#2e6b2a", small: true, group: 0 };
  if (has("crushed tomato", "canned", "diced tomatoes", "tomato sauce", "beans", "broth", "stock", "coconut milk")) return { kind: "can", c: "#c8321f", c2: "#f3e9d8", group: 0 };
  if (has("garlic")) return { kind: "garlic", group: 3 };
  if (has("onion", "shallot")) return { kind: "onion", c: has("red onion") ? "#8e3a5a" : "#d9a35b", group: 3 };
  if (has("carrot")) return { kind: "carrot", c: "#ee7d2a", group: 3 };
  if (has("celery")) return { kind: "celery", group: 3 };
  if (has("lettuce", "spinach", "cabbage", "kale", "greens")) return { kind: "leafy", group: 3 };
  if (has("tomato")) return { kind: "tomato", c: "#d8352a", group: 3 };
  if (has("lime")) return { kind: "citrus", c: "#7fb23a", group: 3 };
  if (has("lemon")) return { kind: "citrus", c: "#f2d13a", group: 3 };
  if (has("banana")) return { kind: "banana", group: 3 };
  if (has("apple")) return { kind: "apple", c: "#c8322b", group: 3 };
  if (has("grape")) return { kind: "grapes", group: 3 };
  if (has("chicken", "turkey")) return { kind: "meat", c: "#f0b29a", group: 2 };
  if (has("fish", "salmon", "shrimp")) return { kind: "meat", c: "#f08a6a", group: 2 };
  if (has("beef", "steak", "pork", "sausage", "lamb", "bacon", "meat", "ham")) return { kind: "meat", c: "#b5413a", group: 2 };
  if (has("egg")) return { kind: "eggs", group: 1 };
  if (has("butter") && !has("buttermilk")) return { kind: "butter", group: 1 };
  if (has("parmesan")) return { kind: "cheese", c: "#f2e2a8", group: 1 };
  if (has("cheese", "cheddar", "mozzarella")) return { kind: "cheese", c: "#f4c542", holes: true, group: 1 };
  if (has("sour cream", "yogurt", "cream cheese")) return { kind: "tub", c: "#fbfaf4", c2: has("yogurt") ? "#e46a8a" : "#3d74b8", group: 1 };
  if (has("milk", "cream")) return { kind: "carton", c: "#fbfbf6", c2: "#3d74b8", group: 1 };
  if (has("juice")) return { kind: "carton", c: "#f29a26", c2: "#3f7a2e", group: 1 };
  if (has("vanilla")) return { kind: "smallBottle", c: "#3b2416", c2: "#f3e9d8", group: 0 };
  if (has("olive oil")) return { kind: "bottle", c: "#8a9a2e", c2: "#f3e9d8", group: 0 };
  if (has("syrup", "honey")) return { kind: "bottle", c: "#a65d1e", c2: "#f3e9d8", group: 0 };
  if (has("soy sauce")) return { kind: "bottle", c: "#2b1a12", c2: "#c8102e", group: 0 };
  if (has("ketchup")) return { kind: "bottle", c: "#c7271c", c2: "#f3e9d8", group: 0 };
  if (has("mustard")) return { kind: "bottle", c: "#e8b923", c2: "#c7271c", group: 0 };
  if (has("oil", "vinegar", "sauce")) return { kind: "bottle", c: "#d9b44a", c2: "#f3e9d8", group: 0 };
  if (has("salsa")) return { kind: "jar", c: "#c8321f", c2: "#3a6b2e", group: 0 };
  if (has("pickle")) return { kind: "jar", c: "#6f8f2e", c2: "#3a6b2e", group: 0 };
  if (has("jam", "jelly")) return { kind: "jar", c: "#b5233a", c2: "#e9d6a5", group: 0 };
  if (has("mayo")) return { kind: "jar", c: "#fbf6e6", c2: "#3d74b8", group: 0 };
  if (has("spaghetti", "pasta", "noodle", "macaroni", "penne", "lasagna", "linguine")) return { kind: "box", c: "#2f5fa8", c2: "#fffaf0", group: 0 };
  if (has("tortilla")) return { kind: "stack", group: 0 };
  if (has("flour")) return { kind: "bag", c: "#f4efe4", c2: "#c8102e", group: 0 };
  if (has("sugar")) return { kind: "bag", c: "#f8f6f0", c2: "#3d74b8", group: 0 };
  if (has("rice", "oats", "chips")) return { kind: "bag", c: "#efe3c8", c2: "#7a4a2a", group: 0 };
  if (has("bread", "bun", "roll")) return { kind: "bread", group: 0 };
  // anything else: a jar in a color picked from its name
  var h = 0; for (var i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) % 360;
  var palette = ["#c8321f", "#3d74b8", "#6f8f2e", "#a65d1e", "#7b3f8a", "#d9a35b"];
  return { kind: "jar", c: palette[h % palette.length], c2: "#fffaf0", group: 0 };
}


// =====================================================================
//  READING A RECIPE: find the ingredient lines and turn them into names
// =====================================================================
var FRACTION = "¼½¾⅓⅔⅛⅜⅝⅞";
var QTY = new RegExp("^((\\d+\\s+)?\\d+\\/\\d+|\\d+([.,]\\d+)?|[" + FRACTION + "])(\\s*(-|–|to)\\s*((\\d+\\s+)?\\d+\\/\\d+|\\d+([.,]\\d+)?))?\\s*", "i");
var STARTS_WITH_QTY = new RegExp("^([-*•·]\\s*)?(\\d|[" + FRACTION + "])");
var NUMBERED_STEP = /^(step\s*)?\d+\s*[.):]\s+\S/i;
var UNITS = /^(cups?|c\.|tablespoons?|tbsps?\.?|tbs\.?|teaspoons?|tsps?\.?|pounds?|lbs?\.?|ounces?|oz\.?|grams?|g|kilograms?|kg|millilit(er|re)s?|ml|lit(er|re)s?|l|cans?|jars?|packages?|pkgs?\.?|boxes?|bags?|bottles?|cloves?|stalks?|sticks?|slices?|pieces?|pinch(es)?|dash(es)?|handfuls?|bunch(es)?|heads?|sprigs?)\b\.?\s*/i;

function shortName(line) {
  var s = line.replace(/^[-*•·\s]+/, "").replace(/\([^)]*\)/g, " ").trim();
  s = s.replace(QTY, "").replace(QTY, "");
  s = s.replace(UNITS, "").replace(/^of\s+/i, "");
  s = s.replace(/,\s*(finely|roughly|thinly|coarsely)?\s*(chopped|minced|diced|sliced|grated|shredded|cut|peeled|crushed|softened|melted|beaten|divided|to taste|to serve|for serving|plus|at room|room temp|optional|drained|rinsed|halved|quartered|cubed|torn|zested|juiced)\b.*$/i, "");
  s = s.replace(/\s+(to serve|for serving|to taste|for the pan|optional)\s*$/i, "");
  s = s.replace(/\s+(stalks?|cloves?|sprigs?|heads?|slices?|leaves)\s*$/i, "");
  s = s.replace(/\b(boneless|skinless|large|small|medium|ripe|fresh|freshly|finely|roughly|chopped|minced|diced|sliced|grated|shredded|melted|softened|all-purpose|plain|extra[- ]virgin|unsalted|salted|whole|dried|ground(?=\s+(cumin|cinnamon|nutmeg|ginger|cloves|coriander)))\b/gi, " ");
  s = s.replace(/\s+/g, " ").replace(/^[,\s]+/, "").replace(/,.*$/, "").replace(/[.…:;\s]+$/, "").trim();
  if (!s) return "";
  s = s.charAt(0).toUpperCase() + s.slice(1);
  return s.length > 28 ? s.slice(0, 26).trim() + "…" : s;
}

function ingredientLines(text) {
  var lines = text.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
  var out = [];
  // 1) a recipe with an "Ingredients" heading: take everything until the steps start
  var start = -1;
  lines.forEach(function (l, i) { if (start < 0 && /^ingredients?\b\s*:?\s*$/i.test(l)) start = i; });
  if (start >= 0) {
    for (var i = start + 1; i < lines.length; i++) {
      if (/^(directions|instructions|method|steps|preparation|how to make)\b/i.test(lines[i]) || NUMBERED_STEP.test(lines[i])) break;
      out.push(lines[i]);
    }
  } else {
    // 2) no heading: take lines that start with an amount ("2 cups flour") or a bullet, but not numbered steps
    lines.slice(1).forEach(function (l) {
      if (NUMBERED_STEP.test(l)) return;
      if (STARTS_WITH_QTY.test(l) || /^[-*•·]\s+/.test(l)) out.push(l);
    });
  }
  // "3 bananas, 2 cups flour" on one line → two ingredients
  var split = [];
  out.forEach(function (l) { l.split(new RegExp(",\\s*(?=\\d|[" + FRACTION + "])")).forEach(function (p) { split.push(p); }); });
  return split;
}

function ingredientNames(lines) {
  var seen = {}, names = [];
  lines.forEach(function (l) {
    var n = shortName(l);
    if (n && n.length > 1 && !seen[n.toLowerCase()]) { seen[n.toLowerCase()] = true; names.push(n); }
  });
  return names.slice(0, 18);
}

// Gets the words out of a recipe: typed text, or the attached file (PDF, Word or text)
function loadScript(src) {
  return new Promise(function (ok, fail) {
    if (document.querySelector('script[src="' + src + '"]')) return ok();
    var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = fail; document.head.appendChild(s);
  });
}
function recipeWords(recipe) {
  if (recipe.ingredients) return Promise.resolve(null);              // the example recipes already have their list
  if (recipe.text && (ingredientLines(recipe.text).length || !recipe.file)) return Promise.resolve(recipe.text);
  var f = recipe.file;
  if (!f) return Promise.resolve(recipe.text || "");
  if (/\.txt$/i.test(f.name)) return f.text();
  if (/\.pdf$/i.test(f.name)) {
    var base = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
    return loadScript(base + "pdf.worker.min.js").then(function () { return loadScript(base + "pdf.min.js"); })
      .then(function () { return f.arrayBuffer(); })
      .then(function (buf) { return window.pdfjsLib.getDocument({ data: buf }).promise; })
      .then(function (pdf) {
        var pages = [];
        for (var p = 1; p <= Math.min(pdf.numPages, 6); p++) pages.push(pdf.getPage(p).then(function (pg) { return pg.getTextContent(); }));
        return Promise.all(pages);
      })
      .then(function (contents) {
        return contents.map(function (tc) {
          var lines = [], line = "", lastY = null;
          tc.items.forEach(function (it) {
            var y = Math.round(it.transform[5]);
            if (lastY !== null && Math.abs(y - lastY) > 2) { lines.push(line); line = ""; }
            line += it.str; lastY = y;
            if (it.hasEOL) { lines.push(line); line = ""; lastY = null; }
          });
          lines.push(line);
          return lines.join("\n");
        }).join("\n");
      });
  }
  if (/\.docx$/i.test(f.name)) {
    return loadScript("https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js")
      .then(function () { return f.arrayBuffer(); })
      .then(function (buf) { return window.mammoth.extractRawText({ arrayBuffer: buf }); })
      .then(function (r) { return r.value; });
  }
  return Promise.resolve(recipe.text || "");                          // old .doc files can't be read in the browser
}
