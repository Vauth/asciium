"use strict";

/* ---------------- state ---------------- */
var state = {
  setIndex: SETS.findIndex(function(s){ return s.name === "Elder Runes"; }),
  category: "All",
  custom: "", customMode: "interleave",
  depth: 16, cell: 11, offset: 0, brightness: 0, contrast: 8, invert: false,
  colorMode: "palette", paletteIndex: 2, singleColor: "#f2ead8",
  bgMode: "custom", bgColor: "#070505",
  effects: EFFECT_DEFS.map(function(e){ return { id:e.id, name:e.name, hint:e.hint, on:e.on, intensity:e.intensity }; })
};
var source = { kind:"empty", name:"No image", el:null, w:1000, h:750 };
var videoEl = document.createElement("video");
videoEl.muted = true; videoEl.loop = true; videoEl.playsInline = true;
var lastGrid = [];
var needsRender = true;
var userPresets = [];

/* ---------------- canvases ---------------- */
var stage = $("stage"), sctx = stage.getContext("2d");
var asciiCanvas = document.createElement("canvas"), actx = asciiCanvas.getContext("2d");
var sourceCanvas = document.createElement("canvas"), srcCtx = sourceCanvas.getContext("2d");
var tinyCanvas = document.createElement("canvas"), tctx = tinyCanvas.getContext("2d", { willReadFrequently:true });
var tmpCanvas = document.createElement("canvas"), tmpCtx = tmpCanvas.getContext("2d");
var noiseCanvas = document.createElement("canvas");
(function makeNoise(){
  noiseCanvas.width = 180; noiseCanvas.height = 180;
  var n = noiseCanvas.getContext("2d"), img = n.createImageData(180,180);
  for (var i=0;i<img.data.length;i+=4){
    var v = Math.floor(Math.random()*255);
    img.data[i]=v; img.data[i+1]=v; img.data[i+2]=v; img.data[i+3]=255;
  }
  n.putImageData(img,0,0);
})();

function setStatus(html){ $("status").innerHTML = html; }
function markDirty(){ needsRender = true; }

/* ---------------- ramp building ---------------- */
function glyphsOf(str){
  str = String(str || "");
  if (typeof Intl !== "undefined" && Intl.Segmenter){
    return Array.from(new Intl.Segmenter(undefined, { granularity:"grapheme" }).segment(str),
      function(seg){ return seg.segment; });
  }
  return Array.from(str);
}
function buildRamp(){
  var base = Array.from(SETS[state.setIndex].chars);
  var custom = glyphsOf(state.custom).slice(0,10);
  if (!custom.length) return base;
  if (state.customMode === "replace") return custom.length > 1 ? custom : [" "].concat(custom);
  if (state.customMode === "head") return custom.concat(base);
  if (state.customMode === "tail") return base.concat(custom);
  var out = base.slice();
  custom.forEach(function(ch,i){
    var pos = Math.round((i+1) * (out.length+1) / (custom.length+1));
    out.splice(clamp(pos,0,out.length), 0, ch);
  });
  return out;
}
function rampAtDepth(depth){
  var ramp = buildRamp();
  if (depth >= ramp.length) {
    var out = [];
    for (var i=0;i<depth;i++) out.push(ramp[Math.round(i*(ramp.length-1)/(depth-1))]);
    return out;
  }
  var res = [];
  for (var j=0;j<depth;j++) res.push(ramp[Math.round(j*(ramp.length-1)/(depth-1))]);
  return res;
}
function updatePreview(){
  var ramp = rampAtDepth(state.depth);
  var shifted = ramp.map(function(_,i){
    return ramp[((i + state.offset) % ramp.length + ramp.length) % ramp.length];
  });
  $("previewName").textContent = SETS[state.setIndex].name;
  $("previewMeta").textContent = "depth " + state.depth + " · offset " + state.offset;
  $("previewGlyphs").textContent = shifted.join("");
}

