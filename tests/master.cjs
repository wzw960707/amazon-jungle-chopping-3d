// Verify an advanced save in the balanced renderer. No time or draw hooks.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const url=process.env.GAME_URL||'http://127.0.0.1:4180/'
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
    args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  try{
    const page=await browser.newPage({viewport:{width:880,height:560},reducedMotion:'reduce'})
    page.setDefaultTimeout(160000)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('requestfailed',r=>errors.push(r.url()))
    page.on('request',r=>{if(!r.url().startsWith('data:')&&new URL(r.url()).origin!==new URL(url).origin)errors.push(r.url())})
    page.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push(m.text().slice(0,400))})
    const key='amazon-forest-save-1'
    await page.addInitScript(key=>{
      if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({
        wood:80,quality:1,felled:59,golden:4,critical:20,time:2,camp:{level:8,caught:[2,4,6,8,5],gear:2},
        journal:{chapter:6,master:0,start:[4,45],trees:[19,9,9,7,11,4]}
      }))
    },key)
    const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
    await page.goto(url,{waitUntil:'domcontentloaded'})
    await page.waitForSelector('.hp')
    await page.waitForSelector('#journey.payday')
    await page.keyboard.press('KeyG')
    await page.waitForSelector('.claim')
    assert.match(await page.innerText('#drawer'),/铁木船队/)
    if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,'master.jpg'),quality:95})
    await page.click('.claim')
    const d=await saved()
    assert.equal(d.journal.master,1)
    assert.equal(d.shake,false)
    assert.equal(d.quality,1)
    assert.equal(d.wood,0)
    assert.equal(d.voyage.stock[1],3)
    await page.reload({waitUntil:'domcontentloaded'})
    await page.waitForSelector('.hp')
    await page.click('#journey')
    await page.waitForSelector('.bookTabs')
    assert.equal(await page.locator('.claim').count(),0)
    assert.match(await page.innerText('#drawer'),/月下鱼市/)
    await page.click('[data-action="medals"]')
    assert.match(await page.innerText('.summary'),/100/)
    assert.deepEqual(errors,[])
    console.log('PASS balanced, reduced motion, master voyage 80 wood paid, 100 reputation, next contract after reload, no errors/warnings or external requests')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
