const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:728,height:432}})
const errors=[]
page.on('pageerror',e=>errors.push(String(e))).on('console',e=>{if(e.type()==='error'||e.type()==='warning')errors.push(e.text().slice(0,700))})
await page.addInitScript(()=>{
 Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>4})
 const key='amazon-forest-save-1'
 if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({wood:9,pending:8,felled:1,owned:[0],quality:0,axe:0,sound:false,time:2,weather:1}))
})
page.on('request',r=>{if(!r.url().startsWith('data:')&&!r.url().startsWith('file:'))errors.push(r.url())})
page.setDefaultTimeout(90000)
await page.goto(require('node:url').pathToFileURL(process.argv[2]||'amazon-forest.html').href)
await page.waitForSelector('.hp');await page.evaluate(()=>document.fonts.ready);assert.equal(await page.evaluate(()=>document.fonts.check('16px Jungle')),true)
assert.equal(await page.innerText('#wood'),'17')
const check=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('amazon-forest-save-1')))
assert.equal((await check()).pending,0)
await page.keyboard.press('KeyB')
await page.click('[data-action=buy-1]')
await page.keyboard.press('Escape')
console.log('pending paid, steel upgrade balance', (await check()).wood)
assert.equal((await check()).wood,1)
await page.keyboard.press('Space')
await page.waitForSelector('[aria-valuenow="4"]')
await page.waitForTimeout(800)
await page.screenshot({path:require('node:path').join(process.env.SHOTS||'.','offline.jpg'),quality:93})
console.log('real WebGL direct path',await page.innerText('#tree'),await page.innerText('#gear'))
assert.deepEqual(errors,[])
console.log('DIRECT PASS')
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
