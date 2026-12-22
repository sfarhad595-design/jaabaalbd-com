const {chromium}=require('playwright');const fs=require('fs');
(async()=>{
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
 await p.goto('file://'+process.cwd()+'/anim.html');await p.waitForFunction('window.ready');
 const FPS=30,D=7;const frames=process.argv[2]?process.argv[2].split(',').map(Number):[...Array(FPS*D).keys()];
 fs.mkdirSync('frames',{recursive:true});
 for(const f of frames){await p.evaluate(t=>window.render(t),f/FPS);
  await p.screenshot({path:`frames/f${String(f).padStart(4,'0')}.png`});}
 await b.close();
})();
