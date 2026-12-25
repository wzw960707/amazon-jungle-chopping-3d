import { Game } from './game/game'
import { Hud } from './ui/hud'
import font from './ui/jungle.woff2?inline'

const face=new FontFace('Jungle','url('+font+')')
face.load().then(f=>document.fonts.add(f)).catch(()=>console.warn('中文字体加载失败，已使用系统字体'))
const game=new Game()
new Hud(game)
requestAnimationFrame(game.frame)
