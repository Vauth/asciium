"use strict";

/* ---------------- export ---------------- */
function downloadBlob(blob, filename){
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}
function hasArtwork(){ return source.kind !== "empty"; }
function exportName(ext){
  var base = (source.name || "artwork").replace(/\.[^.]+$/, "")
    .replace(/[^a-z0-9-_]+/gi, "-").replace(/^-+|-+$/g, "").slice(0, 48);
  return "asciium" + (base ? "-" + base : "") + "." + ext;
}
function exportPNG(){
  if (!hasArtwork()){ setStatus("Open an image or video before exporting."); return; }
  render(performance.now());
  var scale = Number($("pngScale").value) || 1;
  if (scale === 1){
    stage.toBlob(function(blob){
      if (blob){ downloadBlob(blob, exportName("png")); setStatus("PNG exported at <b>" + stage.width + " x " + stage.height + "</b>."); }
      else setStatus("PNG export failed in this browser. Try a smaller PNG scale.");
    }, "image/png");
    return;
  }
  var out = document.createElement("canvas");
  out.width = stage.width*scale; out.height = stage.height*scale;
  var octx = out.getContext("2d");
  octx.imageSmoothingEnabled = false;
  octx.drawImage(stage, 0, 0, out.width, out.height);
  out.toBlob(function(blob){
    if (blob){ downloadBlob(blob, exportName("png")); setStatus("PNG exported at <b>" + out.width + " x " + out.height + "</b>."); }
    else setStatus("PNG export failed in this browser. Try a smaller PNG scale.");
  }, "image/png");
}
function gridText(){
  render(performance.now());
  return lastGrid.map(function(line){ return line.replace(/\s+$/,""); }).join("\n");
}
function exportTXT(){
  if (!hasArtwork()){ setStatus("Open an image or video before exporting."); return; }
  var text = gridText();
  downloadBlob(new Blob([text], { type:"text/plain;charset=utf-8" }), exportName("txt"));
  setStatus("TXT exported: <b>" + lastGrid.length + " rows</b> of true character grid.");
}
function copyTXT(){
  if (!hasArtwork()){ setStatus("Open an image or video before copying."); return; }
  var text = gridText();
  function done(){ setStatus("Character grid copied to clipboard (<b>" + lastGrid.length + " rows</b>)."); }
  if (navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(done).catch(function(){
      if (fallbackCopy(text)) done();
      else setStatus("Copy was blocked by this browser. Use Export TXT instead.");
    });
  } else if (fallbackCopy(text)) done();
  else setStatus("Copy was blocked by this browser. Use Export TXT instead.");
}
function fallbackCopy(text){
  var prevFocus = document.activeElement;
  var ta = document.createElement("textarea");
  ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
  document.body.appendChild(ta); ta.select();
  var ok = false;
  try { ok = document.execCommand("copy"); } catch(e){}
  ta.remove();
  if (prevFocus && prevFocus.focus) prevFocus.focus();
  return ok;
}
var recording = false;
function exportWebM(){
  if (recording) return;
  if (!hasArtwork()){ setStatus("Open an image or video before recording."); return; }
  if (!stage.captureStream || typeof MediaRecorder === "undefined"){
    setStatus("WebM recording is not supported in this browser. PNG and TXT still work.");
    return;
  }
  var seconds = Number($("webmSeconds").value) || 4;
  var resumePause = source.kind === "video" && videoEl.paused;
  if (resumePause) videoEl.play().catch(function(){});
  var stream = stage.captureStream(30);
  var mime = ["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm","video/mp4"].find(function(m){
    return MediaRecorder.isTypeSupported(m);
  });
  var ext = "webm";
  var recorder;
  try { recorder = new MediaRecorder(stream, mime ? { mimeType:mime, videoBitsPerSecond:8000000 } : undefined); }
  catch(e){ setStatus("WebM recording could not start in this browser."); if (resumePause) videoEl.pause(); return; }
  var actualMime = recorder.mimeType || mime || "video/webm";
  ext = actualMime.indexOf("mp4") !== -1 ? "mp4" : "webm";
  var chunks = [];
  var frameTick = null, tick = null;
  recording = true;
  $("exportWebm").disabled = true;
  recorder.ondataavailable = function(e){ if (e.data.size) chunks.push(e.data); };
  recorder.onstop = function(){
    clearInterval(frameTick); clearInterval(tick);
    recording = false;
    $("exportWebm").disabled = !hasArtwork();
    $("exportWebm").textContent = "Record WebM video";
    if (resumePause){ videoEl.pause(); $("videoPlayBtn").textContent = "▶ Play"; markDirty(); }
    var blob = new Blob(chunks, { type: actualMime.split(";")[0] });
    if (blob.size){
      downloadBlob(blob, exportName(ext));
      setStatus(ext.toUpperCase() + " exported (<b>" + Math.round(blob.size/1024) + " KB</b>, " + seconds + " seconds).");
    } else {
      setStatus("Recording produced no data. Try again.");
    }
  };
  recorder.onerror = function(){
    if (recorder.state !== "inactive") recorder.stop();
  };
  try { recorder.start(200); }
  catch(e){
    recording = false;
    $("exportWebm").disabled = !hasArtwork();
    if (resumePause) videoEl.pause();
    setStatus("WebM recording could not start in this browser.");
    return;
  }
  frameTick = setInterval(function(){ render(performance.now()); }, 33);
  var remaining = seconds;
  $("exportWebm").textContent = "Recording... " + remaining + "s";
  setStatus("Recording WebM for <b>" + seconds + " seconds</b>. Keep this tab in view.");
  tick = setInterval(function(){
    remaining--;
    if (remaining > 0) $("exportWebm").textContent = "Recording... " + remaining + "s";
    else clearInterval(tick);
  }, 1000);
  setTimeout(function(){ if (recorder.state !== "inactive") recorder.stop(); }, seconds*1000);
}
