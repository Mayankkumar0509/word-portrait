"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const W = 2160, H = 2700, ROW = 10.6, FONT = 8.7, DURATION = 8000;
  const font = `600 ${FONT}px Georgia, "Noto Serif", "Nirmala UI", "Arial Unicode MS", serif`;
  const colors = {
    rose: {dark:[15,11,23],mid:[191,103,147],light:[255,236,232],glow:"#ffb6d4"},
    gold: {dark:[15,10,7],mid:[190,112,59],light:[255,241,198],glow:"#ffc67f"},
    blue: {dark:[9,13,28],mid:[100,132,203],light:[226,242,255],glow:"#a4ccff"}
  };
  const cap = (v,min,max) => Math.max(min, Math.min(max,v));
  const ease = t => {t=cap(t,0,1);return t*t*(3-2*t)};
  const canvas = $("scene"), ctx = canvas.getContext("2d");
  const makeCanvas = (w,h) => Object.assign(document.createElement("canvas"),{width:w,height:h});
  const glyphs = makeCanvas(W,H), field = makeCanvas(W,H), portrait = makeCanvas(W,H);
  let rows=[], totalWords=0, imageSource=null, imageData="", sourceName="Demo heart";
  let started=false, playing=false, progress=0, last=0, zoom=1, centerX=W/2, centerY=H/2;
  let viewport={w:1,h:1,scale:1,dpr:1}, selected=null, dragging=null, raf=0, job=0;
  let giftMode=false, runningBuild=false;
  const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)").matches;

  function rng(seed) {
    return () => {seed = (Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  }
  function updateCustomText() {
      const customText = $("customText").value.trim();

      if (!customText) {
          LANGUAGES = DEFAULT_LANGUAGES;

          $("introText").textContent = "I love you.";
          $("stageSub").textContent =
              "Sixty languages, one feeling.";

          $("languageMeaning").hidden = false;

      } else {
          const lines = customText
              .split(/\r?\n/)
              .map(line => line.trim())
              .filter(Boolean)
              .slice(0, 20);

          LANGUAGES = lines.map((line, index) => {
              const separator = line.indexOf("|");

              if (separator > 0) {
                  return [
                      line.slice(0, separator).trim(),
                      line.slice(separator + 1).trim().slice(0, 120)
                  ];
              }

              return [
                  "Message " + (index + 1),
                  line.slice(0, 120)
              ];
          }).filter(item => item[1]);

          if (!LANGUAGES.length) {
              LANGUAGES = DEFAULT_LANGUAGES;
          }

          $("introText").textContent = LANGUAGES[0][1];

          $("stageSub").textContent =
              "A picture made from your words.";

          $("languageMeaning").hidden =
              LANGUAGES !== DEFAULT_LANGUAGES;
      }

      $("introText").classList.toggle(
          "long-intro",
          $("introText").textContent.length > 27
      );

      clearSelection();
  }



  function buildGlyphs(){
    updateCustomText();
    const g=glyphs.getContext("2d");g.clearRect(0,0,W,H);g.font=font;g.textBaseline="middle";g.fillStyle="#fff";
    const random=rng(123456); rows=[];totalWords=0;
    const widths=LANGUAGES.map(([_,phrase])=>Math.max(12,g.measureText(phrase).width));
    for(let i=0;i<Math.floor(H/ROW);i++){
      let x=-random()*25,y=(i+0.54)*ROW,line=[];
      while(x<W){
        const id=Math.floor(random()*LANGUAGES.length), width=widths[id], phrase=LANGUAGES[id][1];
        // The canvas handles text shaping for complex scripts. Left anchor is consistent with hit testing.
        g.textAlign="left";g.direction="ltr";g.fillText(phrase,x,y);
        line.push({x,y,width,id});totalWords++;x+=width+2+random()*2.5;
      }
      rows.push(line);
    }
  }

  // An original demo artwork, rather than someone else's portrait.
  function demoHeart(){
    const c=makeCanvas(620,775), g=c.getContext("2d");
    const bg=g.createRadialGradient(310,390,40,310,390,430);
    bg.addColorStop(0,"#47313d");bg.addColorStop(1,"#100e17");g.fillStyle=bg;g.fillRect(0,0,620,775);
    const grad=g.createLinearGradient(100,200,510,590);
    grad.addColorStop(0,"#fff6ef");grad.addColorStop(.37,"#ffd4da");grad.addColorStop(.72,"#da789d");grad.addColorStop(1,"#765377");
    g.save();g.shadowColor="#efa4ca";g.shadowBlur=34;g.fillStyle=grad;
    g.beginPath();g.moveTo(310,584);
    g.bezierCurveTo(257,544,84,408,83,301);
    g.bezierCurveTo(82,195,213,151,310,251);
    g.bezierCurveTo(406,151,538,195,537,301);
    g.bezierCurveTo(536,408,363,544,310,584);g.closePath();g.fill();g.restore();
    g.fillStyle="#f1d4e3";
    const random=rng(73);for(let i=0;i<90;i++){
      const x=random()*620,y=random()*775;if((x-310)**2+(y-385)**2<24000)continue;
      g.globalAlpha=.16+random()*.52;g.beginPath();g.arc(x,y,.7+random()*1.5,0,2*Math.PI);g.fill();
    }g.globalAlpha=1;
    return c;
  }
  function dimensions(source){return [source.naturalWidth||source.width,source.naturalHeight||source.height]}
  function drawFramed(g, source, w,h,fit){
    const [sw,sh]=dimensions(source);const s=fit==="contain"?Math.min(w/sw,h/sh):Math.max(w/sw,h/sh);
    g.fillStyle="#10101a";g.fillRect(0,0,w,h);
    g.drawImage(source,(w-sw*s)/2,(h-sh*s)/2,sw*s,sh*s);
  }
  function mixRGB(a,b,t){return a.map((v,i)=>Math.round(v+(b[i]-v)*t))}
  function buildTextures(){
    const palette=colors[$("palette").value]||colors.rose;
    const f=field.getContext("2d");f.globalCompositeOperation="source-over";f.clearRect(0,0,W,H);
    f.drawImage(glyphs,0,0);f.globalCompositeOperation="source-in";
    const gradient=f.createLinearGradient(0,0,W,H);gradient.addColorStop(0,"rgb("+palette.mid.join(",")+")");gradient.addColorStop(.48,"rgb("+palette.light.join(",")+")");gradient.addColorStop(1,"rgb("+palette.mid.join(",")+")");
    f.fillStyle=gradient;f.fillRect(0,0,W,H);f.globalCompositeOperation="source-over";
    // A tone map of the uploaded image colors every glyph. No photo layer is shown.
    const sample=makeCanvas(720,900), s=sample.getContext("2d",{willReadFrequently:true});
    drawFramed(s,imageSource||demoHeart(),sample.width,sample.height,$("fit").value);
    const pixels=s.getImageData(0,0,sample.width,sample.height), data=pixels.data;
    for(let i=0;i<data.length;i+=4){
      const l=(.2126*data[i]+.7152*data[i+1]+.0722*data[i+2])/255;
      const t=Math.pow(cap((l-.045)/.90,0,1),.82);
      const rgb=t<.58?mixRGB(palette.dark,palette.mid,t/.58):mixRGB(palette.mid,palette.light,(t-.58)/.42);
      data[i]=rgb[0];data[i+1]=rgb[1];data[i+2]=rgb[2];data[i+3]=255;
    }
    s.putImageData(pixels,0,0);
    const p=portrait.getContext("2d");p.globalCompositeOperation="source-over";p.clearRect(0,0,W,H);p.drawImage(glyphs,0,0);
    p.globalCompositeOperation="source-in";p.drawImage(sample,0,0,W,H);p.globalCompositeOperation="source-over";
    $("wordCount").textContent =
    totalWords.toLocaleString() +
    " phrases · " +
    LANGUAGES.length +
    (LANGUAGES === DEFAULT_LANGUAGES
        ? " languages"
        : " custom messages");
  }
  function resize(){
    const r=canvas.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);
    viewport={w:Math.max(1,r.width),h:Math.max(1,r.height),dpr,scale:Math.min(r.width/W,r.height/H)};
    canvas.width=Math.round(viewport.w*dpr);canvas.height=Math.round(viewport.h*dpr);render();
  }
  function applyCamera(){
    if(progress>=DURATION)return;
    const t=progress/DURATION;
    // Smooth exponential zoom provides a fly-out from readable letters to the full mosaic.
    zoom=Math.exp(Math.log(42)*(1-ease((t-.11)/.67)));
    centerX=W*(.52-.02*ease(t));centerY=H*(.43+.07*ease(t));
  }
  function clampCenter(){
    const scale=viewport.scale*zoom,halfW=viewport.w/(2*scale),halfH=viewport.h/(2*scale);
    centerX=halfW>=W/2?W/2:cap(centerX,halfW,W-halfW);
    centerY=halfH>=H/2?H/2:cap(centerY,halfH,H-halfH);
  }
  function screenToWorld(x,y){
    const scale=viewport.scale*zoom;
    return {x:centerX+(x-viewport.w/2)/scale,y:centerY+(y-viewport.h/2)/scale};
  }
  function render(){
    const {w,h,scale,dpr}=viewport,t=progress/DURATION;
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    if(!started)return;
    const worldScale=scale*zoom;
    ctx.save();ctx.translate(w/2,h/2);ctx.scale(worldScale,worldScale);ctx.translate(-centerX,-centerY);
    const opacity=ease((t-.07)/.12),mosaic=ease((t-.31)/.39);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
    if(mosaic<1){ctx.globalAlpha=opacity*(1-mosaic);ctx.drawImage(field,0,0);}
    if(mosaic>0){ctx.globalAlpha=opacity*mosaic;ctx.drawImage(portrait,0,0);}
    ctx.globalAlpha=1;
    if(selected){
      const {x,y,width,id}=selected;const glow=colors[$("palette").value]?.glow||colors.rose.glow;
      // Light spill around the selected text, then redraw its actual phrase in full brightness.
      const halo=ctx.createRadialGradient(x+width/2,y,0,x+width/2,y,Math.max(width,16)*1.7);
      halo.addColorStop(0,glow+"66");halo.addColorStop(1,glow+"00");
      ctx.fillStyle=halo;ctx.fillRect(x-width*2,y-width*2,width*5,width*4);
      ctx.font=font;ctx.textAlign="left";ctx.textBaseline="middle";ctx.direction="ltr";
      ctx.fillStyle="#fff";ctx.shadowColor=glow;ctx.shadowBlur=9;ctx.fillText(LANGUAGES[id][1],x,y);ctx.shadowBlur=0;
    }
    ctx.restore();
    const intro=1-ease((t-.09)/.15);
    $("stageCopy").hidden=intro<.01;$("stageCopy").style.opacity=intro;
    $("endCopy").hidden=!(t>=.94&&zoom<=1.05&&!selected&&($("recipient").value.trim()||$("note").value.trim()));
    $("phaseLabel").textContent=t<.15?"The first words":t<.44?"Across every language":t<.90?"A picture takes shape":"Explore the portrait";
    $("timeline").value=progress;
    $("timeDisplay").textContent="0:"+String(Math.floor(progress/1000)).padStart(2,"0");
    $("playPause").textContent=playing?"Ⅱ":"▶";
    $("playPause").setAttribute("aria-label",playing?"Pause animation":"Play animation");
  }
  function tick(now){
    raf=0;if(!playing)return;
    if(!last)last=now;
    progress=Math.min(DURATION,progress+Math.max(0,now-last));last=now;
    if(progress<DURATION)applyCamera();
    else {playing=false;zoom=1;centerX=W/2;centerY=H/2;}
    render();if(playing)raf=requestAnimationFrame(tick);
  }
  function stop(){playing=false;last=0;if(raf)cancelAnimationFrame(raf);raf=0;}
  function clearSelection(){selected=null;$("languageCard").hidden=true;}
  function replay(){
    stop();clearSelection();progress=0;zoom=42;centerX=W*.52;centerY=H*.43;
    if(reducedMotion){finish();return}
    playing=true;render();raf=requestAnimationFrame(tick);
  }
  function finish(){
    stop();progress=DURATION;zoom=1;centerX=W/2;centerY=H/2;clearSelection();render();
  }
  function enterExplore(){
    if(progress<DURATION){finish();}
    stop();
  }
  function adjustZoom(multiplier,sx=viewport.w/2,sy=viewport.h/2){
    enterExplore();
    const at=screenToWorld(sx,sy);
    zoom=cap(zoom*multiplier,1,18);
    centerX=at.x-(sx-viewport.w/2)/(viewport.scale*zoom);
    centerY=at.y-(sy-viewport.h/2)/(viewport.scale*zoom);
    clampCenter();clearSelection();render();
  }
  function selectAt(sx,sy){
    enterExplore();
    const at=screenToWorld(sx,sy);if(at.x<0||at.x>=W||at.y<0||at.y>=H)return;
    const line=rows[cap(Math.floor(at.y/ROW),0,rows.length-1)];
    selected=line.find(word=>at.x>=word.x&&at.x<=word.x+word.width+3)||null;
    if(!selected){clearSelection();render();return}
    if(zoom<7){zoom=7;centerX=selected.x+selected.width/2;centerY=selected.y;clampCenter();}
    const [language,phrase]=LANGUAGES[selected.id];
    $("languageName").textContent=language;$("languagePhrase").textContent=phrase;$("languageCard").hidden=false;render();
  }
  function updateMessage(){
    const name=$("recipient").value.trim(),note=$("note").value.trim();
    $("stageLabel").textContent=name?"A message for "+name:"A message for someone special";
    $("endTitle").textContent=name?"For "+name:"";
    $("endNote").textContent=note;render();
  }
  function notice(text){$("notice").textContent=text;}
  function busy(on){
    runningBuild=on;
    for(const id of ["makeButton","saveImage","exportGift","photoInput","palette","fit","demoButton"])$(id).disabled=on;
  }
  async function refresh(play=true){
    if(runningBuild)return;
    busy(true);notice("Arranging the words…");
    try{
      await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
      buildGlyphs();buildTextures();if(play)replay();else finish();notice("Ready. Your photo never leaves this browser.");
    }catch(error){console.error(error);notice("Could not build the portrait. Try a smaller photo.");}
    finally{busy(false)}
  }
  function loadImage(data){
    return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error("Image could not be decoded."));img.src=data;});
  }
  async function openFile(file){
    if(!file)return;
    if(!file.type.startsWith("image/")||file.size>35*1024*1024){notice("Choose an image smaller than 35 MB.");return}
    if(runningBuild)return;
    busy(true);const token=++job;const url=URL.createObjectURL(file);
    try{
      const img=await loadImage(url);if(token!==job)return;
      // Keep a compact, local copy for portable gift export.
      const [iw,ih]=dimensions(img),ratio=Math.min(1,1800/Math.max(iw,ih));
      const normalized=makeCanvas(Math.max(1,Math.round(iw*ratio)),Math.max(1,Math.round(ih*ratio)));
      const n=normalized.getContext("2d");n.fillStyle="#100e17";n.fillRect(0,0,normalized.width,normalized.height);n.drawImage(img,0,0,normalized.width,normalized.height);
      imageSource=normalized;imageData=normalized.toDataURL("image/jpeg",.9);sourceName=file.name;
      $("photoName").textContent=sourceName;buildTextures();replay();notice("Photo ready. Adjust the framing if needed.");
    }catch(error){console.error(error);notice("Could not open that image. Try a JPG, PNG or WebP file.");}
    finally{URL.revokeObjectURL(url);busy(false);$("photoInput").value="";}
  }
  function download(blob,name){
    const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  function savePNG(){
    if(runningBuild)return;
    buildGlyphs();
    buildTextures();
    finish();
    const output=makeCanvas(W,H),g=output.getContext("2d");g.fillStyle="#15121d";g.fillRect(0,0,W,H);g.drawImage(portrait,0,0);
    output.toBlob(blob=>{if(blob){download(blob,"word-portrait.png");notice("Portrait PNG ready.");}else notice("Could not export the PNG.");},"image/png");
  }
  function saveGift(){
    if(runningBuild)return;
    const settings={mode:"gift",recipient:$("recipient").value,note:$("note").value,palette:$("palette").value,fit:$("fit").value,photo:imageData,photoName:sourceName,customText: $("customText").value};
    const copy=document.documentElement.cloneNode(true);
    copy.classList.remove("unused");
    copy.querySelector("body").className="";
    // Serialize user text safely into a non-executable JSON block.
    copy.querySelector("#giftData").textContent=JSON.stringify(settings).replace(/</g,"\\u003c").replace(/\u2028/g,"\\u2028").replace(/\u2029/g,"\\u2029");
    // Canvas pixels are rebuilt by the script when the recipient opens the HTML.
    copy.querySelector("#scene").removeAttribute("width");copy.querySelector("#scene").removeAttribute("height");
    copy.querySelector("#languageCard").hidden=true;
    copy.querySelector("#stageCopy").hidden=false;copy.querySelector("#stageCopy").removeAttribute("style");
    copy.querySelector("#endCopy").hidden=true;copy.querySelector("#notice").textContent="";
    // Don't propagate a disabled state or file selection into the exported document.
    copy.querySelectorAll("[disabled]").forEach(el=>el.removeAttribute("disabled"));
    download(new Blob(["<!doctype html>\n",copy.outerHTML],{type:"text/html;charset=utf-8"}),"love-in-letters-gift.html");
    notice("Gift page saved. Send the HTML file to someone you trust.");
  }

  $("playPause").addEventListener("click",()=>{
    if(playing){stop();render();return}
    if(progress>=DURATION){replay();return}
    playing=true;last=0;render();raf=requestAnimationFrame(tick);
  });
  $("replay").addEventListener("click",replay);
  $("makeButton").addEventListener("click", () => {
        refresh(true);
    })
  $("timeline").addEventListener("input",e=>{stop();clearSelection();progress=Number(e.target.value);if(progress===DURATION){finish();return}applyCamera();render();});
  $("zoomIn").addEventListener("click",()=>adjustZoom(1.7));
  $("zoomOut").addEventListener("click",()=>adjustZoom(1/1.7));
  $("resetView").addEventListener("click",finish);
  $("recipient").addEventListener("input",updateMessage);
  $("note").addEventListener("input",updateMessage);
  $("palette").addEventListener("change",()=>refresh(false));
  $("fit").addEventListener("change",()=>refresh(false));
  $("photoInput").addEventListener("change",e=>openFile(e.target.files[0]));
  $("demoButton").addEventListener("click",()=>{if(runningBuild)return;imageSource=demoHeart();imageData="";sourceName="Demo heart";$("photoName").textContent=sourceName;refresh(true);});
  $("saveImage").addEventListener("click",savePNG);
  $("exportGift").addEventListener("click",saveGift);
  $("editToggle").addEventListener("click",()=>{
    document.body.classList.toggle("viewer");$("editToggle").textContent=document.body.classList.contains("viewer")?"Show editor":"Hide editor";
  });
  const upload=$("uploadBox");
  upload.addEventListener("dragover",e=>{e.preventDefault();upload.classList.add("dragover")});
  upload.addEventListener("dragleave",()=>upload.classList.remove("dragover"));
  upload.addEventListener("drop",e=>{e.preventDefault();upload.classList.remove("dragover");openFile(e.dataTransfer.files[0]);});
  const point=e=>{const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};};
  canvas.addEventListener("pointerdown",e=>{
    if(!started||dragging||e.button!==0)return;
    const p=point(e);dragging={id:e.pointerId,startX:p.x,startY:p.y,x:p.x,y:p.y,moved:false};canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove",e=>{
    if(!dragging||dragging.id!==e.pointerId)return;
    const p=point(e);if(!dragging.moved&&Math.hypot(p.x-dragging.startX,p.y-dragging.startY)<5)return;
    dragging.moved=true;enterExplore();clearSelection();const scale=viewport.scale*zoom;
    centerX-=(p.x-dragging.x)/scale;centerY-=(p.y-dragging.y)/scale;dragging.x=p.x;dragging.y=p.y;clampCenter();render();
  });
  canvas.addEventListener("pointerup",e=>{
    if(!dragging||dragging.id!==e.pointerId)return;
    const wasMove=dragging.moved;dragging=null;if(!wasMove){const p=point(e);selectAt(p.x,p.y);}
  });
  canvas.addEventListener("pointercancel",()=>{dragging=null;});
  canvas.addEventListener("wheel",e=>{e.preventDefault();const p=point(e);adjustZoom(Math.exp(-e.deltaY*.002),p.x,p.y);},{passive:false});
  canvas.addEventListener("keydown",e=>{
    if(e.key==="+"||e.key==="="){e.preventDefault();adjustZoom(1.7);}
    else if(e.key==="-"){e.preventDefault();adjustZoom(1/1.7);}
    else if(e.key==="Enter"){e.preventDefault();selectAt(viewport.w/2,viewport.h/2);}
    else if(e.key==="Escape"||e.key==="0"){finish();}
    else if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)){
      e.preventDefault();enterExplore();clearSelection();
      const step=45/(viewport.scale*zoom);
      centerX+=e.key==="ArrowLeft"?-step:e.key==="ArrowRight"?step:0;
      centerY+=e.key==="ArrowUp"?-step:e.key==="ArrowDown"?step:0;clampCenter();render();
    }
  });
  new ResizeObserver(resize).observe(canvas);

  async function init(){
    busy(true);
    try{
      const settings=JSON.parse($("giftData").textContent||"null");
      imageSource=demoHeart();
      if(settings?.mode==="gift"){
        giftMode=true;document.body.classList.add("viewer","gift");
        $("recipient").value = settings.recipient || "";
        $("note").value = settings.note || "";
        $("customText").value = settings.customText || "";
        $("palette").value=Object.hasOwn(colors,settings.palette)?settings.palette:"rose";
        $("fit").value=settings.fit==="contain"?"contain":"cover";
        if(settings.photo){imageSource=await loadImage(settings.photo);imageData=settings.photo;sourceName=settings.photoName||"Photo";}
        $("photoName").textContent=sourceName;
      }
      if(document.fonts?.ready)await document.fonts.ready;
      buildGlyphs();buildTextures();started=true;resize();updateMessage();replay();
      notice("Ready to personalize.");
    }catch(error){console.error(error);notice("Unable to prepare the portrait. Reload in a modern browser.");}
    finally{busy(false)}
  }
  init();
})();
