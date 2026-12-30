"use strict";
/* Asciium: original medieval ASCII forge. All artwork, glyph sets and code are original. */
var $ = function(id){ return document.getElementById(id); };
function clamp(v,a,b){ return Math.max(a, Math.min(b, v)); }
function lerp(a,b,t){ return a + (b-a)*t; }

/* ---------------- character sets: 48 sets, 11 categories ---------------- */
var CATEGORIES = [
  ["Classic ASCII", [
    ["Standard Ramp", " .:-=+*#%@"],
    ["Typewriter Dense", " .',:;i1tfLCG08@"],
    ["Minimal Dots", " .·:••●"],
    ["Letters Only", " .iljtfraoeLCGQMW@"],
    ["Punctuation Storm", " .,'`^\":;!|/()[]{}<>#%@"]
  ]],
  ["Blocks and Shades", [
    ["Shade Steps", " ░▒▓█"],
    ["Full Blocks", " ▁▂▃▄▅▆▇█"],
    ["Half Blocks", " ▄▀▌▐█"],
    ["Quadrant Tiles", " ▖▗▘▝▚▞▙▟█"]
  ]],
  ["Braille", [
    ["Braille Dense", " ⠁⠂⠄⠆⠇⠏⠟⠿⣿"],
    ["Braille Sparse", " ⠁⠈⠐⠠⢀⢈⣀⣠⣤⣶⣿"],
    ["Braille Columns", " ⠁⠃⠇⡇⡏⡟⡿⣿"],
    ["Braille Orbs", " ⠂⠆⠖⠶⠾⣾⣿"]
  ]],
  ["Runes and Medieval", [
    ["Elder Runes", " ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ"],
    ["Younger Runes", " ᚠᚢᚦᚬᚱᚴᚼᚾᛁᛅᛋᛏᛒᛘᛚᛦ"],
    ["Relic Glyphs", " ·†‡✠♱♰⚜♜♞♛♚"],
    ["Heraldry", " ·⚜♜♞♝♟♛♚"],
    ["Monastery Marks", " ·†‡§¶✚✠♰"],
    ["Sword and Shield", " ·|†‡⚔♞♜♚"]
  ]],
  ["Symbols", [
    ["Celestial", " ·✧✦★☾☽☀"],
    ["Alchemy", " ·☿♀♁♂♃♄♅♆♇"],
    ["Crosses and Daggers", " ·†‡✚✛✜✠♱♰"],
    ["Stars", " ·✩✪✫✬✭✮✯★"],
    ["Sigils", " ·♡♥♦♣♠⚜✠"]
  ]],
  ["Numbers", [
    ["Numerals", " .1234567890"],
    ["Roman Numerals", " .IVXLCDM"],
    ["Binary Code", " .01"],
    ["Hex Code", " .0123456789ABCDEF"]
  ]],
  ["Cards and Suits", [
    ["Suits", " ·♢♡♧♤♦♥♣♠"],
    ["Court Cards", " ·JQKA♞♛♚"],
    ["Card Ranks", " .23456789TJQKA"],
    ["Dice Pips", " ⚀⚁⚂⚃⚄⚅"]
  ]],
  ["Geometric", [
    ["Circles", " ·∘○◔◑◕●"],
    ["Triangles", " ·▽△▿▵▲"],
    ["Diamonds", " ·◇◈◆"],
    ["Squares", " ·▫▪◻◼■"],
    ["Angles", " ·╱╲╳╬█"]
  ]],
  ["Arrows", [
    ["Cardinal Arrows", " ·←↑→↓↔↕"],
    ["Diagonal Arrows", " ·↖↗↘↙⤢⤡"],
    ["Chevrons", " ·‹›«»⟨⟩"]
  ]],
  ["Languages", [
    ["Greek Letters", " ·αβγδεζηθικλμνξοπρστυφχψω"],
    ["Cyrillic Letters", " ·абвгдежзийклмнопрстуфхцчшщэюя"],
    ["Hebrew Letters", " ·אבגדהוזחטיכלמנסעפצקרשת"],
    ["Japanese Kana", " ·あいうえおかきくけこさしすせそたちつてと"],
    ["Chinese Strokes", " ·一丨丶丿乙亅二亠人儿入八冂冖冫几"]
  ]],
  ["Unicode", [
    ["Moon Phases", " ○◐◑●☾☽"],
    ["Zodiac", " ·♈♉♊♋♌♍♎♏♐♑♒♓"],
    ["Occult Seals", " ·☽☾✶✷✸✹✺"]
  ]]
];
var SETS = [];
CATEGORIES.forEach(function(c){
  c[1].forEach(function(s){ SETS.push({ category:c[0], name:s[0], chars:s[1] }); });
});

