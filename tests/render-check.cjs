// Optional offline canvas check, useful if Chromium is not installed.
// Requires Node.js and @napi-rs/canvas. This is not a substitute for a real-browser test.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { createCanvas } = require("@napi-rs/canvas");
const root=path.join(__dirname,"..");
const elements=new Map();
const events=new Map();
const scene=createCanvas(660,700);
scene.getBoundingClientRect=()=>({left:0,top:0,width:660,height:700});
scene.addEventListener=(event,fn)=>events.set("scene:"+event,fn);
scene.setPointerCapture=()=>{};
function element(id){
  if(elements.has(id))return elements.get(id);
  if(id==="scene")return scene;
  const e={value:"",textContent:"",hidden:false,disabled:false,style:{},classList:{add(){},remove(){},toggle(){},contains(){return false}},setAttribute(){},addEventListener(event,fn){events.set(id+":"+event,fn)}};
  elements.set(id,e);return e;
}
element("palette").value="rose";
element("fit").value="cover";
element("giftData").textContent="null";
let raf=0;
const sandbox={
  document:{getElementById:element,createElement:tag=>{assert.equal(tag,"canvas");return createCanvas(1,1)},fonts:{ready:Promise.resolve()}},
  matchMedia:()=>({matches:true}),ResizeObserver:class{observe(){}},
  window:{devicePixelRatio:1},console:{error(e){throw e}},requestAnimationFrame(){return ++raf},cancelAnimationFrame(){},
  setTimeout,Math,Promise
};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root,"src/languages.js"),"utf8")+"\n"+fs.readFileSync(path.join(root,"src/app.js"),"utf8"),sandbox);
setImmediate(()=>{
  assert.equal(vm.runInContext("LANGUAGES.length",sandbox),60);
  assert.ok(element("wordCount").textContent.includes("60 languages"));
  assert.ok(Number(element("wordCount").textContent.split(" phrases")[0].replace(/,/g,""))>5000);
  assert.equal(element("phaseLabel").textContent,"Explore the portrait");
  const image=scene.getContext("2d").getImageData(0,0,scene.width,scene.height).data;
  let visible=0;for(let i=3;i<image.length;i+=4)if(image[i]>0)visible++;
  assert.ok(visible>50000);
  const png=process.env.RENDER_OUTPUT;
  if(png)fs.writeFileSync(png,scene.toBuffer("image/png"));
  events.get("scene:pointerdown")({pointerId:1,button:0,clientX:330,clientY:350});
  events.get("scene:pointerup")({pointerId:1,clientX:330,clientY:350});
  assert.equal(element("languageCard").hidden,false);
  assert.ok(element("languagePhrase").textContent.length>0);
  events.get("resetView:click")();
  assert.equal(element("languageCard").hidden,true);
  console.log("PASS: 60-language data, word layout, mosaic rendering, word selection and fit reset.");
  console.log(element("wordCount").textContent);
});
