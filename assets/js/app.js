"use strict";

/* ---------------- wiring ---------------- */
function bindRange(id, outId, apply, format){
  $(id).addEventListener("input", function(){
    var v = Number($(id).value);
    apply(v);
    if (outId) $(outId).textContent = format ? format(v) : v;
    updatePreview();
    markDirty();
  });
}
bindRange("depth","depthOut",function(v){ state.depth=v; });
bindRange("cell","cellOut",function(v){ state.cell=v; },function(v){ return v+" px"; });
bindRange("offset","offsetOut",function(v){ state.offset=v; });
bindRange("brightness","brightOut",function(v){ state.brightness=v; });
bindRange("contrast","contrastOut",function(v){ state.contrast=v; });

$("invertBtn").addEventListener("click", function(){
  state.invert = !state.invert;
  $("invertBtn").setAttribute("aria-pressed", state.invert ? "true" : "false");
  markDirty();
});
$("resetToneBtn").addEventListener("click", function(){
  state.brightness = 0; state.contrast = 8; state.invert = false; state.offset = 0;
  syncAllControls(); markDirty();
});
document.querySelectorAll("[data-colormode]").forEach(function(b){
  b.addEventListener("click", function(){ setColorMode(b.dataset.colormode); markDirty(); });
});
document.querySelectorAll("[data-bgmode]").forEach(function(b){
  b.addEventListener("click", function(){
    setBgMode(b.dataset.bgmode); markDirty();
    setStatus(b.dataset.bgmode === "transparent"
      ? "Transparent background. PNG export keeps the alpha channel."
      : "Custom background colour.");
  });
});
$("setList").addEventListener("keydown", function(e){
  if (["ArrowDown","ArrowUp","Home","End"].indexOf(e.key) === -1) return;
  var btns = Array.prototype.slice.call($("setList").querySelectorAll(".set-btn"));
  var i = btns.indexOf(document.activeElement);
  if (i === -1) return;
  e.preventDefault();
  var next = e.key === "Home" ? 0 : e.key === "End" ? btns.length-1
    : clamp(i + (e.key === "ArrowDown" ? 1 : -1), 0, btns.length-1);
  btns[next].focus();
});
$("categorySelect").addEventListener("change", function(){
  state.category = $("categorySelect").value;
  buildSetList();
});
$("setSearch").addEventListener("input", buildSetList);
$("customChars").addEventListener("input", function(){
  var chars = glyphsOf($("customChars").value).slice(0,10);
  state.custom = chars.join("");
  if ($("customChars").value !== state.custom) $("customChars").value = state.custom;
  $("customCount").textContent = chars.length + " / 10";
  $("clearCustom").disabled = !chars.length;
  updatePreview(); markDirty();
});
$("customMode").addEventListener("change", function(){
  state.customMode = $("customMode").value;
  updatePreview(); markDirty();
});
$("clearCustom").addEventListener("click", function(){
  state.custom = ""; $("customChars").value = "";
  $("customCount").textContent = "0 / 10";
  $("clearCustom").disabled = true;
  updatePreview(); markDirty();
});
$("uploadBtn").addEventListener("click", function(){ $("fileInput").click(); });
$("emptyOpenBtn").addEventListener("click", function(){ $("fileInput").click(); });
$("fileInput").addEventListener("change", function(){
  loadFile($("fileInput").files[0]);
  $("fileInput").value = "";
});
function toggleVideo(){
  if (source.kind !== "video") return;
  if (videoEl.paused){
    videoEl.play().then(function(){ $("videoPlayBtn").textContent = "❚❚ Pause"; }).catch(function(){});
  } else {
    videoEl.pause(); $("videoPlayBtn").textContent = "▶ Play"; markDirty();
  }
}
$("videoPlayBtn").addEventListener("click", toggleVideo);
$("videoSeek").addEventListener("input", function(){
  if (isFinite(videoEl.duration) && videoEl.duration > 0){
    videoEl.currentTime = Number($("videoSeek").value)/1000 * videoEl.duration;
    markDirty();
  }
});
$("videoLoopBtn").addEventListener("click", function(){
  videoEl.loop = !videoEl.loop;
  $("videoLoopBtn").setAttribute("aria-pressed", videoEl.loop ? "true" : "false");
});
$("zoomBtn").addEventListener("click", function(){
  var actual = stage.classList.toggle("actual");
  $("zoomBtn").setAttribute("aria-pressed", actual ? "true" : "false");
  $("zoomBtn").textContent = actual ? "Fit" : "100%";
  $("zoomBtn").title = actual ? "Fit canvas to view" : "Show canvas at actual size";
});
$("fullBtn").addEventListener("click", function(){
  var vp = $("viewport");
  if (document.fullscreenElement) document.exitFullscreen().catch(function(){});
  else if (vp.requestFullscreen) vp.requestFullscreen().catch(function(){
    setStatus("Fullscreen is not available inside this view.");
  });
});
document.addEventListener("fullscreenchange", function(){
  $("fullBtn").textContent = document.fullscreenElement ? "Exit fullscreen" : "Fullscreen";
  markDirty();
});
$("exportPng").addEventListener("click", exportPNG);
$("exportTxt").addEventListener("click", exportTXT);
$("copyTxt").addEventListener("click", copyTXT);
$("exportWebm").addEventListener("click", exportWebM);
if (!stage.captureStream || typeof MediaRecorder === "undefined"){
  $("webmNote").textContent = "WebM recording is not supported in this browser. PNG and TXT export still work.";
}

