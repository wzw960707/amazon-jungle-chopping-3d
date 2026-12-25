const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']})
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const errors=[]
 p.on('console',e=>{if(e.type()==='error'||e.type()==='warning')errors.push(e.text())})
 p.on('pageerror',e=>errors.push(String(e)))
 await p.addInitScript(()=>localStorage.setItem('amazon-forest-save-1',JSON.stringify({quality:0})))
 p.setDefaultTimeout(120000)
 await p.goto(process.env.GAME_URL||'http://127.0.0.1:4180/')
 await p.waitForSelector('.hp')
 await p.evaluate(()=>document.fonts.ready)
 await p.keyboard.down('KeyD')
 await p.waitForSelector('#angling')
 await p.keyboard.up('KeyD')
 const sizes=[[390,844],[360,740],[320,568],[375,667],[412,915],[720,900],[812,620],[844,390],[568,320],[667,375],[768,1024],[1024,768],[1280,800]]
 let bad=[]
 for(const mode of ['forest','fishing']){
  if(mode==='fishing'){
    await p.keyboard.press('KeyF')
    await p.waitForSelector('.ready[data-do=cast]')
  }
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height})
   const issues=await p.evaluate(async(mode)=>{
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    const list=mode==='forest'?['#journey','#visit','#angling','#pouch','#stick','#strike','#tree','#modes','#sight','#gear','#shop','.wallet','nav','#guide']:['#campQuest','.exit','.places','#resources','[data-do=center]','[data-do=camera]','[data-do=bait]','#quick small','[data-do=cast]','#quick [data-do=manage]']
    const box=s=>document.querySelector(s)?.getBoundingClientRect()||{width:0}
    const names=list.filter(k=>box(k).width>0)
    let issues=[]
    for(let i=0;i<names.length;i++){
     const first=names[i],b=box(first)
     if(b.left<-.5||b.right>innerWidth+.5||b.top<-.5||b.bottom>innerHeight+.5)issues.push([first,'off',b.x,b.right])
     for(const next of names.slice(i+1)){
      const c=box(next)
      if(b.left<c.right&&b.right>c.left&&b.top<c.bottom&&b.bottom>c.top)issues.push([first,next,Math.round(Math.min(b.right,c.right)-Math.max(b.left,c.left)),Math.round(Math.min(b.bottom,c.bottom)-Math.max(b.top,c.top))])
     }
    }
    return issues
   },mode)
   console.log(mode,width,height,JSON.stringify(issues))
   if(issues.length)bad.push([mode,width,height,issues])
  }
 }
 assert.deepEqual(errors,[])
 assert.deepEqual(bad,[])
 console.log('PASS layout')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
