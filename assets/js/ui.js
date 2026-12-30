"use strict";

/* ---------------- UI builders ---------------- */
function buildCategorySelect(){
  var sel = $("categorySelect");
  sel.innerHTML = "";
  var all = document.createElement("option");
  all.value = "All"; all.textContent = "All categories (" + SETS.length + " sets)";
  sel.appendChild(all);
  CATEGORIES.forEach(function(c){
    var o = document.createElement("option");
    o.value = c[0]; o.textContent = c[0] + " (" + c[1].length + ")";
    sel.appendChild(o);
  });
  sel.value = state.category;
  $("setCount").textContent = SETS.length + " character sets across " + CATEGORIES.length + " categories. Glyph previews are live.";
}
var setListScrolled = false;
function buildSetList(){
  var list = $("setList");
  list.innerHTML = "";
  var q = ($("setSearch").value || "").trim().toLowerCase();
  var shown = 0, lastCategory = "";
  SETS.forEach(function(s, i){
    if (state.category !== "All" && s.category !== state.category) return;
    if (q && (s.name + " " + s.category + " " + s.chars).toLowerCase().indexOf(q) === -1) return;
    shown++;
    if (s.category !== lastCategory){
      lastCategory = s.category;
      var group = document.createElement("div");
      group.className = "set-group"; group.textContent = s.category;
      list.appendChild(group);
    }
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "set-btn"; btn.dataset.index = i;
    btn.setAttribute("aria-pressed", i === state.setIndex ? "true" : "false");
    var name = document.createElement("span"); name.className = "name";
    var n1 = document.createElement("span"); n1.textContent = s.name;
    name.appendChild(n1);
    var glyphs = document.createElement("span"); glyphs.className = "glyphs";
    glyphs.textContent = s.chars.trim() || s.chars;
    btn.appendChild(name); btn.appendChild(glyphs);
    btn.addEventListener("click", function(){
      state.setIndex = i;
      var scroll = list.scrollTop;
      buildSetList(); list.scrollTop = scroll;
      var again = list.querySelector('[data-index="' + i + '"]');
      if (again) again.focus({ preventScroll:true });
      updatePreview(); markDirty();
      setStatus("Glyph set: <b>" + s.name + "</b> (" + s.category + ").");
    });
    list.appendChild(btn);
  });
  if (!setListScrolled){
    setListScrolled = true;
    requestAnimationFrame(function(){
      var active = list.querySelector('[aria-pressed="true"]');
      if (!active) return;
      var group = active.previousElementSibling;
      while (group && !group.classList.contains("set-group")) group = group.previousElementSibling;
      list.scrollTop = Math.max(0, (group ? group.offsetTop : active.offsetTop) - 4);
    });
  }
  if (!shown){
    var empty = document.createElement("div");
    empty.className = "empty"; empty.textContent = "No sets match that search.";
    list.appendChild(empty);
  }
}
function buildPalettes(){
  var grid = $("paletteGrid");
  grid.innerHTML = "";
  PALETTES.forEach(function(p, i){
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "pal-btn";
    btn.setAttribute("aria-pressed", i === state.paletteIndex ? "true" : "false");
    var sw = document.createElement("span"); sw.className = "sw";
    sw.style.background = "linear-gradient(90deg," + p.stops.join(",") + ")";
    var pn = document.createElement("span"); pn.className = "pn"; pn.textContent = p.name;
    btn.appendChild(sw); btn.appendChild(pn);
    btn.addEventListener("click", function(){
      state.paletteIndex = i;
      if (state.colorMode !== "palette") setColorMode("palette");
      rebuildColorCaches(); buildPalettes(); markDirty();
      var again = $("paletteGrid").children[i];
      if (again) again.focus();
      setStatus("Palette: <b>" + p.name + "</b>.");
    });
    grid.appendChild(btn);
  });
}
function focusFxArrow(rowIndex, which){
  var row = $("fxList").children[rowIndex];
  if (!row) return;
  var arrows = row.querySelectorAll(".fx-move .icon-btn");
  var target = arrows[which] && !arrows[which].disabled ? arrows[which]
    : (arrows[1-which] && !arrows[1-which].disabled ? arrows[1-which] : row.querySelector(".fx-toggle"));
  if (target) target.focus();
}
function buildEffects(){
  var list = $("fxList");
  list.innerHTML = "";
  state.effects.forEach(function(fx, i){
    var row = document.createElement("div");
    row.className = "fx-row" + (fx.on ? "" : " off");
    var toggle = document.createElement("button");
    toggle.type = "button"; toggle.className = "fx-toggle";
    toggle.textContent = fx.on ? "ON" : "OFF";
    toggle.setAttribute("aria-pressed", fx.on ? "true" : "false");
    toggle.setAttribute("aria-label", "Toggle " + fx.name);
    toggle.addEventListener("click", function(){
      fx.on = !fx.on; buildEffects(); markDirty();
      var row2 = $("fxList").children[i];
      if (row2) row2.querySelector(".fx-toggle").focus();
    });
    var name = document.createElement("div"); name.className = "fx-name";
    name.textContent = fx.name;
    var hint = document.createElement("small"); hint.textContent = fx.hint;
    name.appendChild(hint);
    var move = document.createElement("div"); move.className = "fx-move";
    var up = document.createElement("button");
    up.type = "button"; up.className = "icon-btn"; up.textContent = "↑";
    up.disabled = i === 0; up.setAttribute("aria-label", "Move " + fx.name + " up");
    up.addEventListener("click", function(){
      state.effects.splice(i-1, 0, state.effects.splice(i,1)[0]);
      buildEffects(); markDirty();
      focusFxArrow(i-1, 0);
    });
    var down = document.createElement("button");
    down.type = "button"; down.className = "icon-btn"; down.textContent = "↓";
    down.disabled = i === state.effects.length-1;
    down.setAttribute("aria-label", "Move " + fx.name + " down");
    down.addEventListener("click", function(){
      state.effects.splice(i+1, 0, state.effects.splice(i,1)[0]);
      buildEffects(); markDirty();
      focusFxArrow(i+1, 1);
    });
    move.appendChild(up); move.appendChild(down);
    var sliderWrap = document.createElement("div"); sliderWrap.className = "fx-slider";
    var slider = document.createElement("input");
    slider.type = "range"; slider.min = 0; slider.max = 100; slider.step = 1; slider.value = fx.intensity;
    slider.setAttribute("aria-label", fx.name + " intensity");
    slider.disabled = !fx.on;
    var out = document.createElement("output"); out.textContent = fx.intensity;
    slider.addEventListener("input", function(){
      fx.intensity = Number(slider.value); out.textContent = slider.value; markDirty();
    });
    sliderWrap.appendChild(slider); sliderWrap.appendChild(out);
    row.appendChild(toggle); row.appendChild(name); row.appendChild(move); row.appendChild(sliderWrap);
    list.appendChild(row);
  });
}

