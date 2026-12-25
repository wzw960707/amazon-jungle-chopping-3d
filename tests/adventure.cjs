// Run with Playwright installed in the test environment and a Vite preview.
// GAME_URL may also point at a local standalone file. Chromium needs WebGL 2.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const name=process.argv[2]||'desktop'
const phone=name==='phone'
const url=process.env.GAME_URL||'http://127.0.0.1:4180/'
const saveKey='amazon-forest-save-1'
async function play(){
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH,
    args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
  })
  try{
    const page=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1120,height:700},
      hasTouch:phone,isMobile:phone})
    const errors=[]
    page.on('console',m=>{
      if(['error','warning'].includes(m.type()))errors.push(m.text().slice(0,500))
    })
    page.on('pageerror',e=>errors.push(String(e)))
    page.on('requestfailed',r=>errors.push(r.url()))
    page.on('request',r=>{
      if(!r.url().startsWith('data:')&&new URL(r.url()).origin!==new URL(url).origin)errors.push(r.url())
    })
    page.setDefaultTimeout(95000)
    await page.addInitScript(key=>{
      // Count actual frame submissions, since the renderer can skip animation ticks.
      const fence=WebGL2RenderingContext.prototype.fenceSync
      window.sceneFrames=0
      WebGL2RenderingContext.prototype.fenceSync=function(...args){
        window.sceneFrames++
        return fence.apply(this,args)
      }
      if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({
        wood:196,pending:4,felled:8,owned:[0,1],axe:1,found:[0,4],quality:0,sound:true,
        camp:{level:2,gear:1,basket:[5,1,0,0,0],caught:[5,1,0,0,0],feathers:3,slots:1,
          residents:[{kind:0,last:Math.floor(Date.now()/1000)}]}
      }))
    },saveKey)
    const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),saveKey)
    const click=async sel=>{
      if(phone)await page.tap(sel)
      else await page.click(sel)
    }
    const hud=k=>click('[data-action="'+k+'"]')
    const camp=k=>click('[data-do="'+k+'"]')
    const shot=async label=>{
      if(!process.env.SHOTS)return
      const submitted=await page.evaluate(()=>window.sceneFrames)
      await page.waitForFunction(n=>window.sceneFrames>=n+3,submitted,{polling:200})
      await page.screenshot({path:path.join(process.env.SHOTS,label+'-'+name+'.jpg'),quality:93})
    }
    const use=i=>phone?hud('use-'+(i-1)):page.keyboard.press('Digit'+i)
    await page.goto(url)
    await page.waitForSelector('.hp')
    assert.equal(await page.evaluate(async()=>{await document.fonts.ready;return document.fonts.check('16px Jungle')}),true)
    assert.equal((await saved()).wood,200)
    assert.equal((await saved()).third,false)
    if(phone)await hud('third')
    else await page.keyboard.press('KeyV')
    assert.equal((await saved()).third,true)
    if(phone){
      await hud('settings')
      await click('#drawer [data-action="cinema"]')
      await hud('close')
    }else await page.keyboard.press('KeyL')
    await page.waitForSelector('body.wide')
    await shot('explorer')
    if(phone)await click('#strike')
    else await page.keyboard.press('Space')
    await page.waitForSelector('.hp[aria-valuenow="4"]')
    console.log(name,'legacy save, camera, cinema, axe OK')
    if(phone)await hud('captain')
    else await page.keyboard.press('KeyQ')
    await page.waitForSelector('[data-do="accept:0"]')
    await shot('captain')
    await camp('accept:0')
    await page.waitForSelector('#order')
    await use(1)
    const swept=await saved()
    assert.equal(swept.voyage.progress,3)
    assert.ok(swept.felled>=11)
    await use(3)
    assert.equal((await saved()).pending,0)
    assert.ok((await saved()).wood>=swept.wood+swept.pending)
    await click('#order')
    const before=await saved()
    await camp('claim')
    const after=await saved()
    assert.equal(after.wood,before.wood+24)
    assert.equal(after.voyage.stock[1],2)
    assert.equal(after.voyage.round,1)
    assert.equal(after.voyage.order,-1)
    console.log(name,'sweep, horn and bounty OK',after.wood)
    await camp('leave')
    await hud('supplies')
    // Count relative to the paused shop. A startled bird can drop a feather before it opens.
    const balance=await saved()
    await hud('exchange-0-wood')
    await hud('exchange-2-plume')
    await hud('exchange-1-fish')
    const shop=await saved()
    await hud('close')
    assert.equal(shop.wood,balance.wood-26)
    assert.deepEqual(shop.voyage.stock,[1,3,1,1])
    assert.equal(shop.camp.basket[0],4)
    assert.equal(shop.camp.feathers,balance.camp.feathers-1)
    await use(2)
    assert.equal((await saved()).voyage.bait,true)
    await click('#visit')
    await camp('house')
    await camp('build')
    assert.equal((await saved()).camp.level,3)
    await page.waitForSelector('body.sequence')
    await page.waitForSelector('body.sequence',{state:'detached'})
    await camp('fish')
    if(phone)await camp('cast')
    else await page.keyboard.press('Space')
    await page.waitForSelector('.bite',{state:'attached'})
    const session=await page.context().newCDPSession(page)
    if(phone){
      const b=await page.locator('[data-do=cast]').boundingBox()
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',
        touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]})
    }else await page.keyboard.down('Space')
    await page.waitForSelector('.reel')
    await page.waitForSelector('.caught')
    if(phone)await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    else await page.keyboard.up('Space')
    const fish=await saved()
    assert.ok(fish.camp.caught.slice(3).includes(1))
    assert.equal(fish.voyage.bait,false)
    console.log(name,'exchange, building, bait and rare catch OK',fish.camp.caught)
    await camp('fire')
    await camp('cook')
    assert.equal((await saved()).camp.meals,5)
    await shot('fire')
    for(let i=0;i<4;i++)await camp('angle')
    await camp('fireworks')
    assert.equal((await saved()).voyage.stock[3],0)
    await page.waitForSelector('body.sequence')
    await page.waitForSelector('body.sequence',{state:'detached'})
    await camp('leave')
    await page.reload()
    await page.waitForSelector('.hp')
    const last=await saved()
    assert.equal(last.third,true)
    assert.equal(last.cinema,true)
    assert.equal(last.time,0)
    assert.equal(last.camp.meals,5)
    assert.equal(last.camp.level,3)
    assert.deepEqual(last.voyage.stock,[1,2,1,0])
    assert.equal(last.pending,0)
    assert.deepEqual(errors,[])
    console.log('PASS',name,'campfire, fireworks, reload, no errors, warnings or external requests')
  }finally{await browser.close()}
}
play().catch(e=>{console.error(e);process.exitCode=1})
