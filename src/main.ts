import { Game } from './game/game'
import { Hud } from './ui/hud'
import font from './ui/jungle.woff2?inline'
import './ui/journal.css'

const face=new FontFace('Jungle','url('+font+')')
face.load().then(f=>document.fonts.add(f)).catch(()=>console.warn('中文字体加载失败，已使用系统字体'))
const arrival=document.getElementById('arrival')!
try{
  const game=new Game()
  new Hud(game)
  requestAnimationFrame(ms=>{
    game.frame(ms)
    arrival.classList.add('depart')
    setTimeout(()=>arrival.remove(),650)
  })
}catch(error){
  arrival.querySelector('small')!.textContent='无法启动雨林，请确认浏览器支持 WebGL 2 后刷新'
  throw error
}
