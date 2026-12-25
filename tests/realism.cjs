// Run against the production preview. Observe WebGL calls, never skip a draw.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')
const url=process.env.GAME_URL||'http://127.0.0.1:4180/'
const key='amazon-forest-save-1'
const dir=process.env.SHOTS||'shots'
fs.mkdirSync(dir,{recursive:true})

async function run(mode){
  const high=mode==='high',low=mode==='low'
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
    args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  const errors=[]
  const page=await browser.newPage({viewport:low?{width:640,height:400}:{width:1120,height:700}})
  page.setDefaultTimeout(155000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('crash',()=>errors.push('crashed'))
  page.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push(m.text().slice(-1750))})
  page.on('requestfailed',r=>errors.push(r.url()))
  page.on('request',r=>{
    if(!r.url().startsWith('data:')&&new URL(r.url()).origin!==new URL(url).origin)errors.push(r.url())
  })
  await page.addInitScript(({key,high,low})=>{
    if(high||low)localStorage.setItem(key,JSON.stringify({wood:9,pending:8,quality:high?2:0,weather:0,time:high?2:1,
      owned:[0,1,4],axe:high?1:0,camp:{level:high?4:0}}))
    const gl=WebGL2RenderingContext.prototype
    const fence=gl.fenceSync,shader=gl.shaderSource
    window.audit={frames:0,programs:{}}
    gl.fenceSync=function(...a){window.audit.frames++;return fence.apply(this,a)}
    gl.shaderSource=function(ref,source){
      for(const [name,term] of Object.entries({water:'rainRing',leaves:'float sway=',soil:'float shore=',
        post:'textureLod(halo',probe:'#define CANOPY',ibl:'#define ENVMAP_TYPE_CUBE_UV',flame:'float tongues='})){
        if(source.includes(term))window.audit.programs[name]=true
      }
      return shader.call(this,ref,source)
    }
  },{key,high,low})
  const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const wait=async (n=2)=>{
    const before=await page.evaluate(()=>window.audit.frames)
    await page.waitForFunction(k=>window.audit.frames>=k,before+n,{polling:120})
  }
  const shot=async label=>{
    await wait()
    const info=await page.evaluate(()=>({...window.audit,cores:navigator.hardwareConcurrency,
      resolution:[document.querySelector('canvas').width,document.querySelector('canvas').height]}))
    await page.screenshot({path:path.join(dir,mode+'-'+label+'.jpg'),quality:95})
    console.log(new Date().toISOString(),mode,label,info)
    assert.deepEqual(errors,[])
  }
  const press=k=>page.keyboard.press(k)
  const phase=p=>page.waitForSelector('[data-do="cast"].'+p)
  const drag=async (dx,dy)=>{
    const {width:w,height:h}=page.viewportSize()
    await page.mouse.move(w*.5,h*.5)
    await page.mouse.down({button:'right'})
    await page.mouse.move(w*.5+dx,h*.5+dy)
    await page.mouse.up({button:'right'})
  }
  try{
    await page.goto(url,{waitUntil:'domcontentloaded'})
    await page.waitForSelector('.hp[aria-valuenow="6"]')
    const start=await saved()
    assert.ok(high?start.quality===2:low?start.quality===0:start.quality>0)
    if(high||low)assert.equal(start.wood,17)
    await shot('opening')
    const programs=await page.evaluate(()=>window.audit.programs)
    for(const code of ['water','leaves','soil'])assert.ok(programs[code],code)
    for(const code of ['post','probe','ibl'])assert.equal(!!programs[code],!low,code)
    assert.ok(await page.evaluate(()=>document.fonts.check('16px Jungle')))
    await drag(-152,-142)
    await page.waitForSelector('.hp',{state:'detached'})
    await shot('canopy')
    await drag(152,142)
    await page.waitForSelector('.hp[aria-valuenow="6"]')
    await press('Space')
    await page.waitForSelector('.hp[aria-valuenow="'+(high?4:5)+'"]')
    await page.keyboard.down('Space')
    try{await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).felled>0,key,{polling:80})}
    finally{await page.keyboard.up('Space')}
    await page.waitForFunction(k=>!JSON.parse(localStorage.getItem(k)).pending,key,{polling:100})
    const chopped=await saved()
    assert.ok(chopped.wood>=start.wood+8)
    console.log(mode,'chop',start.wood,chopped.wood,'pending',chopped.pending)
    await press('KeyF')
    await phase('ready')
    await shot('river')
    await drag(122,-58)
    await wait(1)
    await press('KeyX')
    await wait(1)
    await press('Space')
    await phase('bite')
    await page.keyboard.down('Space')
    try{
      await phase('reel')
      await phase('caught')
    }finally{await page.keyboard.up('Space')}
    const fish=(await saved()).camp.basket
    assert.equal(fish.reduce((a,b)=>a+b,0),1)
    console.log(mode,'catch',fish)
    await press('Escape')
    await page.waitForSelector('body:not(.visiting)')
    if(high){
      await press('KeyR')
      await page.waitForSelector('body.visiting')
      await shot('fire')
      await press('Space')
      await shot('lodge')
      await press('Escape')
      await page.waitForSelector('body:not(.visiting)')
      await press('KeyB')
      await page.click('[data-action=buy-4]')
      await press('Escape')
      assert.equal((await saved()).axe,4)
      await shot('gold')
    }else if(!low){
      await press('KeyV')
      assert.ok((await saved()).third)
      await shot('trail')
    }
    await wait(1)
    assert.deepEqual(errors,[])
    console.log('PASS',mode,'no console errors/warnings, exceptions, failed or external requests')
  }catch(e){
    console.error(mode,e,errors,await saved().catch(String))
    await page.screenshot({path:path.join(dir,mode+'-error.jpg'),quality:91}).catch(()=>{})
    throw e
  }finally{await browser.close()}
}
run(process.argv[2]||'default').catch(()=>{process.exitCode=1})