try {
  var savedPresets = JSON.parse(localStorage.getItem("asciium-presets") || "[]");
  if (Array.isArray(savedPresets)) userPresets = savedPresets.filter(function(p){
    return p && typeof p.name === "string" && p.name.trim() &&
      p.settings && typeof p.settings === "object" && !Array.isArray(p.settings);
  }).slice(0,200).map(function(p){ return { name:p.name.slice(0,32), settings:p.settings }; });
} catch(e) {}
function persistPresets(){
  try { localStorage.setItem("asciium-presets", JSON.stringify(userPresets)); return true; }
  catch(e){ return false; }
}
/* presets wiring */
$("savePreset").addEventListener("click", function(){
  var name = ($("presetName").value || "").trim() || ("Preset " + (userPresets.length+1));
  var existing = userPresets.findIndex(function(p){ return p.name.toLowerCase() === name.toLowerCase(); });
  if (existing >= 0) userPresets[existing] = { name:name, settings:snapshotSettings() };
  else userPresets.push({ name:name, settings:snapshotSettings() });
  var persisted = persistPresets();
  $("presetName").value = "";
  buildUserPresets();
  setStatus(!persisted
    ? "Preset kept for this session only: browser storage is full or blocked. Save it as a file to keep it."
    : existing >= 0
      ? "Preset updated: <b>" + escapeHtml(name) + "</b>."
      : "Preset saved: <b>" + escapeHtml(name) + "</b>. It will stay in this browser, or save it as a file.");
});
$("exportPresets").addEventListener("click", function(){
  var payload = { app:"asciium", version:1,
    presets: userPresets.length ? userPresets : [{ name:"Current look", settings:snapshotSettings() }] };
  downloadBlob(new Blob([JSON.stringify(payload,null,2)], { type:"application/json" }), "asciium-presets.json");
  setStatus(userPresets.length
    ? "Presets file saved with <b>" + userPresets.length + " preset(s)</b>. Import it any time to restore these looks."
    : "Presets file saved with your <b>current look</b>. Import it any time to restore it.");
});
$("importPresetsBtn").addEventListener("click", function(){ $("presetFileInput").click(); });
$("presetFileInput").addEventListener("change", function(){
  var file = $("presetFileInput").files[0];
  $("presetFileInput").value = "";
  if (!file) return;
  if (file.size > 2*1024*1024){ setStatus("That presets file is too large to import."); return; }
  file.text().then(function(text){
    var data = JSON.parse(text);
    var list = Array.isArray(data) ? data : data.presets;
    if (!Array.isArray(list) || !list.length) throw new Error("empty");
    var imported = 0;
    list.slice(0,200).forEach(function(p){
      if (!p || !p.settings || typeof p.settings !== "object" || Array.isArray(p.settings)) return;
      var name = (String(p.name || "").trim() || "Imported preset").slice(0,32);
      var existing = userPresets.findIndex(function(x){ return x.name.toLowerCase() === name.toLowerCase(); });
      if (existing >= 0) userPresets[existing] = { name:name, settings:p.settings };
      else userPresets.push({ name:name, settings:p.settings });
      imported++;
    });
    if (!imported) throw new Error("empty");
    persistPresets(); buildUserPresets();
    setStatus("Imported <b>" + imported + " preset(s)</b>. Tap one to apply it.");
  }).catch(function(){
    setStatus("That presets file could not be read.");
  });
});

