// Run against npm run preview -- --port 4180 with Playwright in NODE_PATH.
// Optional second argument selects shore, look, slide, first or third for a short isolated run.
// No game hooks, clock changes or bypassed rendering. Only observe submitted frames.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const phone=process.argv[2]==='phone'
const name=phone?'phone':'desktop'
const test=process.argv[3]||'all'
assert.ok(['look','shore','slide','first','third','all'].includes(test))
const url=process.env.GAME_URL||'http://127.0.0.1:4180/'
const key='amazon-forest-save-1'
const viewport=phone?{width:390,height:844}:{width:1120,height:700}
const sum=values=>values.reduce((x,y)=>x+y,0)
async function play(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
    args:['--window-size='+viewport.width+','+viewport.height,'--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  const errors=[]
  const page=await browser.newPage({viewport,isMobile:phone,hasTouch:phone})
  page.setDefaultTimeout(75000)
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('crash',()=>errors.push('crash'))
  page.on('console',m=>{if(['error','warning'].includes(m.type()))errors.push(m.text().slice(0,400))})
  page.on('requestfailed',r=>errors.push(r.url()))
  page.on('request',r=>{
    if(!r.url().startsWith('data:')&&new URL(r.url()).origin!==new URL(url).origin)errors.push(r.url())
  })
  await page.addInitScript(key=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({quality:0}))
    const fence=WebGL2RenderingContext.prototype.fenceSync
    window.framesDrawn=0
    WebGL2RenderingContext.prototype.fenceSync=function(...args){
      window.framesDrawn++
      return fence.apply(this,args)
    }
  },key)
  if(test==='look')await page.addInitScript(()=>{
    // Track the actual WebGL camera direction, skipping the screen and axe passes.
    const gl=WebGL2RenderingContext.prototype
    const location=gl.getUniformLocation,upload=gl.uniformMatrix4fv,views=new WeakSet()
    // The horizontal river plane is translated but never rotated in world space.
    const shader=gl.shaderSource,attach=gl.attachShader,water=new WeakSet()
    gl.shaderSource=function(ref,src){
      if(src.includes('uniform sampler2D bank'))water.add(ref)
      return shader.call(this,ref,src)
    }
    gl.attachShader=function(program,ref){
      if(water.has(ref))water.add(program)
      return attach.call(this,program,ref)
    }
    gl.getUniformLocation=function(program,name){
      const ref=location.call(this,program,name)
      if(ref&&water.has(program)&&name==='modelViewMatrix')views.add(ref)
      return ref
    }
    gl.uniformMatrix4fv=function(ref,transpose,m,...rest){
      if(views.has(ref))window.look=[m[2],m[6],m[10]]
      return upload.call(this,ref,transpose,m,...rest)
    }
  })
  const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const frames=async(n=1)=>{
    const start=await page.evaluate(()=>window.framesDrawn)
    await page.waitForFunction(want=>window.framesDrawn>=want,start+n,{polling:100})
  }
  const shot=async(label)=>{
    if(!process.env.SHOTS)return
    await page.screenshot({path:path.join(process.env.SHOTS,label+'-'+name+'.jpg'),quality:92})
  }
  const button=k=>'[data-do="'+k+'"]'
  const point=async sel=>{
    const box=await page.locator(sel).boundingBox()
    assert.ok(box,sel+' missing')
    return [box.x+box.width/2,box.y+box.height/2]
  }
  const tap=(x,y)=>phone?page.touchscreen.tap(x,y):page.mouse.click(x,y)
  const click=async sel=>{
    await page.waitForSelector(sel)
    await tap(...await point(sel))
  }
  const camp=k=>click(button(k))
  const water=()=>tap(viewport.width*.49,viewport.height*.47)
  const press=k=>page.keyboard.press(k)
  const session=await page.context().newCDPSession(page)
  const touch=(type,x,y)=>session.send('Input.dispatchTouchEvent',{type,
    touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]})
  const move=async (sign,until)=>{
    if(phone){
      const [x,y]=await point('#stick')
      await touch('touchStart',x,y)
      await touch('touchMove',x+sign*30,y)
    }else await page.keyboard.down(sign>0?'KeyD':'KeyA')
    try{await page.waitForFunction(until,null,{polling:50})}
    finally{
      if(phone)await touch('touchEnd')
      else await page.keyboard.up(sign>0?'KeyD':'KeyA')
    }
  }
  const atBank=()=>document.querySelector('#visit').textContent.includes('河岸钓鱼')
  const inland=()=>!document.querySelector('#visit').textContent.includes('河岸钓鱼')
  const hp=n=>page.waitForSelector('.hp[aria-valuenow="'+n+'"]')
  const phase=p=>page.waitForSelector(button('cast')+'.'+p)
  const nextCast=()=>page.waitForSelector('.caught[aria-disabled=false]')
  async function reel(mode){
    const [x,y]=mode==='water'?[viewport.width*.5,viewport.height*.47]:await point(button('cast'))
    if(mode==='taps'){
      await camp('cast')
      await phase('reel')
      for(let i=0;i<16&&await page.isVisible('.reel[data-do=cast]');i++){
        await page.waitForTimeout(140)
        await tap(x,y)
      }
    }else{
      if(mode==='key')await page.keyboard.down('Space')
      else if(phone)await touch('touchStart',x,y)
      else{await page.mouse.move(x,y);await page.mouse.down()}
      try{
        await phase('reel')
        assert.ok(await page.isVisible('#tension.reeling'))
        if(mode==='water')await shot('reel')
        await phase('caught')
      }finally{
        if(mode==='key')await page.keyboard.up('Space')
        else if(phone)await touch('touchEnd')
        else await page.mouse.up()
      }
    }
    console.log(name,'reel',mode)
  }
  async function checkFish(total){
    await phase('caught')
    const c=(await save()).camp
    assert.equal(sum(c.basket),total)
    assert.equal(sum(c.caught),total)
    assert.ok((await page.innerText('#quick small')).includes('已入篓'))
    console.log(name,'fish',c.basket,'frames',await page.evaluate(()=>framesDrawn))
  }
  async function look(){
    const x=Math.round(viewport.width*.53),y=Math.round(viewport.height*.48)
    const drag=async (dx,dy,button='left')=>{
      if(phone){
        await touch('touchStart',x,y)
        await touch('touchMove',x+dx,y+dy)
        await touch('touchEnd')
      }else{
        await page.mouse.move(x,y)
        await page.mouse.down({button})
        await page.mouse.move(x+dx,y+dy)
        await page.mouse.up({button})
      }
    }
    const direction=async()=>{
      await frames(2)
      const d=await page.evaluate(()=>window.look)
      assert.ok(d,'missing view matrix')
      return d
    }
    const diff=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
    const before=await direction()
    console.log('initial heading',before)
    await drag(103,-50,'right')
    await page.waitForSelector('.hp',{state:'detached'})
    assert.ok(diff(before,await direction())>.35)
    await drag(-103,50)
    await hp(6)
    assert.ok(diff(before,await direction())<.02)
    if(!phone){
      console.log('left and right drag passed')
      // Also release the browser if the test runner loses focus mid-check.
      await page.evaluate(()=>document.addEventListener('pointerlockchange',()=>{
        if(document.pointerLockElement)setTimeout(()=>{
          if(document.pointerLockElement)document.exitPointerLock()
        },8000)
      },{once:true}))
      await page.mouse.click(1,1,{button:'right'})
      await page.waitForSelector('body.look-locked',{state:'attached'})
      assert.ok(await page.evaluate(()=>document.pointerLockElement===document.querySelector('canvas')))
      // Headless shell recenters every absolute CDP mouse move. Keep the actual
      // browser lock and supply a relative DOM delta for the camera check.
      await page.evaluate(()=>{
        document.querySelector('canvas').dispatchEvent(new MouseEvent('mousemove',{
          bubbles:true,movementX:149,movementY:32
        }))
      })
      await page.waitForSelector('.hp',{state:'detached',timeout:10000})
      await press('Escape')
      await page.waitForSelector('body:not(.look-locked)',{state:'attached'})
      const turned=await direction()
      console.log('locked mouse turn',turned)
      assert.ok(diff(before,turned)>.1)
      await page.reload({waitUntil:'domcontentloaded'})
      await hp(6)
      await page.keyboard.down('ArrowRight')
      await page.waitForSelector('.hp',{state:'detached'})
      await page.keyboard.up('ArrowRight')
      console.log('Pointer Lock, mousemove, Escape, hold arrow OK')
      await page.reload({waitUntil:'domcontentloaded'})
      await hp(6)
    }else{
      const [sx,sy]=await point('#stick')
      const two=(type,stick,look)=>session.send('Input.dispatchTouchEvent',{type,
        touchPoints:[{x:sx+stick,y:sy,id:1},{x:x+look,y,id:2}]})
      await two('touchStart',0,0)
      await two('touchMove',32,92)
      await page.waitForFunction(inland)
      await touch('touchEnd')
      assert.ok(diff(before,await direction())>.25)
      console.log('two fingers, simultaneous joystick and orbit OK')
      await page.reload({waitUntil:'domcontentloaded'})
      await hp(6)
    }
    await click('#view')
    const third=await direction()
    await drag(100,-58)
    assert.ok(diff(third,await direction())>.32)
    await drag(-100,58)
    await hp(6)
    const trail=await direction()
    await press('KeyF')
    await phase('ready')
    for(let i=0;i<2;i++){
      const base=await direction()
      await drag(-86,60)
      const moved=await direction()
      assert.ok(diff(base,moved)>.32)
      assert.ok(diff(moved,await direction())<.02)
      await camp('center')
      const restored=await direction()
      console.log('camp headings',i,base,moved,restored)
      assert.ok(diff(base,restored)<.02)
      if(!phone){
        await press('ArrowUp')
        assert.ok(diff(base,await direction())>.03)
        await press('KeyX')
      }
      await phase('ready')
      await camp('camera')
    }
    await camp('leave')
    await hp(6)
    assert.ok(diff(trail,await direction())<.04)
    console.log(name,'first and third person, fishing rotation and heading restored OK')
  }
  async function slide(){
    const x=viewport.width/2,y=viewport.height/2
    if(phone){
      await touch('touchStart',x,y)
      await touch('touchMove',x+139,y)
    }else{
      await page.mouse.move(x,y)
      await page.mouse.down()
      await page.mouse.move(x+139,y)
    }
    await page.waitForSelector('.hp',{state:'detached'})
    if(phone){
      await touch('touchMove',x,y)
      await touch('touchEnd')
    }else{
      await page.mouse.move(x,y)
      await page.mouse.up()
    }
    await frames(2)
    await hp(6)
    if(phone){
      const [sx,sy]=await point('#stick')
      await touch('touchStart',sx,sy)
      await touch('touchMove',sx,sy-32)
    }else await page.keyboard.down('KeyW')
    // This prompt is beyond the near edge of the first trunk's collision disk.
    try{await page.waitForFunction(()=>document.querySelector('#visit').textContent.includes('返回营地'))}
    finally{
      if(phone)await touch('touchEnd')
      else await page.keyboard.up('KeyW')
    }
    if(phone)await click('#strike')
    else await press('Space')
    await page.waitForFunction(()=>{
      const hp=document.querySelector('.hp')
      return hp&&Number(hp.ariaValueNow)<Number(hp.ariaValueMax)
    })
    console.log(name,'drag without swinging, slide around trunk, reacquire and hit OK')
  }
  async function fishing(){
    assert.equal((await save()).camp.level,0)
    await move(1,inland)
    await move(-1,atBank)
    console.log(name,'walked to bank',await page.innerText('#visit'))
    if(phone)await click('#visit')
    else await press('KeyE')
    await phase('ready')
    await frames(2)
    if(phone)await camp('cast')
    else await water()
    await phase('wait')
    await water() // accidental early tap
    await phase('bite')
    await page.waitForSelector('#biteCue')
    assert.ok(await page.isVisible('#tension'))
    if(!phone){
      await camp('manage')
      await page.waitForSelector('#ledger')
      await page.waitForTimeout(5100)
      await camp('hide')
      await phase('bite')
    }
    await reel('water')
    await checkFish(1)
    await frames()
    await shot('landed')
    await camp('manage')
    assert.match(await page.innerText('#ledger'),/鱼篓 1 条/)
    await camp('hide')
    await nextCast()
    if(phone)await water()
    else await press('Space')
    await phase('bite')
    await reel(phone?'button':'key')
    await checkFish(2)
    await nextCast()
    await camp('cast')
    await phase('bite')
    await phase('miss')
    assert.equal(sum((await save()).camp.basket),2)
    console.log(name,'timeout without payout, retry')
    await camp('cast')
    await phase('bite')
    await reel('taps')
    await checkFish(3)
    if(phone)await camp('leave')
    else await press('Escape')
    await page.waitForSelector('body:not(.visiting)')
    if(phone)await click('#visit')
    else await press('KeyF')
    await phase('ready')
    await camp('cast')
    await phase('wait')
    if(phone){
      await camp('leave')
      await page.waitForSelector('body:not(.visiting)')
      await move(1,inland)
    }else await move(1,inland)
    await page.waitForSelector('body:not(.visiting)')
    if(phone)await click('#strike')
    else await press('Space')
    await hp(5)
    assert.equal(sum((await save()).camp.basket),3)
    console.log(name,'cancel, movement, chopping OK')
  }
  async function chop(third){
    if(test==='all')await page.reload({waitUntil:'domcontentloaded'})
    await hp(6)
    if(third){
      if(phone)await click('#view')
      else await press('KeyV')
    }
    const start=await save()
    assert.equal(start.third,third)
    assert.equal(sum(start.camp.basket),test==='all'?3:0)
    await frames(2)
    const [x,y]=await point('#sight')
    const bark=y+viewport.height*.078
    if(phone){
      await touch('touchStart',x,bark)
      await touch('touchMove',x+12,bark)
      await touch('touchEnd')
    }else await tap(x,bark)
    await hp(5)
    await frames()
    await shot(third?'third-knot':'first-knot')
    const mark=await point('#sight.weak')
    assert.equal(await page.evaluate(([x,y])=>document.elementFromPoint(x,y).tagName,mark),'CANVAS')
    await tap(...mark)
    await hp(3)
    assert.equal((await save()).critical,start.critical+1)
    if(phone)await touch('touchStart',...await point('#strike'))
    else if(third)await page.keyboard.down('Space')
    else{
      await page.mouse.move(...await point('#sight'))
      await page.mouse.down()
    }
    try{
      await page.waitForFunction(({key,n})=>JSON.parse(localStorage.getItem(key)).felled>=n,
        {key,n:start.felled+3},{polling:80,timeout:130000})
    }finally{
      if(phone)await touch('touchEnd')
      else if(third)await page.keyboard.up('Space')
      else await page.mouse.up()
    }
    const falling=await save()
    await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).pending===0,key,{polling:100})
    const end=await save()
    assert.ok(end.wood>=falling.wood+falling.pending)
    assert.ok(end.wood-start.wood>=8+5*(end.felled-start.felled-1))
    console.log(name,third?'third':'first','HP 6 → 5 → 3, felled',end.felled-start.felled,
      'wood +',end.wood-start.wood,'pending',end.pending,'frames',await page.evaluate(()=>framesDrawn))
  }
  try{
    await page.goto(url)
    await hp(6)
    await frames()
    if(test==='look')await look()
    if(test==='slide')await slide()
    if(test==='all'||test==='shore')await fishing()
    if(test==='all'||test==='first')await chop(false)
    if(test==='all'||test==='third')await chop(true)
    assert.deepEqual(errors,[])
    console.log('PASS',name,'zero warnings, errors, page exceptions, failed or external requests')
  }catch(e){
    console.error(name,'failed',e,'errors',errors)
    await page.evaluate(()=>document.exitPointerLock()).catch(()=>{})
    console.error('state',await save().catch(String),await page.locator('body').innerText({timeout:3000}).catch(String))
    await shot('failure').catch(console.error)
    throw e
  }finally{await browser.close()}
}
play().catch(e=>{console.error(e);process.exitCode=1})
