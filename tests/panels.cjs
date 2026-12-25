// Measure the production DOM, font and CSS at breakpoints. The iframe reflows
// the same HUD without restarting WebGL or changing the parent game's viewport.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const url=process.env.GAME_URL||'http://127.0.0.1:4180/'
const sizes=[[320,568],[360,640],[375,667],[390,844],[430,932],[540,720],[568,320],[640,360],[667,375],[736,414],[812,375],[844,390],[915,412],[720,900],[768,1024],[780,580],[820,620],[900,600],[970,710],[1024,768],[1120,700],[1191,700],[1211,740],[1280,800],[1440,900],[1920,1080]]
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-gl=angle','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
  const errors=[]
  try{
    for(const touch of [true,false]){
      const p=await browser.newPage({viewport:{width:568,height:320},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
      p.setDefaultTimeout(120000)
      p.on('console',e=>{if(['warning','error'].includes(e.type()))errors.push(e.text())})
      p.on('pageerror',e=>errors.push(String(e)))
      p.on('requestfailed',r=>errors.push(r.url()))
      p.on('request',r=>{if(!r.url().startsWith('data:')&&new URL(r.url()).origin!==new URL(url).origin)errors.push(r.url())})
      await p.addInitScript(()=>localStorage.setItem('amazon-forest-save-1',JSON.stringify({
        wood:9876,quality:0,felled:476,found:[0,1,2,3,4,5,6],axe:5,owned:[0,1,2,3,4,5],
        voyage:{order:1,mode:true,stock:[12,12,28,10]},journal:{chapter:5,trees:[5,5,1,2,2,0]},
        camp:{level:7,basket:[30,11,16,17,54],feathers:124,slots:4,residents:[0,2,4,6].map(kind=>({kind,last:1}))}
      })))
      await p.goto(url)
      await p.waitForSelector('.hp')
      await p.waitForSelector('#yield')
      await p.waitForFunction(()=>document.fonts.size>0&&document.fonts.status==='loaded')
      if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'advanced-'+(touch?'phone':'desktop')+'.jpg')})
      const results=await p.evaluate(async sizes=>{
        const fr=document.createElement('iframe')
        fr.style='position:fixed;top:0;left:-3000px;border:0'
        document.body.append(fr)
        const doc=fr.contentDocument
        doc.open()
        doc.write('<!doctype html><html lang="zh-CN"><body></body></html>')
        doc.close()
        const css=doc.createElement('style')
        css.textContent=[...document.styleSheets].flatMap(s=>[...s.cssRules].map(r=>r.cssText)).join('\n')+'\n*{animation:none!important;transition:none!important}'
        doc.head.append(css)
        for(const f of document.fonts)doc.fonts.add(f)
        const problems={}
        function scan(label,list,scope=''){
          const node=scope?document.querySelector(scope):null
          doc.body.className=document.body.className
          doc.body.innerHTML=node?node.outerHTML:document.getElementById('app').outerHTML+document.getElementById('haven').outerHTML
          for(const [width,height] of sizes){
            fr.width=width;fr.height=height
            const report=(...names)=>(problems[label+' '+names.join(' ')]??=[]).push(width)
            const boxes=[]
            for(const name of list.split(' ')){
              const el=doc.querySelector(name),b=el?.getBoundingClientRect()
              if(!b?.width)continue
              if(b.left<-.5||b.top<-.5||b.bottom>height+.5||b.right>width+.5)report(name,'off')
              for(const [k,c] of boxes)if(Math.min(b.right,c.right)-Math.max(b.left,c.left)>.5&&Math.min(b.bottom,c.bottom)-Math.max(b.top,c.top)>.5)report(k,name)
              boxes.push([name,b])
            }
            for(const el of doc.querySelectorAll('.wallet,.purse b,#journey,#objective,#resources,#ledger:not([hidden]),#drawer,.item,button,.objective,.tenant,.specimen')){
              if(el.clientWidth&&el.scrollWidth>el.clientWidth+1)report('clip',el.id||el.dataset.do||el.dataset.action||el.className)
            }
          }
        }
        const click=selector=>document.querySelector(selector).click()
        const doCamp=a=>click('[data-do="'+a+'"]')
        const action=a=>click('[data-action="'+a+'"]')
        const frame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
        const forest='#modes nav .wallet #journey #order #meter #yield #visit #angling #tree #pouch #gear .actions #tips #strike #stick'
        scan('bounty',forest)
        for(const x of ['13%','87%']){
          const tree=document.getElementById('tree')
          const prev=tree.style.cssText
          tree.style.setProperty('--aim',x)
          scan('edge'+x,forest)
          tree.style.cssText=prev
        }
        action('frenzy')
        scan('fever',forest)
        for(const a of ['journal','atlas','medals','settings','climate','shop','supplies','help']){
          action(a)
          scan(a,'#drawer','#app')
          action('close')
        }
        action('captain')
        const bar='.exit .places #resources #campQuest'
        for(const a of ['captain','farm','house','fish']){
          doCamp(a)
          await frame()
          if(a==='fish'){
            scan('fish',bar+' [data-do=camera] [data-do=center] [data-do=bait] #quick>small [data-do=cast] [data-do=manage]')
            doCamp('manage')
          }
          scan(a+'Panel',bar+' #ledger','#haven')
        }
        doCamp('fire')
        await frame()
        scan('fire',bar+' #quick>small [data-do=cook] [data-do=fireworks] [data-do=angle]')
        fr.remove()
        return problems
      },sizes)
      console.log(touch?'touch':'mouse',JSON.stringify(results))
      if(Object.keys(results).length)errors.push('layout')
      await p.close()
    }
    assert.deepEqual(errors,[])
    console.log('PASS panels, 2 input profiles x '+sizes.length+' viewports')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