["input","click"].forEach(function(ev){
  document.querySelector(".layout").addEventListener(ev, function(e){
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest(".preset-grid") || t.closest("#userPresets")) return;
    if (["setSearch","categorySelect","presetName"].indexOf(t.id) !== -1) return;
    clearPresetMark();
  });
});

/* drag, drop, paste, keys */
var viewport = $("viewport");
["dragenter","dragover"].forEach(function(ev){
  document.addEventListener(ev, function(e){ e.preventDefault(); document.body.classList.add("dragging"); });
});
document.addEventListener("dragleave", function(e){
  if (!e.relatedTarget) document.body.classList.remove("dragging");
});
document.addEventListener("drop", function(e){
  e.preventDefault(); document.body.classList.remove("dragging");
  var files = e.dataTransfer && e.dataTransfer.files;
  if (files && files[0]){
    loadFile(files[0]);
    if (files.length > 1) setStatus("Only the first file was opened: <b>" + escapeHtml(files[0].name) + "</b>.");
  }
});
document.addEventListener("paste", function(e){
  var tag = (e.target && e.target.tagName) || "";
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  var items = e.clipboardData && e.clipboardData.items;
  if (!items) return;
  for (var i=0;i<items.length;i++){
    if (items[i].type.indexOf("image/") === 0){
      var pasted = items[i].getAsFile();
      if (pasted) loadFile(pasted);
      break;
    }
  }
});
document.addEventListener("keydown", function(e){
  var tag = (e.target && e.target.tagName) || "";
  var typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "o"){
    e.preventDefault(); $("fileInput").click();
  } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "e"){
    e.preventDefault(); exportPNG();
  } else if (e.code === "Space" && !typing && tag !== "BUTTON" && tag !== "A" &&
      !(e.target && e.target.closest && e.target.closest("[tabindex],dialog")) && source.kind === "video"){
    e.preventDefault(); toggleVideo();
  }
});


