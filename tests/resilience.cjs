// Exercise a real context loss, audio output and storage errors on the production site.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const url=process.env.GAME_URL||'http://127.0.0.1:4180/'
const key='amazon-forest-save-1'
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  try{
    const p=await browser.newPage({viewport:{width:740,height:452}})
    p.setDefaultTimeout(160000)
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('requestfailed',r=>errors.push(r.url()))
    p.on('request',r=>{if(!r.url().startsWith('data:')&&new URL(r.url()).origin!==new URL(url).origin)errors.push(r.url())})
    p.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push(m.text().slice(0,300))})
    await p.addInitScript(k=>{
      if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({quality:1,weather:0,time:1,wood:12,found:[0,1,2,3,4,5,6],camp:{level:4,slots:1,residents:[{kind:0,last:1}]}}))
      const gl=WebGL2RenderingContext.prototype,submit=gl.fenceSync
      window.submits=[]
      gl.fenceSync=function(...a){window.submits.push(performance.now());return submit.apply(this,a)}
      const make=AudioContext.prototype.createDynamicsCompressor
      AudioContext.prototype.createDynamicsCompressor=function(){
        const master=make.call(this),meter=this.createAnalyser()
        master.connect(meter)
        const sample=new Float32Array(meter.fftSize)
        window.peak=0
        setInterval(()=>{
          meter.getFloatTimeDomainData(sample)
          for(const value of sample)window.peak=Math.max(window.peak,Math.abs(value))
        },40)
        return master
      }
    },key)
    const saved=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
    const next=async n=>{
      const want=await p.evaluate(n=>window.submits.length+n,n)
      await p.waitForFunction(k=>window.submits.length>=k,want,{polling:120})
    }
    const act=a=>p.click('[data-action="'+a+'"]')
    const camp=a=>p.click('[data-do="'+a+'"]')
    const shot=async name=>{
      if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,name+'.jpg'),quality:92})
    }
    await p.goto(url)
    await p.waitForSelector('.hp')
    await next(2)
    await p.keyboard.press('Space')
    await p.waitForSelector('.hp[aria-valuenow="5"]')
    await p.waitForFunction(()=>window.peak>.001)
    const loud=await p.evaluate(()=>window.peak)
    await p.keyboard.press('KeyM')
    await p.waitForTimeout(1000)
    await p.evaluate(()=>window.peak=0)
    await p.waitForTimeout(500)
    const silent=await p.evaluate(()=>window.peak)
    assert.ok(silent<.0001)
    console.log('Audio output peak',loud,'muted peak',silent)
    await act('settings')
    await p.click('#drawer [data-action=flashes]')
    await act('time-3')
    for(const i of [1,2,4,5,3]){
      await act('weather-'+i)
      assert.equal((await saved()).weather,i)
    }
    await shot('settings')
    await act('close')
    await next(4)
    await shot('storm')
    await p.evaluate(()=>{
      const gl=document.querySelector('canvas').getContext('webgl2')
      window.loss=gl.getExtension('WEBGL_lose_context')
      window.loss.loseContext()
    })
    await p.waitForSelector('body.recovering')
    await p.waitForTimeout(500)
    await p.evaluate(()=>window.loss.restoreContext())
    await p.waitForSelector('body:not(.recovering)')
    await next(3)
    await shot('restored')
    await p.keyboard.press('Space')
    await p.waitForFunction(()=>Number(document.querySelector('.hp')?.getAttribute('aria-valuenow'))<5)
    console.log('Restored WebGL with live HP after prior hit, weather 3, night, no flashing')
    await act('settings')
    await act('quality-0')
    await act('close')
    await next(2)
    assert.equal((await saved()).quality,0)
    await p.keyboard.press('KeyC')
    await camp('farm')
    await camp('harvest')
    assert.equal((await saved()).journal.cycles,90)
    await camp('pet:0')
    const reward=(await saved()).wood
    await camp('manage')
    await camp('release:0')
    await camp('place:0')
    await camp('pet:0')
    assert.equal((await saved()).wood,reward)
    const submitted=await p.evaluate(()=>window.submits)
    console.log('WebGL submissions',submitted.length,'elapsed seconds',((submitted.at(-1)-submitted[0])/1000).toFixed(2),'including pauses and context loss')
    await camp('leave')
    // Simulate a newer save arriving from a sibling page, then a stale write.
    const newer=await saved()
    newer.wood+=777
    newer.quality=0
    await p.evaluate(([k,d])=>localStorage.setItem(k,JSON.stringify(d)),[key,newer])
    await p.keyboard.press('KeyM')
    await act('settings')
    assert.match(await p.innerText('.saveStatus'),/其他页面/)
    assert.deepEqual(await saved(),newer)
    await p.reload({waitUntil:'domcontentloaded'})
    await p.waitForSelector('.hp')
    assert.equal((await saved()).wood,newer.wood)
    await p.evaluate(()=>{Storage.prototype.setItem=()=>{throw new DOMException('full','QuotaExceededError')}})
    await p.keyboard.press('KeyV')
    await act('settings')
    assert.match(await p.innerText('.saveStatus'),/存储不可用/)
    assert.deepEqual(errors,[])
    console.log('PASS cooldown, offline cap, stale and blocked storage, audio, climate, live context restore. No errors, warnings or non-local requests.')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
