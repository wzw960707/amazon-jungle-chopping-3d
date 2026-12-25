# 亚马逊丛林砍树 3D · 全部任务已完成

## 当前总目标与验收标准
在 /wzw/kanshu 交付可无限游玩的纯前端丛林砍树游戏，具备本地 3D 场景、砍伐反馈与音效、自然再生、双模式、工具升级、天气时段切换及响应式操作界面，类型检查、生产构建和浏览器实测通过。以上目标已完成。

## 技术选型与里程碑
Vite 7.3.8 + TypeScript 5.9.3 + Three.js 0.180.0，WebGL 2 渲染。模型、纹理、光效与粒子均由程序生成，非音乐声音由 Web Audio API 合成，中文字体为本地 Noto Sans SC 游戏字集。运行期间无需第三方服务。

- [x] 0. 检查空目录，创建 HANDOFF.md。
- [x] 1. 初始化工程、模块目录、游戏数据、共享几何与存档。
- [x] 2. 完成五种树木、地形、植被、光照、天气与生态。
- [x] 3. 实现移动、挥斧、命中反馈、倒树、收集、再生、双模式和声音。
- [x] 4. 接入 HUD、商店、设置、操作引导及触屏操作。
- [x] 5. 完成浏览器实测、渲染优化及最终验收。

## 已完成改动清单与当前文件结构
- package.json、package-lock.json、tsconfig.json、.gitignore、vite.config.js、index.html、src/main.ts。dev 和 preview 均监听 0.0.0.0，分包加载 Three.js 引擎，入口装配 Game、Hud 和本地 FontFace。
- src/game/data.ts 的 species、axes、load、save。五类树、六件工具与本地存档。储存键为 amazon-forest-save-1，保存累计砍伐、原木、装备、解锁记录与偏好。
- src/world/geo.ts 的 Batch、softTexture 和 shade 负责批量几何、柔光和接触阴影。src/world/plants.ts 生成蕨类、花草、藤蔓、棕榈和蝴蝶。src/world/land.ts 的 land 与 bank 布置地貌、林地和可交互树木。
- src/world/tree.ts 的 Tree.notch、damage、tick 负责 V 形缺口、受击、加速倾倒、树桩与再生。src/world/world.ts 的 World.configure 和 tick 管河流、光影、时段、天气、微风、雨丝、萤火和蝴蝶。
- src/game/game.ts 的 Game.move、impact、update、draw、frame 管自动靠近、碰撞、伤害、顿帧、震动、连击与 6 秒双倍挥速。src/game/cache.ts 的 ForestCache.draw 缓存低核心设备的静态丛林和深度。
- src/game/input.ts 的 Input 管鼠标、触摸与键盘。src/game/axe.ts 的 AxeView 管第一人称武器、弧形挥砍与拖尾。src/game/effects.ts 的 Effects 管木屑、树皮、叶片、尘土、冲击波、原木和自动收集。
- src/audio/forest.ts 的 ForestAudio 负责声音解锁、连击音高、断裂、倒地、沙沙声、拾取、风雨、鸟鸣与虫鸣。声音和环境音可分别控制。
- src/ui/hud.ts、src/ui/icons.ts、src/ui/style.css 实现模式、目标耐久、原木、装备、商店、环境、帮助、快捷键和触屏摇杆。src/ui/jungle.woff2 与 public/FONT-LICENSE.txt 提供本地字形和许可。
- dist/ 为生产构建产物。原有 .codex_last_message.txt 未修改。

## 已运行验证与真实结果
- npm install 成功。Node v24.22.3，npm 11.19.1。各阶段和最终 npx tsc --noEmit 均通过。
- 最终 npm run build 通过。Vite 转换 21 个模块，无警告或报错。输出 HTML、CSS、游戏入口以及 three-core、three-webgl 两个引擎包，最大 JS 包 324.29 kB。
- npm run dev -- --port 5180 --strictPort 与 npm run preview -- --port 4180 --strictPort 分别通过 HTTP 200 和 Chromium 检查。5173 已有其他应用，未改动该进程。验收结束时开发服务在 5180，预览测试结束后已退出。
- Playwright + Chromium 158 的生产页面实测通过 390×844 触摸和 1280×800 键盘操作，中文标签可见，普通红木首击 6 → 5，商店显示六件工具，切换荧光之夜和微雨成功。无页面异常、控制台错误或警告、失败请求及第三方网络请求。手机测试在拆分引擎包前，桌面测试在最终拆包后。
- 独立开发版逻辑测试在浏览器中跳过逐帧绘制并加速模拟，验证点击、空格、按住连砍、倾倒与收集 8 原木、自动移动、狂热触发、再生、购买精钢手斧后 58 → 42 原木、刷新保留装备与余额、画质/天气切换、手机控件边界，全部断言通过。临时测试工具和日志在 /tmp/amazon-test，工程运行无需它们。

## 下一步
全部开发与验收项目已完成，无待修复的测试失败。直接打开 http://localhost:5180/ 试玩。若进程已结束，在项目根目录运行 npm run dev -- --port 5180。生产预览可运行 npm run preview -- --port 4180。

按住鼠标或空格自动连砍与靠近树木，WASD 或方向键移动，拖动转身，滚轮缩放。触屏使用左侧摇杆。B 商店，H 帮助，M 静音，Esc 关闭面板。

## 关键约束与已排雷结论
- 无外部模型、纹理、音效或字体 URL。Web Audio 在首次交互后解锁。浏览器自动化验证了音频代码路径，未进行真人听感评估。
- 早期单核 SwiftShader 截图出现 page.screenshot: Timeout 70000ms exceeded。已增加 WebGL 帧队列限制、低核心静态森林缓存和分档分辨率，复测通过。软件渲染首帧及大幅转场仍较慢，未对真机帧率作保证。低性能设备可选流畅画质。
- 无系统字体的浏览器曾出现中文空白，改用 FontFace 显式加载本地字集，已验证中文显示。后续新文案若用到字集外汉字，应补充字体子集或确保系统字体可用。
- 初始环境无 git 命令，所有文件均直接写在当前目录。未引入后端或外部服务。