/* ---------------- colour picker ---------------- */
function rgbToHex(r,g,b){
  return "#" + [r,g,b].map(function(v){ return clamp(Math.round(v),0,255).toString(16).padStart(2,"0"); }).join("");
}
function rgbToHsv(r,g,b){
  r/=255; g/=255; b/=255;
  var mx=Math.max(r,g,b), mn=Math.min(r,g,b), d=mx-mn, h=0;
  if (d){ if (mx===r) h=((g-b)/d)%6; else if (mx===g) h=(b-r)/d+2; else h=(r-g)/d+4; h*=60; if (h<0) h+=360; }
  return { h:h, s:mx?d/mx:0, v:mx };
}
function hsvToRgb(h,s,v){
  var c=v*s, x=c*(1-Math.abs((h/60)%2-1)), m=v-c, r=0,g=0,b=0;
  if (h<60){r=c;g=x;} else if (h<120){r=x;g=c;} else if (h<180){g=c;b=x;}
  else if (h<240){g=x;b=c;} else if (h<300){r=x;b=c;} else {r=c;b=x;}
  return [Math.round((r+m)*255),Math.round((g+m)*255),Math.round((b+m)*255)];
}
function rgbToHsl(r,g,b){
  r/=255; g/=255; b/=255;
  var mx=Math.max(r,g,b), mn=Math.min(r,g,b), d=mx-mn, h=0, l=(mx+mn)/2;
  if (d){ if (mx===r) h=((g-b)/d)%6; else if (mx===g) h=(b-r)/d+2; else h=(r-g)/d+4; h*=60; if (h<0) h+=360; }
  return { h:h, s:d?d/(1-Math.abs(2*l-1)):0, l:l };
}
function hslToRgb(h,s,l){
  var c=(1-Math.abs(2*l-1))*s, x=c*(1-Math.abs((h/60)%2-1)), m=l-c/2, r=0,g=0,b=0;
  if (h<60){r=c;g=x;} else if (h<120){r=x;g=c;} else if (h<180){g=c;b=x;}
  else if (h<240){g=x;b=c;} else if (h<300){r=x;b=c;} else {r=c;b=x;}
  return [Math.round((r+m)*255),Math.round((g+m)*255),Math.round((b+m)*255)];
}
var CP_SWATCHES = ["#000000","#1a1a1a","#3d3d3d","#7a7a7a","#c4c4c4","#ffffff",
  "#f2ead8","#f0b84b","#b8860b","#6b4e12","#a63a3f","#e0685f","#5c1216","#170607",
  "#1f8a70","#5fd3ae","#0f4d3a","#2f7fd0","#8fd0ff","#123a6b","#7c3aed","#b794ff",
  "#4c1d95","#160b2e","#f59e0b","#c75109","#a8e063","#5da81f","#ff2a7a","#22d3ee","#e8c766","#8a7a5f"];