function snapshotSettings(){
  return {
    setIndex: state.setIndex, custom: state.custom, customMode: state.customMode,
    depth: state.depth, cell: state.cell, offset: state.offset,
    brightness: state.brightness, contrast: state.contrast, invert: state.invert,
    colorMode: state.colorMode, paletteIndex: state.paletteIndex, singleColor: state.singleColor,
    bgMode: state.bgMode, bgColor: state.bgColor,
    effects: state.effects.map(function(f){ return { id:f.id, on:f.on, intensity:f.intensity }; })
  };
}
function applySettings(s){
  if (!s) return;
  if (s.resetFirst){
    state.custom=""; state.customMode="interleave"; state.brightness=0; state.contrast=8;
    state.invert=false;
    state.effects.forEach(function(fx){
      var def = EFFECT_DEFS.find(function(d){ return d.id===fx.id; });
      fx.on = def.on; fx.intensity = def.intensity;
    });
    state.effects.sort(function(a,b){
      return EFFECT_DEFS.findIndex(function(d){return d.id===a.id}) - EFFECT_DEFS.findIndex(function(d){return d.id===b.id});
    });
  }
  ["custom","customMode","depth","cell","offset","brightness","contrast","invert",
   "colorMode","paletteIndex","singleColor","bgMode","bgColor"].forEach(function(k){
    if (s[k] !== undefined) state[k] = s[k];
  });
  state.depth=clamp(Math.round(Number(state.depth)||16),2,28);
  state.cell=clamp(Math.round(Number(state.cell)||11),7,26);
  state.offset=clamp(Math.round(Number(state.offset)||0),-14,14);
  state.brightness=clamp(Number(state.brightness)||0,-60,60);
  state.contrast=clamp(Number(state.contrast)||0,-60,80);
  state.paletteIndex=clamp(Math.round(Number(state.paletteIndex)||0),0,PALETTES.length-1);
  if (["palette","single","original"].indexOf(state.colorMode)<0) state.colorMode="palette";
  if (["interleave","head","tail","replace"].indexOf(state.customMode)<0) state.customMode="interleave";
  state.invert = !!state.invert;
  if (["custom","transparent"].indexOf(state.bgMode)<0) state.bgMode="custom";
  if (!/^#[0-9a-f]{6}$/i.test(state.singleColor)) state.singleColor="#f2ead8";
  if (!/^#[0-9a-f]{6}$/i.test(state.bgColor)) state.bgColor="#070505";
  state.custom=glyphsOf(String(state.custom||"").replace(/[\u0000-\u001f\u007f]/g,"")).slice(0,10).join("");
  if (Number.isInteger(s.setIndex) && SETS[s.setIndex]) state.setIndex = s.setIndex;
  if (s.setName){
    var idx = SETS.findIndex(function(x){ return x.name === s.setName; });
    if (idx >= 0) state.setIndex = idx;
  }
  if (Array.isArray(s.effects)){
    s.effects.forEach(function(saved){
      if (!saved || typeof saved !== "object") return;
      var fx = state.effects.find(function(f){ return f.id === saved.id; });
      if (fx){ fx.on = !!saved.on; fx.intensity = clamp(Number(saved.intensity)||0, 0, 100); }
    });
    var order = s.effects.map(function(saved){ return saved && saved.id; });
    state.effects.sort(function(a,b){
      var ia = order.indexOf(a.id), ib = order.indexOf(b.id);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  }
  if (s.effects && !Array.isArray(s.effects)){
    Object.keys(s.effects).forEach(function(id){
      var fx = state.effects.find(function(f){ return f.id === id; });
      var pair = s.effects[id];
      if (fx && Array.isArray(pair)){ fx.on = !!pair[0]; fx.intensity = clamp(Number(pair[1])||0, 0, 100); }
    });
  }
  rebuildColorCaches();
  syncAllControls();
  markDirty();
}
function clearPresetMark(){
  $("builtinPresets").querySelectorAll(".preset-btn").forEach(function(b){
    b.setAttribute("aria-pressed","false");
  });
}
function buildBuiltinPresets(){
  var grid = $("builtinPresets");
  grid.innerHTML = "";
  BUILTIN_PRESETS.forEach(function(p){
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "preset-btn"; btn.setAttribute("aria-pressed","false");
    var t = document.createElement("span"); t.className = "pt"; t.textContent = p.name;
    var d = document.createElement("span"); d.className = "pd"; d.textContent = p.desc;
    btn.appendChild(t); btn.appendChild(d);
    btn.addEventListener("click", function(){
      var patch = JSON.parse(JSON.stringify(p.patch));
      patch.setName = p.set; patch.resetFirst = true;
      applySettings(patch);
      grid.querySelectorAll(".preset-btn").forEach(function(b){ b.setAttribute("aria-pressed","false"); });
      btn.setAttribute("aria-pressed","true");
      setStatus("Preset applied: <b>" + p.name + "</b>.");
    });
    grid.appendChild(btn);
  });
}
function buildUserPresets(){
  var wrap = $("userPresets");
  wrap.innerHTML = "";
  if (!userPresets.length){
    var empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "No saved presets yet. Shape a look, name it, press Save.";
    wrap.appendChild(empty);
    return;
  }
  userPresets.forEach(function(p, i){
    var row = document.createElement("div");
    row.className = "user-preset-row";
    var load = document.createElement("button");
    load.type = "button"; load.className = "btn small";
    load.textContent = p.name;
    load.addEventListener("click", function(){
      clearPresetMark();
      applySettings(JSON.parse(JSON.stringify(p.settings)));
      setStatus("Preset loaded: <b>" + escapeHtml(p.name) + "</b>.");
    });
    var del = document.createElement("button");
    del.type = "button"; del.className = "icon-btn"; del.textContent = "✕";
    del.setAttribute("aria-label", "Delete preset " + p.name);
    del.addEventListener("click", function(){
      userPresets.splice(i,1); persistPresets(); buildUserPresets();
      var rows = $("userPresets").querySelectorAll(".user-preset-row .btn");
      var next = rows[Math.min(i, rows.length-1)] || $("presetName");
      if (next) next.focus();
      setStatus("Preset deleted: <b>" + escapeHtml(p.name) + "</b>.");
    });
    row.appendChild(load); row.appendChild(del);
    wrap.appendChild(row);
  });
}

/* ---------------- sync controls ---------------- */
function setColorMode(mode){
  state.colorMode = mode;
  document.querySelectorAll("[data-colormode]").forEach(function(b){
    b.setAttribute("aria-pressed", b.dataset.colormode === mode ? "true" : "false");
  });
  $("paletteGrid").style.display = mode === "palette" ? "" : "none";
  $("singleRow").style.display = mode === "single" ? "" : "none";
}
function syncColorButtons(){
  $("singleSwatch").style.background = state.singleColor;
  $("singleHex").textContent = state.singleColor;
  $("bgSwatch").style.background = state.bgColor;
  $("bgHex").textContent = state.bgColor;
}
function setBgMode(mode){
  state.bgMode = mode;
  document.querySelectorAll("[data-bgmode]").forEach(function(b){
    b.setAttribute("aria-pressed", b.dataset.bgmode === mode ? "true" : "false");
  });
  $("canvasHolder").classList.toggle("checker", mode === "transparent");
  $("bgRow").style.display = mode === "custom" ? "" : "none";
}
function syncAllControls(){
  $("depth").value = state.depth; $("depthOut").textContent = state.depth;
  $("cell").value = state.cell; $("cellOut").textContent = state.cell + " px";
  $("offset").value = state.offset; $("offsetOut").textContent = state.offset;
  $("brightness").value = state.brightness; $("brightOut").textContent = state.brightness;
  $("contrast").value = state.contrast; $("contrastOut").textContent = state.contrast;
  $("invertBtn").setAttribute("aria-pressed", state.invert ? "true" : "false");
  $("customChars").value = state.custom;
  $("customCount").textContent = glyphsOf(state.custom).length + " / 10";
  $("clearCustom").disabled = !state.custom;
  $("customMode").value = state.customMode;
  syncColorButtons();
  setColorMode(state.colorMode);
  setBgMode(state.bgMode);
  buildSetList(); buildPalettes(); buildEffects();
  updatePreview();
}
