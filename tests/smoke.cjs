// Optional end-to-end smoke test. Requires Node.js, Playwright and Chromium.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

(async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"word-portrait-"));
  const browser=await chromium.launch({headless:true, executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
  try {
    const page=await browser.newPage({viewport:{width:1280,height:900},acceptDownloads:true});
    const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.join(__dirname,"../index.html")).href);
    await page.waitForFunction(()=>document.querySelector("#wordCount").textContent.includes("phrases"));
    await page.screenshot({path:path.join(dir,"intro.png")});
    await page.click("#resetView");
    await page.screenshot({path:path.join(dir,"desktop.png")});
    assert.match(await page.locator("#phaseLabel").textContent(),/Explore/);
    const scene=page.locator("#scene"), box=await scene.boundingBox();
    await scene.click({position:{x:box.width/2,y:box.height/2}});
    assert.equal(await page.locator("#languageCard").isVisible(),true);
    await page.click("#zoomOut");
    await page.click("#resetView");
    // Simulated image upload using a locally generated original two-tone picture.
    const img=await page.evaluate(()=>{const c=document.createElement("canvas");c.width=500;c.height=600;const g=c.getContext("2d");g.fillStyle="#121212";g.fillRect(0,0,500,600);g.fillStyle="#f7e6d8";g.beginPath();g.ellipse(250,260,140,185,0,0,Math.PI*2);g.fill();g.fillStyle="#221520";g.fillRect(164,210,55,30);g.fillRect(281,210,55,30);g.fillRect(195,342,110,20);return c.toDataURL("image/png").split(",")[1]});
    await page.locator("#photoInput").setInputFiles({name:"test.png",mimeType:"image/png",buffer:Buffer.from(img,"base64")});
    await page.waitForFunction(()=>document.querySelector("#photoName").textContent==="test.png");
    await page.click("#resetView");
    await page.fill("#recipient","Mayank");
    await page.fill("#note","With love <3");
    await page.selectOption("#palette","gold");
    await page.waitForFunction(()=>!document.querySelector("#exportGift").disabled);
    await page.screenshot({path:path.join(dir,"upload.png")});
    const pngWait=page.waitForEvent("download");await page.click("#saveImage");const png=await pngWait;await png.saveAs(path.join(dir,"portrait.png"));
    assert.ok(fs.statSync(path.join(dir,"portrait.png")).size>10000);
    const giftWait=page.waitForEvent("download");await page.click("#exportGift");const gift=await giftWait;const giftPath=path.join(dir,"gift.html");await gift.saveAs(giftPath);
    const recipient=await browser.newPage({viewport:{width:390,height:844}});
    recipient.on("pageerror",e=>errors.push(e.message));
    await recipient.goto(pathToFileURL(giftPath).href);
    await recipient.waitForFunction(()=>document.querySelector("#wordCount").textContent.includes("phrases"));
    await recipient.click("#resetView");
    assert.equal(await recipient.locator("#editor").isVisible(),false);
    assert.equal(await recipient.locator("#endTitle").textContent(),"For Mayank");
    assert.equal(await recipient.locator("#endNote").textContent(),"With love <3");
    assert.equal(await recipient.locator("#photoName").textContent(),"test.png");
    await recipient.screenshot({path:path.join(dir,"mobile-gift.png")});
    assert.equal(await recipient.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    assert.deepEqual(errors,[]);
    console.log("PASS: image upload, reveal, word selection, zoom, PNG, portable HTML, mobile layout; no JavaScript errors.");
    console.log("Screenshots:",dir);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