/* ---------------- source frame ---------------- */
function drawSource(){
  var maxDim = 900;
  var scale = Math.min(1, maxDim / Math.max(source.w, source.h));
  var w = Math.max(2, Math.round(source.w*scale)), h = Math.max(2, Math.round(source.h*scale));
  if (sourceCanvas.width !== w || sourceCanvas.height !== h){ sourceCanvas.width=w; sourceCanvas.height=h; }
  srcCtx.clearRect(0,0,w,h);
  if (source.el){ try { srcCtx.drawImage(source.el, 0, 0, w, h); } catch(e){} }
  return { w:w, h:h };
}

/* ---------------- effects ---------------- */
function tintedCopy(src, color){
  tmpCanvas.width = src.width; tmpCanvas.height = src.height;
  tmpCtx.globalCompositeOperation = "source-over";
  tmpCtx.clearRect(0,0,src.width,src.height);
  tmpCtx.drawImage(src,0,0);
  tmpCtx.globalCompositeOperation = "source-in";
  tmpCtx.fillStyle = color;
  tmpCtx.fillRect(0,0,src.width,src.height);
  tmpCtx.globalCompositeOperation = "source-over";
  return tmpCanvas;
}
var scratchCanvas = document.createElement("canvas");
var glowCanvas = document.createElement("canvas");
function snapshot(src){
  if (scratchCanvas.width !== src.width || scratchCanvas.height !== src.height){
    scratchCanvas.width = src.width; scratchCanvas.height = src.height;
  }
  var c = scratchCanvas.getContext("2d");
  c.clearRect(0,0,src.width,src.height);
  c.drawImage(src,0,0);
  return scratchCanvas;
}
function applyEffect(fx, now){
  var w = stage.width, h = stage.height, k = fx.intensity/100;
  if (k <= 0) return;
  if (fx.id === "glow"){
    var snap = snapshot(stage);
    var gw = Math.max(2, Math.round(w/4)), gh = Math.max(2, Math.round(h/4));
    if (glowCanvas.width !== gw || glowCanvas.height !== gh){ glowCanvas.width = gw; glowCanvas.height = gh; }
    var gctx = glowCanvas.getContext("2d");
    gctx.clearRect(0,0,gw,gh);
    gctx.drawImage(snap,0,0,gw,gh);
    sctx.save();
    sctx.globalCompositeOperation = "lighter";
    sctx.imageSmoothingEnabled = true;
    sctx.globalAlpha = 0.55*k;
    sctx.drawImage(glowCanvas,0,0,w,h);
    sctx.globalAlpha = 0.35*k;
    var spread = Math.round(18*k);
    sctx.drawImage(glowCanvas,-spread,-spread,w+spread*2,h+spread*2);
    sctx.restore();
  } else if (fx.id === "chromatic"){
    var base = snapshot(stage);
    var off = Math.max(1, Math.round(9*k));
    sctx.save();
    sctx.globalCompositeOperation = "lighter";
    sctx.globalAlpha = 0.75;
    sctx.drawImage(tintedCopy(base,"#ff2a3c"), -off, 0);
    sctx.drawImage(tintedCopy(base,"#22d3ee"), off, 0);
    sctx.restore();
  } else if (fx.id === "glitch"){
    var src = snapshot(stage);
    var bands = Math.round(4 + 14*k);
    var seed = 987654321;
    function rnd(){ seed = (seed*1103515245+12345)%2147483648; return seed/2147483648; }
    for (var i=0;i<bands;i++){
      var y = Math.floor(rnd()*h), bh = Math.max(2, Math.floor(rnd()*h*0.05));
      var dx = Math.round((rnd()-0.5) * 90 * k);
      sctx.drawImage(src, 0, y, w, bh, dx, y, w, bh);
    }
    if (k > 0.25){
      sctx.save(); sctx.globalAlpha = 0.18*k; sctx.fillStyle = "#7c3aed";
      sctx.fillRect(0, Math.floor(rnd()*h), w, Math.max(2, h*0.012));
      sctx.restore();
    }
  } else if (fx.id === "grain"){
    sctx.save();
    sctx.globalAlpha = 0.34*k;
    sctx.globalCompositeOperation = state.bgMode === "transparent" ? "source-atop" : "overlay";
    var ox = 0, oy = 0;
    for (var gx=-ox; gx<w; gx+=180)
      for (var gy=-oy; gy<h; gy+=180)
        sctx.drawImage(noiseCanvas, gx, gy);
    sctx.restore();
  } else if (fx.id === "scanlines"){
    sctx.save();
    if (state.bgMode === "transparent") sctx.globalCompositeOperation = "source-atop";
    sctx.fillStyle = "rgba(0,0,0," + (0.42*k) + ")";
    for (var sy=0; sy<h; sy+=4) sctx.fillRect(0, sy, w, 2);
    sctx.restore();
  } else if (fx.id === "vignette"){
    var g = sctx.createRadialGradient(w/2,h/2,Math.min(w,h)*0.32,w/2,h/2,Math.max(w,h)*0.72);
    g.addColorStop(0,"rgba(0,0,0,0)");
    g.addColorStop(1,"rgba(0,0,0," + (0.82*k) + ")");
    sctx.save();
    if (state.bgMode === "transparent") sctx.globalCompositeOperation = "source-atop";
    sctx.fillStyle = g; sctx.fillRect(0,0,w,h);
    sctx.restore();
  } else if (fx.id === "blur"){
    var snap2 = snapshot(stage);
    sctx.save();
    sctx.filter = "blur(" + (6*k) + "px)";
    sctx.clearRect(0,0,w,h);
    sctx.drawImage(snap2,0,0);
    sctx.restore();
  } else if (fx.id === "sharpen"){
    try {
      var img = sctx.getImageData(0,0,w,h), d = img.data;
      var copy = new Uint8ClampedArray(d);
      var amt = 1.6*k;
      for (var yy=1; yy<h-1; yy++){
        for (var xx=1; xx<w-1; xx++){
          var idx = (yy*w+xx)*4;
          if (copy[idx+3] === 0) continue;
          for (var ch=0; ch<3; ch++){
            var v = copy[idx+ch]*(1+4*amt)
              - amt*(copy[idx-4+ch] + copy[idx+4+ch] + copy[idx-w*4+ch] + copy[idx+w*4+ch]);
            d[idx+ch] = clamp(v,0,255);
          }
        }
      }
      sctx.putImageData(img,0,0);
    } catch(e){ /* tainted or oversized canvas: skip */ }
  }
}

