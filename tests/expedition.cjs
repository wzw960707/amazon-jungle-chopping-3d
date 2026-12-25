// New save, real inputs, real frame submissions and wall-clock production.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const mode=process.argv[2]||'desktop',phone=mode==='phone'
const url=process.env.GAME_URL||'http://127.0.0.1:4180/'
const key='amazon-forest-save-1'
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
    args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:phone?{width:390,height:844}:process.argv[3]==='full'?{width:704,height:440}:{width:1120,height:700},hasTouch:phone,isMobile:phone})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('crash',()=>errors.push('crash'))
  page.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push(m.text().slice(0,350))})
  page.on('requestfailed',r=>errors.push(r.url()))
  page.on('request',r=>{
    if(!r.url().startsWith('data:')&&new URL(r.url()).origin!==new URL(url).origin)errors.push(r.url())
  })
  page.setDefaultTimeout(90000)
  await page.addInitScript(key=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({quality:0}))
    window.framesDrawn=0
    const gl=WebGL2RenderingContext.prototype,submit=gl.fenceSync
    gl.fenceSync=function(...args){window.framesDrawn++;return submit.apply(this,args)}
  },key)
  const cdp=await page.context().newCDPSession(page)
  const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const wait=s=>page.waitForSelector(s)
  const click=s=>phone?page.tap(s):page.click(s)
  const act=a=>click('#drawer [data-action="'+a+'"]')
  const camp=a=>click('[data-do="'+a+'"]')
  async function hold(s,until){
    const b=await page.locator(s).boundingBox()
    if(phone)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:b.x+b.width/2,y:b.y+b.height/2}]})
    else await page.keyboard.down('Space')
    try{await until()}
    finally{
      if(phone)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      else await page.keyboard.up('Space')
    }
  }
  const screenshot=async name=>{
    await page.waitForTimeout(240)
    assert.ok(await page.evaluate(()=>[...document.querySelectorAll('#drawer,#ledger')].every(e=>e.scrollWidth<=e.clientWidth+1)),'drawer overflow')
    if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,name+'-'+mode+'.jpg'),quality:93})
    assert.deepEqual(errors,[])
  }
  try{
    await page.goto(url,{waitUntil:'domcontentloaded'})
    await wait('.hp')
    await page.waitForSelector('#arrival',{state:'detached'})
    await screenshot('trailhead')
    await click('#journey')
    await screenshot('journey')
    await act('chapter-4')
    assert.match(await page.innerText('.postcard'),/黄金航线/)
    await act('atlas')
    for(let i=0;i<5;i++){
      await act('group-'+i)
      assert.equal(await page.locator('.specimen').count(),[6,5,7,9,8][i])
    }
    await act('medals')
    assert.equal(await page.locator('.trophies article').count(),12)
    await act('close')
    await hold('#strike',()=>page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).felled>=1,key))
    await page.waitForFunction(k=>!JSON.parse(localStorage.getItem(k)).pending,key)
    assert.ok((await saved()).journal.trees[0])
    await click('#journey')
    await act('go-house')
    await camp('build')
    await wait('#campQuest.payday')
    await camp('journal')
    await act('claim')
    assert.equal((await saved()).journal.chapter,1)
    assert.ok((await saved()).wood>=16)
    console.log(mode,'chapter 1 dock, guide, 35 entries, 12 medals, claim OK')
    await camp('journal')
    await act('go-shop')
    await act('buy-1')
    await act('close')
    await camp('fish')
    await camp('bait')
    for(let i=0;i<2;i++){
      if(i)await wait('.caught[aria-disabled=false]')
      await camp('cast')
      await wait('.bite[data-do=cast]')
      if(!i){
        await camp('journal')
        await screenshot('river-book')
        await act('close')
      }
      await hold('[data-do=cast]',()=>wait('.caught[data-do=cast]'))
    }
    await wait('#campQuest.payday')
    await camp('journal')
    await act('claim')
    assert.equal((await saved()).journal.chapter,2)
    console.log(mode,'chapter 2 gear, pause at bite, two catches and claim OK')
    await camp('captain')
    await camp('accept:0')
    await click('#pouch [data-action=use-0]')
    await click('#pouch [data-action=use-2]')
    await click('#order.complete')
    await camp('claim')
    await camp('house')
    await camp('build')
    await camp('farm')
    await camp('expand')
    const c=(await saved()).camp
    await camp('place:'+(4+c.basket.findIndex(n=>n>0)))
    await camp('feed:0')
    await camp('manage')
    await screenshot('partner')
    await page.waitForFunction(()=>document.querySelector('[data-do=harvest]')?.textContent.startsWith('收取 '))
    await camp('harvest')
    await wait('#campQuest.payday')
    await camp('journal')
    await act('claim')
    assert.equal((await saved()).journal.chapter,3)
    await page.reload({waitUntil:'domcontentloaded'})
    await wait('.hp')
    const state=await saved()
    assert.equal(state.journal.chapter,3)
    assert.ok(state.journal.cycles>=1)
    assert.equal(state.pending,0)
    await click('#journey')
    await act('atlas')
    await screenshot('timber')
    await act('go-tree3')
    await wait('.hp[aria-valuemax="16"][aria-valuenow="14"]')
    assert.ok(await page.evaluate(()=>window.framesDrawn>0))
    assert.deepEqual(errors,[])
    console.log('PASS',mode,'chapter 3 bounty, farm production, reload and tracking. No errors, warnings or external requests')
    if(process.argv[3]==='full'){
      const keypress=k=>page.keyboard.press(k)
      const total=a=>a.reduce((x,y)=>x+y,0)
      const checkpoint=async label=>{
        const s=await saved()
        if(process.env.SHOTS)require('node:fs').writeFileSync(path.join(process.env.SHOTS,'new-save-'+s.journal.chapter+'.json'),JSON.stringify(s))
        console.log(new Date().toISOString(),label,JSON.stringify({chapter:s.journal.chapter,wood:s.wood,level:s.camp.level,
          trees:s.journal.trees,caught:s.camp.caught,basket:total(s.camp.basket),feathers:s.camp.feathers,
          cycles:s.journal.cycles,round:s.voyage.round,planted:s.camp.residents.map(r=>r.kind)}))
        assert.deepEqual(errors,[])
      }
      const cutUntil=async condition=>{
        await page.keyboard.down('Space')
        try{await page.waitForFunction(condition,key,{timeout:480000,polling:120})}
        finally{await page.keyboard.up('Space')}
        await page.waitForFunction(k=>!JSON.parse(localStorage.getItem(k)).pending,key)
      }
      const catchOne=async(early=false)=>{
        await wait('[data-do=cast][aria-disabled=false]')
        const before=total((await saved()).camp.caught)
        await keypress('Space')
        await wait('.bite[data-do=cast]')
        await page.keyboard.down('Space')
        try{await wait((early?'.lift':'.caught')+'[data-do=cast]')}
        finally{await page.keyboard.up('Space')}
        assert.equal(total((await saved()).camp.caught),before+1)
      }
      const build=async n=>{
        await keypress('KeyC')
        const button=page.locator('#ledger [data-do=build]')
        if(await button.isDisabled())assert.match(await button.textContent(),/木料正在就位/)
        await button.click()
        assert.equal((await saved()).camp.level,n)
      }
      const claim=async n=>{
        await wait('#campQuest.payday')
        await camp('journal')
        await act('claim')
        assert.equal((await saved()).journal.chapter,n)
        await checkpoint('claimed '+n)
      }
      await checkpoint('chapter 3 reload')
      await click('#pouch [data-action=use-0]')
      await cutUntil(k=>JSON.parse(localStorage.getItem(k)).wood>=300)
      await keypress('KeyB')
      await act('buy-5')
      await act('close')
      await click('#frenzy')
      await cutUntil(k=>{
        const d=JSON.parse(localStorage.getItem(k))
        return d.felled>=45&&d.wood>=630
      })
      await checkpoint('timber run')
      for(let i=0;i<6;i++){
        if((await saved()).journal.trees[i])continue
        await click('#journey')
        await act('atlas')
        await act('go-tree'+i)
        await wait('.hp')
        await cutUntil(k=>JSON.parse(localStorage.getItem(k)).journal.trees.every(Boolean))
      }
      await keypress('KeyC')
      await camp('farm')
      await camp('expand')
      const found=(await saved()).found
      const friend=[4,0,5,1].findIndex(i=>found.includes(i))
      assert.ok(friend>=0)
      await camp('place:'+friend)
      assert.match(await page.innerText('#ledger'),/共生 · 生效中/)
      for(const i of [0,1,0,1]){
        await camp('feed:'+i)
        await camp('manage')
      }
      await screenshot('mixed')
      await camp('fish')
      await camp('manage')
      await camp('gear')
      await camp('gear')
      assert.equal((await saved()).camp.gear,2)
      for(const order of [4,5]){
        await keypress('KeyQ')
        await camp('accept:'+order)
        await wait('.ready[data-do=cast]')
        await camp('bait')
        assert.equal((await saved()).voyage.bait,true)
        await catchOne(true)
        await keypress('KeyQ')
        assert.equal((await saved()).voyage.progress,1)
        await camp('claim')
        await checkpoint('rare contract '+order+' paid, left on lift')
      }
      await build(3)
      await keypress('KeyR')
      await camp('cook')
      assert.equal((await saved()).journal.cooked,1)
      await claim(4)
      await keypress('KeyF')
      for(let i=1;i<=45;i++){
        await catchOne()
        const c=(await saved()).camp
        if(i%4===0)await checkpoint('fishing '+i)
        if(total(c.basket)>=14&&c.caught.filter(Boolean).length>=4)break
      }
      await camp('farm')
      await camp('harvest')
      await checkpoint('harvest')
      let c=(await saved()).camp
      if(c.feathers<10){
        await page.waitForFunction(()=>document.querySelector('[data-do=harvest]').textContent.includes('彩羽'))
        await camp('harvest')
        c=(await saved()).camp
      }
      assert.ok(c.feathers>=10)
      for(let level=4;level<=8;level++){
        // Try the next tier immediately, even while the reward plaque is up.
        await build(level)
        if(level===5)await claim(5)
      }
      await claim(6)
      await page.reload({waitUntil:'domcontentloaded'})
      await wait('.hp')
      await click('#journey')
      assert.match(await page.innerText('#drawer'),/铁木船队/)
      await screenshot('full-master')
      assert.equal((await saved()).journal.master,0)
      await checkpoint('PASS full fresh save through all six chapters, master unlocked and reloaded')
    }
  }catch(e){
    console.error(e,errors,await saved().catch(String))
    console.error((await page.locator('body').innerText().catch(String)).slice(-500))
    await screenshot('failed-expedition').catch(()=>{})
    throw e
  }finally{await browser.close()}
}
run().catch(()=>{process.exitCode=1})