/* ---------------- palettes ---------------- */
var PALETTES = [
  { name:"Purple Relic", stops:["#160b2e","#4c1d95","#7c3aed","#b794ff","#f3eaff"] },
  { name:"Bone and Ash", stops:["#14100c","#4a3f30","#8a7a5f","#cbba96","#f5eedd"] },
  { name:"Gilded Manuscript", stops:["#1a1206","#6b4e12","#b8860b","#e8c766","#fff3c4"] },
  { name:"Blood Oath", stops:["#170607","#5c1216","#a63a3f","#e0685f","#ffd9c9"] },
  { name:"Verdigris", stops:["#04140f","#0f4d3a","#1f8a70","#5fd3ae","#e2fff2"] },
  { name:"Frost Rune", stops:["#050d1a","#123a6b","#2f7fd0","#8fd0ff","#ffffff"] },
  { name:"Ember Forge", stops:["#160a04","#6b2408","#c75109","#f59e0b","#fff0c2"] },
  { name:"Sepia Relic", stops:["#17100a","#54402a","#96754a","#d3b083","#f7ead2"] },
  { name:"Toxic Alchemy", stops:["#0a1403","#2c5c0e","#5da81f","#a8e063","#f4ffd6"] },
  { name:"Mono White", stops:["#0a0a0a","#3d3d3d","#7a7a7a","#c4c4c4","#ffffff"] }
];
function hexRgb(hex){
  var n = parseInt(hex.slice(1), 16);
  return [(n>>16)&255, (n>>8)&255, n&255];
}
function paletteColor(pal, t){
  var stops = pal.stops, x = clamp(t,0,1) * (stops.length-1);
  var i = Math.min(stops.length-2, Math.floor(x)), f = x - i;
  var a = hexRgb(stops[i]), b = hexRgb(stops[i+1]);
  return "rgb(" + Math.round(lerp(a[0],b[0],f)) + "," + Math.round(lerp(a[1],b[1],f)) + "," + Math.round(lerp(a[2],b[2],f)) + ")";
}

/* ---------------- effects ---------------- */
var EFFECT_DEFS = [
  { id:"glow", name:"Relic Glow", hint:"Soft halo around glyphs", on:true, intensity:55 },
  { id:"chromatic", name:"Chromatic Split", hint:"Red and cyan fringing", on:false, intensity:40 },
  { id:"glitch", name:"Glitch Slices", hint:"Torn horizontal bands", on:false, intensity:45 },
  { id:"grain", name:"Film Grain", hint:"Noise texture", on:false, intensity:35 },
  { id:"scanlines", name:"Scanlines", hint:"CRT rows", on:false, intensity:40 },
  { id:"vignette", name:"Vignette", hint:"Darkened corners", on:true, intensity:45 },
  { id:"blur", name:"Soft Blur", hint:"Dream haze", on:false, intensity:30 },
  { id:"sharpen", name:"Sharpen", hint:"Carved edges", on:false, intensity:50 }
];

/* ---------------- presets ---------------- */
var BUILTIN_PRESETS = [
  { name:"Purple Relic", desc:"Runes, purple glow", set:"Elder Runes",
    patch:{ colorMode:"palette", paletteIndex:0, depth:16, cell:11, offset:0, bgMode:"custom", bgColor:"#070505",
      effects:{ glow:[true,65], vignette:[true,50], chromatic:[false,40], glitch:[false,45], grain:[false,35], scanlines:[false,40], blur:[false,30], sharpen:[false,50] } } },
  { name:"Bone White", desc:"Classic ramp, bone white", set:"Standard Ramp",
    patch:{ colorMode:"single", singleColor:"#f4f1e8", depth:12, cell:10, offset:0, bgMode:"custom", bgColor:"#050505",
      effects:{ glow:[true,30], vignette:[true,55], grain:[true,22] } } },
  { name:"Braille Relic", desc:"Braille dots, gilded", set:"Braille Dense",
    patch:{ colorMode:"palette", paletteIndex:2, depth:10, cell:12, offset:0, bgMode:"custom", bgColor:"#0a0805",
      effects:{ glow:[true,45], vignette:[true,45] } } },
  { name:"Blood Oath", desc:"Heraldry, blood oath", set:"Heraldry",
    patch:{ colorMode:"palette", paletteIndex:3, depth:12, cell:12, offset:0, bgMode:"custom", bgColor:"#0a0405",
      effects:{ glow:[true,55], vignette:[true,50], grain:[true,25] } } },
  { name:"Verdigris Blocks", desc:"Blocks, verdigris", set:"Shade Steps",
    patch:{ colorMode:"palette", paletteIndex:4, depth:6, cell:13, offset:0, bgMode:"custom", bgColor:"#03100c",
      effects:{ glow:[true,40], scanlines:[true,30], vignette:[true,40] } } }
];