/* ---------------- main render ---------------- */
var paletteCache = [], singleCache = [];
function rebuildColorCaches(){
  var pal = PALETTES[state.paletteIndex];
  paletteCache = []; singleCache = [];
  var sc = hexRgb(state.singleColor);
  for (var i=0;i<33;i++){
    var t = i/32;
    paletteCache.push(paletteColor(pal, t));
    var f = 0.18 + 0.82*t;
    singleCache.push("rgb(" + Math.round(sc[0]*f) + "," + Math.round(sc[1]*f) + "," + Math.round(sc[2]*f) + ")");
  }
}
rebuildColorCaches();

var lastGridInfo = "";
function render(now){
  now = now || performance.now();
  if (source.kind === "empty"){ lastGrid = []; return; }
  var comp = drawSource();
  var aspect = comp.h / comp.w;
  var cell = state.cell;
  var W = 980, H = Math.round(W * aspect);
  if (H > 1180){ H = 1180; W = Math.round(H / aspect); }
  W = Math.max(W, Math.ceil(cell * 0.62));
  H = Math.max(H, Math.ceil(cell * 1.04));
  if (stage.width !== W || stage.height !== H){
    stage.width = W; stage.height = H;
  }
  if (asciiCanvas.width !== W || asciiCanvas.height !== H){
    asciiCanvas.width = W; asciiCanvas.height = H;
  }
  var charW = cell * 0.62, charH = cell * 1.04;
  var cols = Math.max(1, Math.floor(W / charW));
  var rows = Math.max(1, Math.floor(H / charH));
  if (tinyCanvas.width !== cols || tinyCanvas.height !== rows){
    tinyCanvas.width = cols; tinyCanvas.height = rows;
  }
  tctx.clearRect(0,0,cols,rows);
  tctx.drawImage(sourceCanvas, 0, 0, cols, rows);
  var data;
  try { data = tctx.getImageData(0,0,cols,rows).data; }
  catch(e){ return; }

  var effDepth = state.depth, effOffset = state.offset;
  var ramp = rampAtDepth(effDepth);
  var depthN = ramp.length;

  actx.clearRect(0,0,W,H);
  if (state.bgMode === "custom"){
    actx.fillStyle = state.bgColor;
    actx.fillRect(0,0,W,H);
  }
  actx.font = "700 " + cell + "px ui-monospace, Menlo, Consolas, monospace";
  actx.textBaseline = "top";
  actx.textAlign = "center";
  var gridX = (W - cols*charW)/2, gridY = (H - rows*charH)/2;
  var bgRgb = hexRgb(state.bgColor);
  var bgLum = (0.2126*bgRgb[0] + 0.7152*bgRgb[1] + 0.0722*bgRgb[2]) / 255;
  var bright = state.brightness/100;
  var contrastF = (259*(state.contrast*2.55+255)) / (255*(259-state.contrast*2.55));
  var grid = new Array(rows);
  var prevStyle = "";
  for (var y=0; y<rows; y++){
    var line = "";
    for (var x=0; x<cols; x++){
      var i = (y*cols+x)*4;
      var r=data[i], g=data[i+1], b=data[i+2], alpha=data[i+3]/255;
      var lum = (0.2126*r + 0.7152*g + 0.0722*b) / 255;
      var glyphAlpha = 1;
      if (alpha < 1){
        if (state.bgMode === "transparent"){
          if (alpha < 0.04){ line += " "; continue; }
          glyphAlpha = alpha;
        } else {
          lum = lum*alpha + bgLum*(1-alpha);
          r = Math.round(r*alpha + bgRgb[0]*(1-alpha));
          g = Math.round(g*alpha + bgRgb[1]*(1-alpha));
          b = Math.round(b*alpha + bgRgb[2]*(1-alpha));
        }
      }
      lum = clamp((contrastF*(lum-0.5)+0.5) + bright, 0, 1);
      if (state.invert) lum = 1-lum;
      var level = Math.round(lum * (depthN-1));
      var idx = ((level + effOffset) % depthN + depthN) % depthN;
      var ch = ramp[idx];
      line += ch;
      if (ch === " ") continue;
      if (actx.globalAlpha !== glyphAlpha) actx.globalAlpha = glyphAlpha;
      var style;
      if (state.colorMode === "palette") style = paletteCache[Math.round(lum*32)];
      else if (state.colorMode === "single") style = singleCache[Math.round(lum*32)];
      else style = "rgb(" + r + "," + g + "," + b + ")";
      if (style !== prevStyle){ actx.fillStyle = style; prevStyle = style; }
      actx.fillText(ch, gridX + (x+0.5)*charW, gridY + y*charH, charW*1.3);
    }
    grid[y] = line;
  }
  actx.globalAlpha = 1;
  lastGrid = grid;

  sctx.clearRect(0,0,W,H);
  sctx.drawImage(asciiCanvas,0,0);
  state.effects.forEach(function(fx){ if (fx.on) applyEffect(fx, now); });

  var info = cols + " x " + rows + " glyphs · depth " + effDepth;
  if (info !== lastGridInfo){ lastGridInfo = info; $("gridInfo").textContent = info; }
}