var cpTarget = null, cpOriginal = "#000000", cpCurrent = "#000000", cpHsv = {h:0,s:0,v:0};
function cpRecentColors(){
  try { var v = JSON.parse(localStorage.getItem("asciium-recent-colors") || "[]");
    return Array.isArray(v) ? v.filter(function(c){ return /^#[0-9a-f]{6}$/i.test(c); }) : [];
  } catch(e){ return []; }
}
function cpApplyToState(hex){
  if (cpTarget === "single"){ state.singleColor = hex; rebuildColorCaches(); }
  else { state.bgColor = hex; if (state.bgMode !== "custom") setBgMode("custom"); }
  syncColorButtons(); markDirty();
}
function cpRender(){
  var rgb = hexRgb(cpCurrent), hsv = cpHsv, hsl = rgbToHsl(rgb[0],rgb[1],rgb[2]);
  $("cpPreview").style.background = cpCurrent;
  $("cpPreviewHex").textContent = cpCurrent;
  $("cpSV").style.background = "linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,transparent),hsl(" + hsv.h + ",100%,50%)";
  $("cpSVThumb").style.left = (hsv.s*100) + "%";
  $("cpSVThumb").style.top = ((1-hsv.v)*100) + "%";
  $("cpSV").setAttribute("aria-valuetext", cpCurrent);
  $("cpSV").setAttribute("aria-valuenow", Math.round(hsv.s*100));
  if (document.activeElement !== $("cpHex")) $("cpHex").value = cpCurrent;
  $("cpHue").value = Math.round(hsv.h); $("cpHueOut").textContent = Math.round(hsv.h) + "°";
  [["cpR",rgb[0]],["cpG",rgb[1]],["cpB",rgb[2]],
   ["cpH",Math.round(hsl.h)],["cpS",Math.round(hsl.s*100)],["cpL",Math.round(hsl.l*100)]].forEach(function(pair){
    if (document.activeElement !== $(pair[0])) $(pair[0]).value = pair[1];
  });
}
function cpSet(hex, keepHue){
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return;
  cpCurrent = hex.toLowerCase();
  var rgb = hexRgb(cpCurrent), hsv = rgbToHsv(rgb[0],rgb[1],rgb[2]);
  if (keepHue && hsv.s === 0) hsv.h = cpHsv.h;
  cpHsv = hsv;
  cpRender(); cpApplyToState(cpCurrent);
}
function cpBuildSwatches(el, colors, emptyText){
  el.innerHTML = "";
  if (!colors.length){
    var d = document.createElement("span"); d.className = "cp-empty"; d.textContent = emptyText;
    el.appendChild(d); return;
  }
  colors.forEach(function(c){
    var b = document.createElement("button");
    b.type = "button"; b.style.background = c; b.title = c;
    b.setAttribute("aria-label", "Use colour " + c);
    b.addEventListener("click", function(){ cpSet(c); });
    el.appendChild(b);
  });
}
function openColorPicker(target){
  cpTarget = target;
  cpOriginal = target === "single" ? state.singleColor : state.bgColor;
  $("colorDialogTitle").textContent = target === "single" ? "Single ink colour" : "Background colour";
  cpBuildSwatches($("cpSwatches"), CP_SWATCHES, "");
  cpBuildSwatches($("cpRecent"), cpRecentColors(), "No recent colours yet.");
  cpSet(cpOriginal);
  var dlg = $("colorDialog");
  if (typeof dlg.showModal === "function") dlg.showModal();
  else dlg.setAttribute("open","");
}
function closeColorPicker(apply){
  var dlg = $("colorDialog");
  if (apply){
    var recent = [cpCurrent].concat(cpRecentColors().filter(function(c){ return c !== cpCurrent; })).slice(0,10);
    try { localStorage.setItem("asciium-recent-colors", JSON.stringify(recent)); } catch(e){}
    setStatus("Colour applied: <b>" + cpCurrent + "</b>.");
  } else {
    cpApplyToState(cpOriginal);
  }
  if (dlg.open) dlg.close(); else dlg.removeAttribute("open");
}
$("singleColorBtn").addEventListener("click", function(){ openColorPicker("single"); });
$("bgColorBtn").addEventListener("click", function(){ openColorPicker("bg"); });
$("cpApply").addEventListener("click", function(){ closeColorPicker(true); });
$("cpCancel").addEventListener("click", function(){ closeColorPicker(false); });
$("colorDialog").addEventListener("cancel", function(){ cpApplyToState(cpOriginal); });
$("colorDialog").addEventListener("click", function(e){
  if (e.target !== $("colorDialog")) return;
  var r = $("colorDialog").getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom){
    closeColorPicker(false);
  }
});
function cpHexValue(){
  var v = $("cpHex").value.trim();
  if (v && v[0] !== "#") v = "#" + v;
  if (/^#[0-9a-f]{3}$/i.test(v)) v = "#" + v[1]+v[1]+v[2]+v[2]+v[3]+v[3];
  return /^#[0-9a-f]{6}$/i.test(v) ? v : null;
}
$("cpHex").addEventListener("input", function(){
  var v = cpHexValue();
  $("cpHex").setAttribute("aria-invalid", v ? "false" : "true");
  if (v) cpSet(v);
});
$("cpHex").addEventListener("change", function(){
  if (!cpHexValue()){ $("cpHex").removeAttribute("aria-invalid"); cpRender(); }
});
$("cpHue").addEventListener("input", function(){
  cpHsv.h = Number($("cpHue").value);
  var rgb = hsvToRgb(cpHsv.h, cpHsv.s, cpHsv.v);
  cpCurrent = rgbToHex(rgb[0],rgb[1],rgb[2]);
  cpRender(); cpApplyToState(cpCurrent);
});
[["cpR",0],["cpG",1],["cpB",2]].forEach(function(pair){
  $(pair[0]).addEventListener("input", function(){
    if ($(pair[0]).value === "") return;
    var v = Number($(pair[0]).value);
    if (!isFinite(v)) return;
    var rgb = hexRgb(cpCurrent); rgb[pair[1]] = clamp(Math.round(v),0,255);
    cpSet(rgbToHex(rgb[0],rgb[1],rgb[2]), true);
  });
  $(pair[0]).addEventListener("change", cpRender);
});
function cpFromHsl(){
  var rgb = hslToRgb(clamp(Number($("cpH").value)||0,0,360),
    clamp(Number($("cpS").value)||0,0,100)/100, clamp(Number($("cpL").value)||0,0,100)/100);
  cpSet(rgbToHex(rgb[0],rgb[1],rgb[2]), true);
}
["cpH","cpS","cpL"].forEach(function(id){
  $(id).addEventListener("input", function(){
    if (isFinite(Number($(id).value)) && $(id).value !== "") cpFromHsl();
  });
  $(id).addEventListener("change", cpRender);
});
(function(){
  var sv = $("cpSV"), dragging = false;
  function pick(e){
    var r = sv.getBoundingClientRect();
    cpHsv.s = clamp((e.clientX - r.left) / r.width, 0, 1);
    cpHsv.v = clamp(1 - (e.clientY - r.top) / r.height, 0, 1);
    var rgb = hsvToRgb(cpHsv.h, cpHsv.s, cpHsv.v);
    cpCurrent = rgbToHex(rgb[0],rgb[1],rgb[2]);
    cpRender(); cpApplyToState(cpCurrent);
  }
  sv.addEventListener("pointerdown", function(e){ dragging = true; sv.setPointerCapture(e.pointerId); pick(e); });
  sv.addEventListener("pointermove", function(e){ if (dragging) pick(e); });
  sv.addEventListener("pointerup", function(){ dragging = false; });
  sv.addEventListener("pointercancel", function(){ dragging = false; });
  sv.addEventListener("keydown", function(e){
    var step = e.shiftKey ? 0.1 : 0.02, used = true;
    if (e.key === "ArrowLeft") cpHsv.s = clamp(cpHsv.s - step, 0, 1);
    else if (e.key === "ArrowRight") cpHsv.s = clamp(cpHsv.s + step, 0, 1);
    else if (e.key === "ArrowUp") cpHsv.v = clamp(cpHsv.v + step, 0, 1);
    else if (e.key === "ArrowDown") cpHsv.v = clamp(cpHsv.v - step, 0, 1);
    else used = false;
    if (used){
      e.preventDefault();
      var rgb = hsvToRgb(cpHsv.h, cpHsv.s, cpHsv.v);
      cpCurrent = rgbToHex(rgb[0],rgb[1],rgb[2]);
      cpRender(); cpApplyToState(cpCurrent);
    }
  });
})();

/* ---------------- init ---------------- */
buildCategorySelect();
buildBuiltinPresets();
buildUserPresets();
syncAllControls();
syncSourceState();
render(performance.now());
requestAnimationFrame(loop);

/* ---------------- no-zoom guard ---------------- */
(function(){
  ["gesturestart","gesturechange","gestureend"].forEach(function(ev){
    document.addEventListener(ev, function(e){ e.preventDefault(); }, {passive:false});
  });
  document.addEventListener("touchmove", function(e){
    if (e.touches && e.touches.length > 1) e.preventDefault();
  }, {passive:false});
  document.addEventListener("wheel", function(e){
    if (e.ctrlKey || e.metaKey) e.preventDefault();
  }, {passive:false});
  document.addEventListener("dblclick", function(e){ e.preventDefault(); }, {passive:false});
})();