function loop(ts){
  requestAnimationFrame(loop);
  var videoPlaying = source.kind === "video" && !videoEl.paused && !videoEl.ended;
  if (needsRender || videoPlaying){
    render(ts);
    needsRender = false;
  }
  if (source.kind === "video" && isFinite(videoEl.duration) && videoEl.duration > 0){
    if (document.activeElement !== $("videoSeek")){
      $("videoSeek").value = Math.round(videoEl.currentTime / videoEl.duration * 1000);
    }
    var timeText = fmtTime(videoEl.currentTime) + " / " + fmtTime(videoEl.duration);
    if ($("videoTime").textContent !== timeText) $("videoTime").textContent = timeText;
  }
}
function fmtTime(s){
  if (!isFinite(s)) return "0:00";
  var m = Math.floor(s/60), sec = Math.floor(s%60);
  return m + ":" + (sec<10?"0":"") + sec;
}

/* ---------------- source loading ---------------- */
function stopVideo(){
  if (!videoEl.paused) videoEl.pause();
  $("videoPlayBtn").textContent = "▶ Play";
}
var activeObjectUrl = null;
var loadToken = 0;
function adoptSource(url){
  if (activeObjectUrl && activeObjectUrl !== url) URL.revokeObjectURL(activeObjectUrl);
  activeObjectUrl = url;
}
function loadFile(file){
  if (!file) return;
  var token = ++loadToken;
  var url = URL.createObjectURL(file);
  var fileType = file.type || "";
  if (!fileType){
    var ext = (file.name.split(".").pop() || "").toLowerCase();
    if (["png","jpg","jpeg","webp","gif","svg","avif","bmp"].indexOf(ext) !== -1) fileType = "image/" + ext;
    else if (["mp4","webm","mov","m4v"].indexOf(ext) !== -1) fileType = "video/" + ext;
  }
  if (fileType.indexOf("video/") === 0){
    var probe = document.createElement("video");
    probe.muted = true; probe.playsInline = true; probe.preload = "metadata";
    probe.onloadedmetadata = function(){
      if (token !== loadToken){ URL.revokeObjectURL(url); return; }
      stopVideo();
      videoEl.src = url;
      source = { kind:"video", name:file.name, el:videoEl, w:probe.videoWidth||16, h:probe.videoHeight||9 };
      adoptSource(url);
      syncSourceState();
      $("videoControls").classList.add("on");
      $("sourceLabel").textContent = file.name;
      $("sourceLabel").title = file.name;
      stage.setAttribute("aria-label", "ASCII art of video " + file.name);
      videoEl.play().then(function(){ $("videoPlayBtn").textContent = "❚❚ Pause"; }).catch(function(){
        $("videoPlayBtn").textContent = "▶ Play";
      });
      markDirty();
      setStatus("Video loaded: <b>" + escapeHtml(file.name) + "</b>. Forging every frame live.");
    };
    probe.onerror = function(){
      URL.revokeObjectURL(url);
      if (token === loadToken) setStatus("That video could not be read by this browser. Try MP4 or WebM. Your current artwork is unchanged.");
    };
    probe.src = url;
  } else if (fileType.indexOf("image/") === 0){
    var img = new Image();
    img.onload = function(){
      if (token !== loadToken){ URL.revokeObjectURL(url); return; }
      stopVideo();
      source = { kind:"image", name:file.name, el:img, w:img.naturalWidth||1, h:img.naturalHeight||1 };
      adoptSource(url);
      syncSourceState();
      $("videoControls").classList.remove("on");
      $("sourceLabel").textContent = file.name;
      $("sourceLabel").title = file.name;
      stage.setAttribute("aria-label", "ASCII art of image " + file.name);
      markDirty();
      setStatus("Image loaded: <b>" + escapeHtml(file.name) + "</b> (" + img.naturalWidth + " x " + img.naturalHeight + ").");
    };
    img.onerror = function(){
      URL.revokeObjectURL(url);
      if (token === loadToken) setStatus("That image could not be read. Try PNG, JPG or WebP. Your current artwork is unchanged.");
    };
    img.src = url;
  } else {
    URL.revokeObjectURL(url);
    setStatus("Unsupported file. Drop an image or a video.");
  }
}
videoEl.addEventListener("ended", function(){
  $("videoPlayBtn").textContent = "▶ Play";
  markDirty();
});
function syncSourceState(){
  var has = source.kind !== "empty";
  document.body.classList.toggle("has-source", has);
  ["zoomBtn","fullBtn","exportPng","exportTxt","copyTxt","exportWebm","pngScale","webmSeconds"].forEach(function(id){
    $(id).disabled = !has;
  });
  if (!has) $("gridInfo").textContent = "";
}
function escapeHtml(s){
  return s.replace(/[&<>"']/g, function(c){
    return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c];
  });
}
