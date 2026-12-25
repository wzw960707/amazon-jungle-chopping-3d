# 亚马逊丛林砍树 3D · 商用上线前终审

## 当前总目标与验收标准
用生产版真实 WebGL 操作打通六章和六大玩法，验证双端交互、画面与声音、长期挑战、存档和离线交付。以可重复的实测判断发布范围。

## 最终商用验收结论
**本地 Chromium 功能与交付验收通过，建议进入目标设备试发。全量商用发布暂未签核。** 本轮发现的可复现缺陷已修复并通过对应回归。没有发现仍会阻断六章主线、重复领奖或丢失已确认渔获的问题。缺少实体手机与独显的持续帧率、温升、耗电、真人听感和留存数据，现有证据无法证明全设备零卡顿或长期耐玩。没有向外部站点发布。

| 维度 | 实测结论 | 证据与边界 |
| --- | --- | --- |
| 玩法 | 六项贯通。首树基础 8 原木可建栈桥，第一章奖励 16 可换钢斧。两次在出水时离开均能交付稀有鱼。 | 砍伐、金饵、悬赏、图腾、号角、烟花、放养、喂食、烤鱼、连续升级和混养均有实测。通关余额 581 原木、2 彩羽、鱼篓清空。这条路线后期受鱼量限制，未作用户群经济平衡试验。 |
| 关卡 | 704×440 键鼠新档从首树连续完成六章并重载大师航程。390×844 触屏通过前三章。 | 桌面 46 棵树、18 条鱼、三单悬赏、29 轮产出、八级木屋、七种动物、全部树鱼种类。新档只指定流畅画质，实玩未跳过绘制、注入资源或改时钟。 |
| 界面 | 开场、HUD、手册、商店、营地和设置在所测范围通过。 | 13 个实时视口检查雨林和钓位，另用生产 DOM、字体与 CSS 在两种指针配置各 26 个尺寸重排测量面板、悬赏、连击及侧向瞄准。字库检测缺失 0。 |
| 操作 | 双端岸钓各三条，误触、超时、鱼篓暂停、长按与连点正常。两种人称各连伐三棵，耐久 6 → 5 → 3，pending 均归零。 | 码头张力、双指摇杆与环顾、绕障、视角回正和快捷键通过。桌面真实进入指针锁定，因无头浏览器会重置绝对鼠标坐标，用相对 mousemove 事件验证转向，再用 Esc 退出。 |
| 视听 | 流畅、均衡、高清分项通过。恢复后仍可命中原树并降档，无旧上下文删除警告。 | 实测高清着色器含环境探针、IBL、植被、地表、水体和后处理。39 张截图通过原亮度与局部对比度门槛。恢复后的夜间雷暴画面中央接近纯黑的比例由 20.69% 降至 2.34%。音频分析器记录 Audio output peak 0.24347516894340515 muted peak 0。仅作 DOM、图像统计和音频信号核对，没有人工审美或听感签核。 |
| 持续游玩与存档 | 图鉴 35 项、成就 12 枚、六种委托和不同支付条件通过。六条航线轮换 60 种主副目标搭配。 | 121 轮为规则推进与逐轮读档，非人工打完 121 轮。浏览器另测大师交付 80 原木得 100 声望和两份金饵，重载防重复领取。单住户离线最多累计 90 轮，跨页旧档写保护和存储受限提示通过。 |

## 已完成改动清单
- src/game/journal.ts 的 masterStage、claim、restoreStart、guidance 与 src/ui/book.ts 增加大师组合、远征进度、旧委托兼容、起始计数修复和满烤鱼指路。难度在第六阶封顶，声望可继续累计。
- src/game/data.ts 的 load、save 与 src/world/animals.ts 保留存档键 amazon-forest-save-1 和 pending，补发待拾取彩羽，备份损坏原档，避免旧页面覆盖新进度。src/camp/state.ts 中 readCamp、petPartner 保存各伙伴冷却并过滤重复住户。
- src/camp/fishing.ts 的 advance 在收线成功时一次性保存鱼篓、图鉴与委托。src/game/input.ts、src/camp/garden.ts 的 pick、src/camp/camp.ts 的 tap 按屏幕位置选择伙伴。Camp.updateBuildButton 显示施工等待并暂时禁用按钮，调整收线、饵料、烟花及混养产出提示。
- src/ui/hud.ts、src/ui/journal.css、src/ui/feedback.ts 与 src/game/game.ts 调整资源栏、边缘瞄准、道具状态、滚动位置、存储警告与庆祝反馈优先级。src/ui/jungle.woff2 已按源码重建。
- src/game/game.ts 的上下文事件处理与 draw、src/game/cache.ts 和 src/world/sky.ts 的 invalidate、src/world/materials.ts 的 releaseSurfaceTextures、src/world/world.ts 配合清理失效图形资源，重建反射和阴影。曝光随夜间云层和雷暴渐变，晴夜及白天基准维持不变。
- 测试改动在 tests/expedition.cjs、tests/journal.cjs、tests/panels.cjs、tests/resilience.cjs。延续接手时工作区的其他未提交内容，未改依赖清单或 vite.config.js。

## 已运行验证与真实结果
- npx tsc --noEmit、npm run build、node tests/journal.cjs、git diff --check 通过。入口 index-DUNGQGa5.js 与 index-AN7iBKWV.css。工具 tools/font.py 和独立 cmap 核对 44 个源文件、787 个可打印字符，缺失 0。保持 base: './'，15 张 WebP、本地字体、程序化声效和 Three.js 本地打包。
- Playwright + Chromium 158 的 16 组生产与离线用例最终均 PASS。监测到的最终流程无页面异常、控制台警告或错误、失败请求及运行时外部请求。按改动分批回归，完整六章通过后又修复上下文资源清理和阴云夜景。最后一次改动重跑 resilience、adventure phone、realism high、standalone、类型构建、规则和全部截图指标。
- 初次中断日志含 Target page, context or browser has been closed，已重启重跑。首次四级后 AssertionError 显示等待文案为空，已修正庆祝卡遮挡。首次恢复报 WebGL: INVALID_OPERATION: delete: object does not belong to this context，已在上下文丢失时释放旧资源。初次截图检查因环境缺 numpy 改用独立测试依赖，继而发现 AssertionError: restored.jpg，已调曝光并按原阈值通过。早期布局失败、恢复警告和中断日志仅供追溯，以 final-results.txt 和每项最后一次结果为准。
- 可用 /mnt/data/amazon-forest.html 离线游玩。/mnt/data/amazon-pages.zip 是相对路径站点包，/mnt/data/amazon-source.zip 含源码与测试，/mnt/data/amazon-validation.zip 含截图、日志、通关存档、脚本和 contrast.csv。站点和独立文件按浏览器来源分别保存。
- 复跑可在项目根目录执行 npm run build 和 npm run preview -- --host 127.0.0.1 --port 4180 --strictPort。当前测试机用 source /tmp/qa-env 加载 Playwright、CHROMIUM_PATH 与 SHOTS。运行 node tests/expedition.cjs desktop full、node tests/expedition.cjs phone、node tests/journal.cjs、node tests/resilience.cjs、node tests/panels.cjs、node tests/layout.cjs、node tests/master.cjs、node tests/realism.cjs high。adventure.cjs 和 chop-fish.cjs 各跑 desktop、phone，后者另各追加 look 与 slide。导出使用 node tools/offline.cjs /mnt/data/amazon-forest.html，再用 node tests/offline.cjs /mnt/data/amazon-forest.html 验证。截图复查用安装了 numpy、scipy 和 Pillow 的 Python 执行 tools/contrast.py 并传入截图目录。

## 下一步
- [x] 代码审查、缺陷处理、生产构建、桌面六章与触屏回归、补字、独立文件和相对部署检查已完成。
- [ ] 全量商用放行前，在拟支持的实体手机和独显设备上各连续游玩至少 30 分钟，记录帧时间分布、输入延迟、温升与内存，检查刘海安全区、扬声器与耳机。再以玩家实测确认第六章建材节奏、后期木材余量与大师重复游玩意愿。

## 关键约束与已排雷结论
当前测试机仅一个逻辑核，使用 SwiftShader 软件渲染。其大场景和高清转场有明显等待，不能据此推断真机帧率。触屏为 Chromium 模拟。画面恢复测试刻意丢失 WebGL 上下文。图像检查不等同于人工逐帧目视。以下内容为旧版本归档。

---

# 亚马逊丛林砍树 3D · 商用品质升级与本地验收已完成

## 当前总目标与验收标准
完成首树到大师航程的探索成长，接通伐木、垂钓、营地、伙伴、委托和道具，在桌面与手机模拟中验证真实 WebGL 交互、零页面异常与控制台错误、存档兼容、离线资源、字体覆盖和生产构建。

## 历史版本的下一步（归档）
- [x] 1. 完成资源循环、六章目标和解锁、五类图鉴、十二枚成就、大师航程、混养与离线产出规则。
- [x] 2. 接入探索手册、目标跳转、资源提示和双端交互，保留自由砍树、岸钓和旧进度。
- [x] 3. 加入开场、奖励飞入、强化与解锁反馈、鱼漂波纹、低档和减弱动效适配，补全本地字库。
- [x] 4. 完成生产构建、双端实玩、三档画质分项回归、13 种尺寸布局和独立离线版验证。

本轮没有未完成的自动验收项。可直接打开 /mnt/data/amazon-forest.html，或解压 /mnt/data/amazon-pages.zip 后将 index.html 与 assets 同级部署。点左上角指南针、营地探索按钮或按 G 打开手册。首树 8 原木可建栈桥，领第一章奖励后正好能换精钢手斧。更多设备验收可优先在实体手机上连续游玩 30 分钟，记录操作延迟、帧率、温升、耗电、内存和声音平衡。

## 已完成改动清单
- src/game/journal.ts 的 readJournal、totals、mission、claim、badges、guidance、baitCatch、production 与 harvest 管理六章和六种轮换大师挑战。每轮只计新增进度，交付原木后发道具与声望。旧档不虚构缺失的普通树种数据。
- src/game/{data,game}.ts 接入存档、按种追踪、图鉴统计、主动道具使用记录和暴击加成。src/world/tree.ts 的 tick 在再生时保留各普通树种和黄金变种的机会。src/camp/{state,camp,fishing}.ts 接入建造缺料去向、挂机结算、混养、金饵、船长奖励、篝火、钓鱼暂停以及补给入口。
- index.html、src/main.ts、src/ui/{book,feedback,hud,icons}.ts、src/ui/journal.css 提供启动画面、指南针、六章预览、35 项图鉴、12 枚成就、奖励飞入与庆祝、适配横竖屏和减弱动态效果。src/audio/forest.ts 增加 tap 和 reward 合成音效。src/world/{world,water}.ts 让浮漂和鱼跃扰动河面，流畅档关闭新增扰动。
- tools/font.py 从本地 Noto Sans SC 可变字体生成、核查 src/ui/jungle.woff2。新增 tests/{journal,expedition,layout,master,offline}.cjs。沿用 tests/{adventure,chop-fish,realism}.cjs 校验旧档、不同输入和渲染。未改依赖清单、存档键、vite.config.js 或旧的消息文件。

## 已运行验证与真实结果
- npx tsc --noEmit、npm run build、git diff --check 均通过。Vite 7.3.8 最终入口 index-w31ikzpy.js 354.76 kB，样式 index-CUK0xw6n.css 44.22 kB。tools/font.py 与独立 cmap 扫描核对 44 份源码、770 个字符，其中中文与相关字符 667 个，缺失 0。字库 102592 字节。
- node tests/journal.cjs 通过。覆盖 pending 补发、六章、金饵、混养、单住户 90 轮封顶、60 轮大师任务、余额不足、刷新和重复领取。该测试直接驱动规则，未把 60 轮计作真人游玩时长。
- 生产预览 Playwright + Chromium 158，桌面 1120×700 和模拟触屏 390×844。tests/expedition.cjs desktop 和 phone 从新档实玩前三章，通过栈桥、领奖、升级、咬钩时打开手册再收线、两次渔获、委托、养殖、喂食、真实计时收取、重载和追踪发光铁木。逐组验证 6 树种、5 鱼类、7 动物、9 工具、8 建筑与 12 成就入口。
- tests/adventure.cjs 两端通过。旧档 196+4 补发为 200，视角、电影、图腾、号角、船长委托、木材与彩羽及渔获兑换、三级木屋、金饵、稀有鱼、烤鱼、四机位、烟花、刷新均通过。
- tests/chop-fish.cjs 两端通过。岸钓每端 3 条，误触与超时未重复发放，移动退出、按住与连点收线、鱼篓暂停正常。两端第一和第三人称各连续砍 3 棵，耐久 6 → 5 → 3，桌面原木 +58、+58，手机 +61、+55，四组 pending 归零。
- tests/layout.cjs 测试 320×568 至 1280×800 共 13 种视口，雨林和钓鱼两组主要控件无越界或相交。已修复 812×620 道具栏压挥斧键、320×568 首树提示碰摇杆、568×320 侧移时章节卡碰树木耐久条。最后一处通过窄横屏耐久条居中解决。
- tests/master.cjs 在均衡档、减弱动效、满级营地存档下交付 80 原木，增加 100 声望和 2 个金饵，刷新切换至月下鱼市，不能重复领奖。tests/realism.cjs high 在高清实测光照与后处理着色器、旧档补发、仰视回转、砍伐收木、码头抛竿收鱼、围炉和工具切换。tests/offline.cjs 在 file:// 模拟 4 核流畅非缓存路径，9+8 补发为 17，解锁后剩 1，首击耐久降到 4，DIRECT PASS。
- 最终通过的浏览器用例无控制台错误、警告和页面异常，监测请求的流程中无外部资源请求。曾因会话中断导致构建未完成及浏览器报告 Target page, context or browser has been closed，已重建并逐项重跑通过。早期 TS7023 已用明确返回类型修复。步骤日志保留先前布局失败与重跑记录，以各项最后一次结果为准。
- /mnt/data/amazon-source.zip 为工作区源码和测试，/mnt/data/amazon-validation.zip 含 32 张渲染截图、亮度统计、脚本和日志。发布包、源包和验收包均校验 ZIP 完整性。/mnt/data/HANDOFF.md 与本文件同步。

## 复测方法
在项目根目录运行 npx tsc --noEmit、node tests/journal.cjs、npm run build 和 npm run preview -- --port 4180。在测试环境提供 Playwright、Chromium 和 SHOTS 截图目录，本机可用 source /tmp/play。用 node tests/expedition.cjs desktop 和 node tests/expedition.cjs phone 分别实玩，adventure.cjs 和 chop-fish.cjs 同样支持两端。另运行 node tests/layout.cjs、node tests/master.cjs、node tests/realism.cjs high。用 node tools/offline.cjs /mnt/data/amazon-forest.html 导出独立文件后运行 node tests/offline.cjs /mnt/data/amazon-forest.html。用安装 fontTools 和 Brotli 的 Python 运行 tools/font.py 核查字库，附加本地 Noto Sans SC 的 WOFF2 目录参数可重建。

## 关键约束与已排雷结论
保留 base: './'、纯本地运行、amazon-forest-save-1、pending 补发、低档和低核心缓存。站点和独立文件的浏览器存储各自独立。前述回归按功能分批运行，最后一次窄横屏样式修复后重跑布局、均衡大师、桌面砍树钓鱼、高清与单文件。前三章通过双端浏览器实玩，后续章节由规则测试及满级存档验证。未以新档实玩通关全部章节。单核 SwiftShader 不代表真实设备帧率，未进行真人留存研究、实体手机长时间性能测试或听感评测。截图采用 DOM 边界与像素统计核验。未向外部站点发布。分隔线后为历史归档。

---

# 雨林写实渲染重构 · 已完成

## 当前总目标与验收标准
将原有离线雨林的光照、林冠、地表、河水、工具和营地贯通为一套分档实时渲染，在均衡默认档和高清档以 Chromium 实拍多角度并验证主循环、砍树、钓鱼、环顾，复测低档与旧存档，通过类型、生产构建、字库和资源检查。

## 开工诊断
- 已读交接全文并核对现有代码。已有 FogExp2、PCFSoftShadowMap、ACES 与部分 PBR，但没有环境反射。天光强、雾偏荧光，色调映射前的离屏颜色先被 8 位目标截断。只有电影模式能开景深光晕，低核心缓存又绕过了这条路径。
- 树干由两段直线和高对比贴片构成，近远树冠大量实心二十面体，粗糙度和高度由 64/128 像素正弦灰图兼任，叶片缺少独立 UV。草、地面三角碎片与岩石缺接地和尺度变化。树干、枝条和叶子还混用材质。
- 河水是 Lambert 平面叠固定画布剪影和三角亮片，近岸无水下地形、真实透明度和深浅关系。岸线粒子漂移，瀑布用不透明杆件，天气与水面反射缺少联动。
- 斧柄与斧头共用单材质，手持场景有独立固定光。茅顶像重复的绿叶，绳索与木柱缺细节，火焰与灯光需和材质、后处理统一。

## 历史版本的下一步（归档）
- [x] 1. 光照。共用天空穹顶生成分时段、天气更新的 PMREM，调整主光、天光、雾和阴影，重做均衡/高清的 HDR 泛光、调色和暗角，兼容缓存与电影景深。
- [x] 2. 林地。重做无缝 PBR、树干与根系、枝叶簇、林下风场、藤蕨、腐殖质与河滩、青苔倒木和接触阴影，保持砍伐和切口坐标。
- [x] 3. 水体。双层流动法线、反射、沿岸深浅透明与浪沫、日月高光、雨圈、瀑布，复核钓鱼水位。
- [x] 4. 装备与木屋。分离木柄、石材和金属，细化鱼竿、原木、茅草、绳结、火焰热扰动与灯笼。
- [x] 5. 验收。类型、构建、字库与离线检查，生产版多画质多角度实拍、统计对比、Playwright 实玩和旧档回归，记录交付位置与局限。

## 已完成改动清单
- 开工前工作区干净。先在本文件登记诊断与五阶段计划。分隔线后的旧版成绩不作为当前版本验收。
- 1. src/world/{sky,world}.ts 共用天空和分层山脊，PMREMGenerator.fromScene 只在时段、画质或云量分段变化时更新，调低环境光和雾密度。src/game/{cache,cinema,game}.ts 统一线性 HDR 缓存、四分之一分辨率高光提取、多层光晕、暗角和最终 ACES，电影模式叠加景深，流畅档释放离屏资源。
- 2. tools/textures.py 与 src/art/*.webp 生成并保存原创建模贴图。src/world/{geo,materials,shore,plants,land,tree,world}.ts、src/game/{game,aim,data}.ts 增加 UV 与平滑法线、法线和粗糙度共用纹理、分形树皮和腐殖质、树枝透空叶簇、风吹草叶、泥沙过渡和弯曲树干分段拾取。
- 3. src/world/{water,light,world}.ts 移除固定河岸画布和三角水沫，换用两层流动导数纹理、PMREM 反射、透水泥沙、雨圈和波峰日月光，加入流水薄片、湿岩和雾。沿用 -0.122 水位及动态层。
- 4. src/game/{axe,cinema,game}.ts、src/camp/{camp,hearth,fishing,lodge}.ts、src/world/geo.ts 分开木柄/石材/磨痕金属，斧头跟随世界主光，分节鱼竿与导环跟随张力，木梁顺纹、麻绳螺旋、分层茅顶和屋底遮蔽，双灯笼点光、火焰和围炉热扰动。
- 5. 新增 tests/realism.cjs 检查 WebGL 实际编译的着色器、提交帧、存档、交互和请求。tools/contrast.py 量测截图，tools/offline.cjs 内嵌游戏资源。更新本文件与 dist/ 生产构建。

## 已运行验证与真实结果
- 可用 source /tmp/amazon-test/realenv 加载本机 Playwright、Chromium 和动态库，另设 SHOTS 输出目录。
- 1. npm run build（含类型检查）通过。Chromium 900×560 默认档首轮实拍成功，无控制台输出。原版 1120×700 开局中央区域 RGB 均值 115/119/92，第一阶段 108/101/74，最终同尺寸对照留至阶段 5。
- 2. npx tsc --noEmit 与 npm run build 已通过，15 张本地 WebP 共约 2.1 MiB，叶簇透明裁切后占幅约 42%。贴图生成仅开发时需要 Python、Pillow、numpy、scipy。Chromium 实拍 880×550，中央 RGB 均值 112/108/80、标准差 49/49/46，无控制台错误。
- 3. npm run build、git diff --check 通过，均衡档日落阵雨实测开始，无 GLSL 编译报错。
- 4. 阶段 3 的日落阵雨 720×450 实拍成功，RGB 均值 96/87/72。阶段 4 初查 TS6133 未使用 unlit，移除后 npx tsc --noEmit、npm run build 通过。full-chars.py 检查 688 个可打印字符和全角空格，缺失 0。
- 5. npx tsc --noEmit、npm run build（Vite 7.3.8，59 模块）、git diff --check 通过，vite.config.js、依赖清单、原字库和存档格式未变。默认档首轮进程在入账后被终止（143），改为保持测试进程并等待完成。以下为重跑最终结果。
- 生产预览 Playwright + Chromium 实际 WebGL 2，三档均通过。右键拖动仰视和回转、首击与按住砍倒、原木入账、F 进钓位、拖动和 X 回正、抛竿、咬钩、按住收线、入篓和退出均成功。三档均无控制台错误或警告、页面异常、失败请求和外部请求。没有跳过绘制或修改游戏时钟。
- 默认新档在本机选均衡，1120×700 视口、920×575 画布，耐久 6→5，原木 0→8，pending 归零，岸钓收鱼 1 条，V 切第三人称成功。高清 1120×700 画布，旧档 9+8 补发为 17，精钢首击 6→4，四级营地首树入账后 28，pending 归零，栈桥收鱼 1 条，围炉近景、木屋全景和黄金砍刀切换通过。两档均检测到顶点风场、环境探针、IBL、水面与后处理着色器。
- 流畅 640×400 视口、460×288 画布，17→25 原木、pending 归零、岸钓收鱼 1 条，未启用 PMREM 与后处理。单文件另以 Chromium file:// 模拟 4 个逻辑核心，流畅档非缓存路径，字库就绪、旧档补发 9+8→17、升级剩 1、耐久 6→4、无联网请求，DIRECT PASS。
- 同为 1120×700 的开局截图取中央宽 80%、高 60% 的游戏区域，按 Rec.709 权重计算 8 位亮度。局部细节（原亮度与 1.6 像素高斯模糊的平均绝对差）5.33→6.56，约 +23%，亮度大于 247 的像素 0.57%→0.10%，全区标准差 52.94→41.38，说明局部纹理更突出、整体明暗更柔和。金树分布、粒子、天气随运行变化，不作严格逐像素比较。高清篝火近景亮度 5%/95% 分位 15.86/236.64，全景 8.50/189.38，后者低于 8 的暗部占 4.22%。截图由程序分析，未作人工视觉评分。
- 离线画面对照页首次检查发现滑块容器高度为零，显式铺满容器后已通过 13 个视图切换、图片解码、滑块键盘移动与无外链检查。/mnt/data/rainforest/contrast.csv 提供各张截图的数据。

## 交付与复测
- /mnt/data/amazon-forest.html 为可用 WebGL 2 浏览器打开的单文件，/mnt/data/amazon-pages.zip 解压后相对部署，/mnt/data/amazon-source.zip 为源码，/mnt/data/amazon-validation.zip 含实拍截图、统计、脚本与测试日志，/mnt/data/rainforest-compare.html 可离线拖动对比。
- 复跑请先 npm run build 和 npm run preview -- --port 4180，准备 Playwright、CHROMIUM_PATH、NODE_PATH 和 SHOTS 后依次运行 node tests/realism.cjs default、node tests/realism.cjs high、node tests/realism.cjs low。用 python tools/contrast.py 截图目录 统计，用 node tools/offline.cjs 输出文件路径 重新内嵌。贴图已包含在源码包内，无需运行 Python 即可构建。
- 全部五阶段已完成。还有条件时优先在实体手机与独显上测帧率、温升和长时显存，回归触屏双指操作。本轮没有实体设备性能结论。

## 关键约束与已排雷结论
保持 vite.config.js 的 base: './'、本地 jungle.woff2、无运行时外链、amazon-forest-save-1 与 pending、低核心缓存和动态层、实际 WebGL 绘制。均衡和高清默认使用自定义 HDR 泛光与调色，缺少浮点颜色附件时回退至 8 位并关闭 PMREM。河水反射采自程序化天空与树冠，不包含逐物体平面镜反射。低核心设备静止时缓存林地，风动植被随缓存刷新，水面和交互层继续绘制。单核 SwiftShader 在高清转场时非常慢，无法据此判断真机帧率。站点和离线文件的存档独立。

---

# 雨林 3D · 自由视角、张力钓鱼与材质升级已完成

## 当前总目标与验收标准
在不破坏现有砍树、营地、旧存档、相对部署和低画质降级的前提下，完成三项玩家痛点修复：桌面与手机可顺滑自由视角，第一/第三人称和钓鱼状态均可环顾；钓鱼拥有可见鱼竿、分段抛物线鱼线、鱼群试探/猛咬/挣扎/出水入篓和张力手感；雨林场景加入本地程序化材质、水体反光/水沫、天空层次、植被与营地光影，HUD 更克制。验收标准是 `npx tsc --noEmit`、`npm run build` 通过，生产预览用 Playwright + Chromium 实测桌面拖动/Pointer Lock/键盘旋转、第一/第三人称砍树、手机右侧视角与左摇杆、钓鱼全流程及零控制台错误，并输出截图与日志。

## 已完成改动清单
- [x] 1. 输入与相机。重写 `src/game/input.ts` 的左右键拖动、触摸右侧视角/左侧摇杆、Pointer Lock、键盘辅助旋转和事件隔离。改 `src/game/game.ts` 统一第一/第三人称/营地钓鱼的 yaw/pitch，避免 `Camp.camera()` 覆盖手动视角，保留砍树轻点与拖动的区分。更新 `src/ui/hud.ts`、`src/ui/style.css` 提供锁定提示与简洁操作引导。
- [x] 2. 沉浸钓鱼。扩展 `src/camp/fishing.ts` 为分段曲线鱼线、鱼竿弯曲、浮漂入水涟漪、鱼群靠近/试探/咬钩/挣扎、按住或连点收线、张力 UI 和出水展示。更新 `src/camp/camp.ts`、`camp.css` 与音效反馈，保留鱼篓和旧存档字段兼容。
- [x] 3. 画面质感。新增本地 Canvas 程序化材质工具并接入树皮、地面、岩石、木屋与水体，使用 `map`/`bumpMap`/`roughnessMap`、ACESFilmicToneMapping、动态水波和岸边水沫。补天空穹顶/云层/远山层次、营地暖光和粒子，低画质只减少动态层与贴图开销。
- [x] 4. 验证与交付。补本地中文字库，运行类型、构建、生产预览 Playwright 双端实玩和截图，检查旧档、`base: './'`、离线资源、失败请求与控制台，阶段性结果持续更新本文件。

## 本轮进展与实测
- 接手时已有 12 个改动文件与未跟踪的 src/world/materials.ts。基线类型通过，但方向键退出钓鱼，营地污染伐木朝向，鱼线与旋转后的竿尖分开，候鱼靠近每帧被重置，张力没有收线玩法，Batch 缺少贴图坐标。
- 输入阶段已统一 Input.lookDelta(dt)、Game.move 和 applyCampLook，Chase.follow 随俯仰调整肩位。鼠标左右拖动、右键轻点或 P 锁定、方向键环顾、J/K 转向，手机左摇杆和右侧滑动，营地 X 回正。保留左键连续砍伐。输入接口切换后 tsc 报旧 dx/dy/ lookX/Y 引用，接入 Game 后 npm run build 和生产桌面 slide 通过。新增 tests/chop-fish.cjs look 观察 WebGL 视角，首次 viewMatrix 被着色器优化掉，改为观察固定朝向水面的 modelViewMatrix。

- src/camp/fishing.ts 改为候鱼、试探、咬钩、张力收线、出水和入篓。竿身弯曲与分段鱼线共用竿尖，渔获只在出水后记一次。src/camp/camp.ts、camp.css 和 src/audio/forest.ts 接入按住、连点、双条反馈与收线音效。npx tsc --noEmit 通过。两个浏览器脚本已更新操作方式。
- src/world/{geo,materials,world,land,tree,light}.ts 与 src/camp/lodge.ts 加入批量几何局部 UV、五种本地材质、分档细节、天气天空、山脊、水面高光和沿岸水沫。src/game/{cache,cinema}.ts 补全离屏色调映射。src/ui/jungle.woff2 重建后 688 个可打印字符和全角空格无缺失。

## 已运行验证与真实结果
- npx tsc --noEmit、npm run build、git diff --check 成功，Vite 7.3.8 构建 40 个模块。无外链，入口使用 ./assets/。/tmp/amazon-test 下 env/bin/python font-complete.py 仅报告换行符，full-chars.py 和 font-final.py 确认 36 份 TS/CSS/HTML 用到的 688 个字符和其中 585 个中文字及相关标点均无缺失。
- 生产预览运行 tests/chop-fish.cjs desktop 和 phone 均 PASS。桌面 1120×700，触屏模拟 390×844，流畅档。双端各捕获 3 条鱼，误点和超时不入账，重抛、按住水面、按住空格或按钮、连点收线、鱼篓图鉴、退出与刷新通过。桌面咬钩中查鱼篓 5.1 秒，收起后继续钓鱼通过。第一和第三人称各砍倒 3 棵，耐久 6 → 5 → 3，桌面原木分别 +55、+58，触屏 +61、+58。四组 pending 均归零。无页面异常、控制台错误或警告、失败和外部资源请求。
- 桌面 look 实测左右拖动无损耐久，右键锁定，方向键长按，钓鱼第一和第三人称环顾与回正，回雨林朝向恢复。无头 Chromium 会把 CDP 绝对坐标鼠标事件回移至原点，首轮等待目标离屏超时。修订用例以真实右键进入 Pointer Lock，断言锁定对象为画布，在锁定中派发含相对位移的 DOM mousemove，再以 Esc 退出。通过观测 WebGL 水面矩阵确认实际画面转向。未改游戏对象、时钟或绘制逻辑。
- tests/adventure.cjs desktop 和 phone 均 PASS。旧档 196 + 4 补发为 200，切换视角、旧工具首击、图腾、号角、悬赏、升级木屋、金饵、码头钓稀有鱼、烤鱼、机位、烟花和重载均通过。file:// 非缓存路径 offline-test.cjs 的 9 + 8 补发为 17、升级后剩 1、耐久 6 → 4 通过。lens.cjs 模拟 4 核均衡档夜间景深、营火及退出后砍伐通过。

- 触屏 look 首轮回正失败。通过追踪移动浏览器事件，确认大幅滑动后立刻点按钮可能只有 pointerdown 和 pointerup，没有 click。src/camp/camp.ts 对回正和视角按钮使用触摸松开判定并去重。tests/chop-fish.cjs look 改为等待两帧实际提交，记录回正前后方向。最终触屏双指摇杆和转向、第一和第三人称、两种钓鱼视角回正、退出还原均通过。两个钓位视角的回正矩阵方向分量与滑动前相同。
- 生产布局检查第一次在 667×375 测到钓鱼入口和树木耐久条重叠 1 像素。调整 src/camp/camp.css 的窄横屏入口图标后，320×568 到 1280×800 共十组尺寸的雨林与钓鱼控件均无越界重叠。最后一次触摸事件调整后重新运行类型检查、构建、触屏 look、双端完整砍树钓鱼流程及单文件回归。主 JS 302.16 kB，最大引擎分包 324.29 kB。
- 本次产物为 dist/ 和 /mnt/data 下的 amazon-forest.html、amazon-pages.zip、amazon-source.zip、amazon-validation.zip。验收包包含 17 张真实渲染截图及 15 份日志，已校验尺寸、像素对比度和 ZIP 完整性。源包与工作区、发布包与 dist 按文件比对，站点相对链接和单文件内嵌资源由 /tmp/amazon-test/check-delivery.py 检查。临时脚本仅用于本机验收。

## 历史版本的下一步（归档）
本轮验收已完成，无待修复的自动测试失败。可在支持 WebGL 2 的浏览器里直接打开 /mnt/data/amazon-forest.html。部署时解压 amazon-pages.zip，保持 index.html 与 assets 同级。
- 键鼠可拖动左右键环顾，右键轻点或 P 锁定，Esc 释放。WASD 移动，方向键环顾，V 切换人称。手机左侧摇杆移动，右侧滑动环顾。轻点树干、点金色木纹或按住斧头连砍。
- F 直达钓位，未建栈桥可在岸边钓鱼。点击水面、按钮或空格抛竿，等金圈出现再按住或连点收线。黄条转红时松一下可恢复速度，绿条显示收线进度。按 X 或点回正找回浮漂。查鱼篓会暂停钓鱼，退出钓位可用 WASD、Esc 或返回雨林。
- 复测可运行 npm run preview -- --port 4180，在有 Playwright 和 Chromium 的环境执行 node tests/chop-fish.cjs desktop、node tests/chop-fish.cjs phone。追加 look 测相机、追加 slide 测绕树。node tests/adventure.cjs desktop 或 phone 测旧档与营地。可设置 CHROMIUM_PATH、NODE_PATH、SHOTS。在本机可先 source /tmp/amazon-test/realenv。

## 关键约束与已排雷结论
保留 vite.config.js 的 base: './'、纯本地资源、amazon-forest-save-1 的 pending 补发、ForestCache 和原主循环。站点和离线文件各自存档。低档使用较小颜色贴图并减少细节层，水面、角色和钓鱼仍动态绘制。改文案后须补全 src/ui/jungle.woff2，改源码后需重新构建和打包。单核 SwiftShader 渲染速度不足以代表实际硬件，手机为 Chromium 触屏模拟，未检验实体手机长时帧率、温升及真人听感。以下分隔线后为历史记录，钓鱼操作以本节为准。

---

# 雨林实玩修复 · 砍树与钓鱼已完成

## 当前总目标与验收标准
第一、第三人称和触屏都能准确选树、连续砍倒多棵、自由移动并收齐原木，未建栈桥也可在岸边完成钓鱼、入篓、随时返回伐木。以本地字库覆盖、类型、构建和真实渲染 Chromium 双端操作通过且无控制台错误、页面异常为准。

## 排查发现（开工前代码核对）
- 砍伐按玩家俯仰的窄窗口筛选，点击又以相机为起点限长 13，第三人称有肩位偏差。移动会丢掉点击请求，出斧到落斧间重新选树也会打空。弱点随角色角度偏到屏外，触摸移动 9px 就会取消点按。
- 碰撞靠逐棵推出后单次夹到地图边缘，正面撞树易原地踏步。自动靠近按附近每棵树多次旋转方向，没有路径与遮挡校验。树桩定时直接长回，未检查脚下。倒树已登记 pending，需复验正常、号角、刷新三条路径及计数。
- 未建栈桥时 F 和抓鱼页被重定向到建造，河岸提示受等级限制。反复打开抓鱼会重置本轮。营地每帧清空移动，退出只支持特定操作，画布仅监听松开会误触，键盘按住可能串到砍树。
- 候鱼误点立即脱钩，基础咬钩仅 2.1 秒，查鱼篓仍倒计时，阶段切换会替换按着的按钮。收竿后按钮文案与可抛时机不符。需核对水面、角色落脚、浮漂和提示遮挡、入篓持久化与反馈。

## 历史版本的下一步（归档）
- [x] 1. 修复瞄准、命中锁定和触屏判定，改进树干滑行、自动靠近与再生，核对掉落结算。
- [x] 2. 打通无栈桥岸钓、入口、鱼篓与退出，统一输入和状态，增强漂、波纹、咬钩和收竿反馈。
- [x] 3. 补齐字库，运行 npx tsc --noEmit、npm run build，编写并运行生产预览双端 Playwright 实玩测试，复验旧档、离线资源、错误日志并更新交付物与本节。

本轮验收完成，无遗留阻塞项。可用支持 WebGL 2 的浏览器直接打开 /mnt/data/amazon-forest.html，或部署 /mnt/data/amazon-pages.zip，源码与测试见 /mnt/data/amazon-source.zip。下方分隔线之后为历史记录，旧版栈桥前置条件已移除。
- 砍树可点树干、点木纹，按住空格、鼠标或触屏斧头自动接续。F 或屏幕钓鱼入口可直达钓位，靠近河岸可按 E。点击水面、主按钮或按空格抛竿和收竿。移动键可直接退出，Esc 先收起鱼篓再退出，也可点返回雨林。
- 复测可在项目根运行 npm run preview -- --port 4180，在装有 Playwright 的环境运行 node tests/chop-fish.cjs desktop 和 node tests/chop-fish.cjs phone。追加 slide 测拖动与正面绕树。旧档与码头场景用 node tests/adventure.cjs desktop 或 phone。此环境可先 source /tmp/amazon-test/realenv。

## 已完成改动清单
- 已读原交接及相关源码，开工前 git 工作区干净，先记录问题和计划。以下归档的结果仅代表旧版本。
- 1. src/game/aim.ts 按实际相机射线和树干倾斜分段选树，弱点过偏时沿树皮内收。src/game/input.ts 区分轻点、长按、拖动和营地输入。src/game/game.ts 的 focus、navigate、move 锁定起手目标并在命中时检查距离和遮挡。新增 src/game/navigation.ts 的 walk、approach、reachable，处理滑行、岸线、直达与绕障。src/game/explorer.ts 的 Chase 跟随近处切口。src/world/tree.ts 为再生预留安全距离，src/game/effects.ts 转移原木奖励后清空树上余额，防止磁吸重复重置。

- 2. src/camp/camp.ts 和 camp.css 提供常驻钓鱼入口、岸边 E、独立岸钓机位、稳定的按钮节点、浮漂上方提示和随时退出。src/camp/fishing.ts 与 src/audio/forest.ts 增加岸边与码头落脚点、咬钩音效与浮漂反馈，咬钩基础 3.6 秒，鱼篓面板暂停钓鱼计时，提前点按不中断，捕获只结算一次。src/camp/state.ts、src/ui/hud.ts 同步建造和帮助文案，src/game/{input,game}.ts 隔离场景按键与点击。src/ui/jungle.woff2 已从本地字体重建。

- 3. tests/chop-fish.cjs 用 Playwright 观察 WebGL 提交和存档结果，发出真实鼠标、按键、触摸事件，不改游戏对象或时钟。支持整轮和 shore、first、third、slide 分段。生产实玩后将 src/camp/camp.css 的按钮动画改成发光，固定点击范围，src/game/{game,effects}.ts 的主击木屑使用与弱点相同的实际坐标，清除无目标时遗留的挥斧请求。

## 已运行验证与真实结果
- 1. npx tsc --noEmit、git diff --check 通过。/tmp/amazon-test 下 bash withdev routes.cjs 在 Chromium 单独导入真实地图和寻路模块，35 个起点 × 18 棵树，共 630 组均可到达，绕行最多 6 个路点。正对首树直行 105 步绕到 z=-0.676，靠着树桩停留 16 秒仍未生长，离开后恢复存活。生产版渲染与真实输入结果见阶段 3。

- 2. npx tsc --noEmit、git diff --check 通过。/tmp/amazon-test 下 env/bin/python font.py 报告仅换行，env/bin/python font-final.py 扫描 35 个源码文件，572 个中文字符与相关标点缺失 0。

- 3. npm run build 通过。生产预览实玩先出现测试脚本刷新时 Execution context was destroyed 和一次触屏进程中断（143）。加固诊断、以 DOMContentLoaded 等待重载并提供分段选项后，/tmp/amazon-test 下 bash check-game desktop 和 bash check-game phone 两条完整流程均 PASS。桌面 1120×700，触屏 390×844，流畅画质，未建栈桥，用按键或摇杆走到河岸，提前点按、超时不入账、重抛、累计 3 条鱼、鱼篓与图鉴、取消后移动和砍伐、刷新均通过。桌面还测了咬钩时查鱼篓 5.1 秒后继续收竿。双端第一与第三人称耐久均 6 → 5 → 3，连续各伐 3 棵，桌面原木 +58、+58，触屏 +61、+58（含随机奖励），pending 均归零。控制台报错、警告、页面异常、失败请求和外部请求均为 0。截图 /mnt/data/{first-knot,third-knot,landed}-{desktop,phone}.jpg 的中央像素对比度均正常。
- 3. bash runprod layout-live.cjs 在实际渲染中复核 320×568 至 1280×800 共十组尺寸，砍树与钓鱼两套主控件无重叠越界。bash adventure desktop 旧档 pending 补发、旋风、号角、造屋、码头、稀有渔获及刷新通过。日志 /tmp/amazon-test/{chop-fish-desktop,chop-fish-phone,regression-desktop,layout-result}.log。

- 3. 桌面与触屏的 tests/chop-fish.cjs slide 通过，无报错。拖拽往返无损耐久，W 或触屏摇杆正向滑过首树后重新选树并命中。tests/adventure.cjs phone 验证旧存档、号角与图腾、建造后码头、金饵捕获巨骨舌鱼和刷新均 PASS。/tmp/amazon-test/real-check.log 同时记录 file:// 旧版 9 + pending 8 → 17 的非缓存渲染回归。
- 3. 将扫描范围扩大到 HTML、CSS 和 TS 的全部可打印字符时查出 CSS 的 @ 缺失。/tmp/amazon-test 下 env/bin/python font-complete.py 重建后，env/bin/python full-chars.py 结果 675 个可打印字符和全角空格缺失 0，font-final.py 中文字符及标点 572 个缺失 0。最终 npx tsc --noEmit、npm run build、git diff --check 均成功，Vite 7.3.8 构建 39 个模块，入口 287.12 kB，最大引擎分包 324.29 kB。

- 3. 最终构建再次跑完桌面和触屏两套 tests/chop-fish.cjs，全程使用 Chromium 158 实际 WebGL 渲染。双端各入篓 3 条，第一与第三人称各砍 3 棵，各增加 58 原木，合计 12 棵，四组 pending 全部为 0。两端均无控制台错误或警告、页面异常、失败和外部请求。/tmp/amazon-test/latest-{desktop,phone}.log。独立文件重跑 offline-test.cjs，9+8 补发为 17、升级后剩 1、首树耐久 6 → 4，DIRECT PASS，见 latest-offline.log。构建日志 build-final.log。发布包校验用 /tmp/amazon-test/package.py 和 check-delivery.py，检查 ZIP 完整性、相对资源、单文件引用与归档内容。

## 关键约束与已排雷结论
- 保留 vite.config.js 的 base: './'、纯本地运行、amazon-forest-save-1、旧档补发规则和主渲染循环。实玩测试不可跳过绘制、直接改游戏状态或瞬移代替操作。
- 在单核 SwiftShader 上跑真实 WebGL，慢设备会有渲染延迟。手机为 Chromium 触屏模拟，未核验实体手机长期帧率、温升或真人听感。拾取彩羽可随机额外获得 3 原木，复跑时以实际累计、耐久、鱼篓和 pending 归零为准。

---

# 亚马逊丛林砍树 3D · 探险家与船长悬赏已完成

## 当前总目标与验收标准
保留轻点连砍、旧存档、相对部署和离线资源，增加第三人称探险家、船长订单、四件道具、篝火休憩与电影镜头。以中文字集零缺失、类型和构建通过、桌面与触屏 Chromium 主循环无报错为验收标准。

## 本轮里程碑
- [x] A. 探险家分节模型与动作、装备联动、V 和触摸切换、镜头避障。
- [x] B. 河岸船长、悬赏模式与订单、道具兑换和四格快捷栏、存档结算。
- [x] C. 围炉休憩和烤鱼、夜景水纹、电影开关与事件运镜、分层声音和低档降级。
- [x] D. 本地字体重建、类型与构建、双端生产实玩、存档回归和离线包，记录实测边界。

## 已完成改动清单
- 已完整阅读原交接并核对项目结构、Game 更新循环、ForestCache、营地建造和钓鱼结算。开工时 git 工作区干净，原测试目录与字库仍在。下方归档仅记录旧版。
- A. src/game/explorer.ts 的 Explorer 和 Chase 分节建模、装备复用、动作与跟随避障。src/game/{axe,data,game}.ts、src/camp/{camp,garden,fishing}.ts 和 src/ui/{icons,hud}.ts、src/ui/style.css 接入 V、屏幕按钮、手握鱼竿及营地动作。旧档默认第一人称。
- B. src/game/voyage.ts 校验背包、轮换委托与进度，src/camp/captain.ts 创建船长与独木舟。src/game/{data,game,effects,flourish,explorer}.ts、src/camp/{camp,fishing}.ts、src/world/animals.ts、src/audio/forest.ts 接入旋风、鱼饵、磁吸、鸟群、烟花、真实渔获与倒树记账。src/ui/{hud,icons}.ts、src/ui/style.css、src/camp/camp.css 增加悬赏、补给兑换和快捷栏。
- C. src/game/cinema.ts 的 Director 和 Lens 为建造、稀有鱼、金树和烟花提供运镜与景深光晕。src/camp/evening.ts 使用批量水圈、礁石、火星、烤架和夜空。src/camp/{camp,lodge,fishing,state}.ts、src/game/{cache,data,game}.ts、src/audio/forest.ts、src/ui/{hud.ts,style.css}、src/camp/camp.css 接入四个机位、临时夜景、烤鱼加成、柴火和宽银幕开关。
- D. src/ui/jungle.woff2 从本地 Noto Sans SC 字库重建。src/camp/camp.css 调整竖屏最小宽度及横屏入口，src/camp/{camp,evening,lodge}.ts 修正船长及火堆取景和暖光，src/game/{game,cinema}.ts 处理烟花机位与镜头资源释放。新增 tests/adventure.cjs 生产预览回归。dist/、/mnt/data/amazon-forest.html、/mnt/data/amazon-pages.zip、/mnt/data/amazon-source.zip 为本版构建和交付物，另存本交接文件和六张实测截图。

## 已运行验证与真实结果
- A. npx tsc --noEmit 通过。/tmp/amazon-test 下 bash withdev actor.cjs 通过。开发版 Chromium 跳过绘制，验证 V 切换、第三人称点击木纹耐久 6 → 5 → 3、刷新保留与触屏尺寸切回。
- B. 船长使用 Group 时 Explorer 构造参数过窄，修正后 npx tsc --noEmit 通过。/tmp/amazon-test 下 bash withdev voyage.cjs 开发版步进通过，7 树 101 原木，磁吸清账，悬赏领取和暂停恢复、木材兑换、烟花实例、挂饵刷新与稀有渔获通过。bash withdev layout.cjs 旧版主控件十组尺寸无越界，新增控件的复测见 D。
- C. npx tsc --noEmit、git diff --check 通过。开发版 movie.cjs 首次在设置未打开时找电影开关失败，改用 L 后通过。跳过绘制，建一至四级、围炉四机位、烟花、烤鱼、时段还原、稀有鱼和黄金树镜头、额外原木计数已验证。
- D. 最终 npx tsc --noEmit、npm run build、git diff --check 通过。Vite 7.3.8 打包 38 个模块，入口 281.24 kB，最大引擎分包 324.29 kB。dist/index.html 使用 ./assets/，vite.config.js、依赖清单和存档键未改。/tmp/amazon-test 下 env/bin/python font.py 只报告换行，font-final.py 检查 TS、CSS 与 HTML 共 34 份文件，570 个中文字符及相关标点，缺失 0。
- D. /tmp/amazon-test 下 bash withdev layouts.cjs 首次查出 320 宽营地入口碰摇杆、横屏碰指引、切换至 768 宽时越界，修复后 320×568 至 1280×800 十组尺寸的主控件和面板均通过。项目根运行 node /tmp/amazon-test/orders.cjs，修正初次用已领奖余额测试余额不足的用例后，六类订单、重复领取、异常存档、支付不足和奖励保存通过。
- D. /tmp/amazon-test 下 bash adventure desktop、bash adventure phone 调用仓库 tests/adventure.cjs。最终 Chromium 实测生产预览桌面 1120×700、模拟触屏 390×844，流畅画质，均 PASS。加载旧版二级营地，196 原木与 pending 4 补发成 200，切第三人称、宽银幕、精钢手斧首击 6 → 4、船长委托、图腾、号角、兑换、三级木屋、黄金鱼饵、稀有鱼、烤鱼、四机位、烟花及刷新均通过。桌面领奖后 332 原木，捕获巨骨舌鱼，手机 335 原木，捕获金龙鱼。两端均无页面异常、控制台错误或警告、失败和外部资源请求。原先截图取帧早，已改为等待三次实际提交。复测曾因随机掉落彩羽得到 3 !== 2，改在商店暂停时验证兑换扣除一羽。日志 /tmp/amazon-test/{finalstage,desk-final,phone-final}.log，截图 /mnt/data/{explorer,captain,fire}-{desktop,phone}.jpg。
- D. node /tmp/amazon-test/offline.cjs 导出含本地引擎、字体、样式和许可的单文件。/tmp/amazon-test 下 LD_LIBRARY_PATH=deps/usr/lib/x86_64-linux-gnu node lens.cjs 通过，file:// 强制四逻辑核心条件的均衡档，真实 WebGL 绘制无缓存景深与夜景篝火，返回雨林关闭电影和第三人称后首击成功，未访问网络。截图由 shot-stats.py 核验像素对比度。源码和发布 ZIP 使用 Python zipfile 校验。

## 探险家版下一步（归档）
- 本轮 A 至 D 已完成，无未修复的自动测试失败。可直接用支持 WebGL 2 的浏览器打开 /mnt/data/amazon-forest.html，或从项目根运行 npm run dev。部署时解压 amazon-pages.zip，保持 index.html 与 assets 同级。
- V 切换视角，L 切换宽银幕，Q 见船长，1 至 4 依次使用图腾、鱼饵、号角和烟花，加号兑换。初始每种 1 件。每轮二选一悬赏，切换模式暂停，达标找船长领奖。C 打开木屋，F 去抓鱼，三级木屋后 R 或栈桥附近 E 围炉。空格或点击切换机位，有养殖位时可看鱼塘。烤鱼用低价鱼，每条使接下来 5 棵树各多得 4 原木，最多叠至 30 棵。退出自动恢复原时段。
- 如继续，优先用真实手机检查长时帧率、温升和外放，复核高画质运动镜头与更多养殖组合。不要重复实现已完成的功能。改文案后重新补字，改源码后重新构建并导出交付物。

## 关键约束与已排雷结论
- 保留 vite.config.js 的 base: './'、amazon-forest-save-1、未入账 pending 补发逻辑。号角提前结算时会把树或已生成的原木奖励归零，避免落地重复领取。站点与 file:// 存档独立。默认第一人称，电影关闭，事件慢镜随震动与慢镜开关，围炉临时启用夜景和遮幅。
- 流畅画质或低核心环境跳过景深离屏目标，保留原有动态层与帧队列限制。验证环境为单核 SwiftShader，软件绘制可能落后输入。未实测物理手机帧率、长时显存或真人听感，截图采用 DOM、像素及构图核查。
- /tmp/amazon-test 是本机验收环境，不是游戏依赖。也可在有 Playwright 的环境运行 npm run preview -- --port 4180 后用 node tests/adventure.cjs desktop 和 node tests/adventure.cjs phone，按需设置 CHROMIUM_PATH、NODE_PATH 和截图目录 SHOTS。以下为历史记录，交付与进度以上方为准。

---

# 亚马逊丛林砍树 3D · 河畔营地、抓鱼与养殖已完成

## 当前总目标与验收标准
在现有砍树、动态天气和动物生态上接通「伐木 → 码头木屋 → 收竿入篓 → 放养照料 → 持续产出」循环。保留相对部署、纯本地资源、旧存档及流畅档，类型检查、生产构建、双端 Playwright 实玩、刷新存档及中文字集核验通过。

## 本轮架构与阶段
- [x] 1. 在现有存档键下加入带校验的独立营地状态。沿河设置可到达的建造区，四阶段高脚木屋和工坊升级使用分批几何，进度驱动模型、光效、建造反馈及真实收益。保留原地图和原玩法。
- [x] 2. 渔场使用独立的抛竿、候鱼、咬钩、收竿状态，统一触摸、鼠标和按键。鱼群、浮漂、水花、鱼篓、图鉴和三档渔具连接天气与营地经济。
- [x] 3. 营地旁设置动物围栏和鱼塘。依据生态发现和渔获放养，定时结算产出，通过喂食、抚摸和收取反哺原木。上下文按钮与抽屉统一组织建造、鱼篓和养殖。
- [x] 4. 本地字体补字，运行类型、生产构建和 Playwright + Chromium，覆盖桌面与触摸、建造、收竿、喂养、产出、持久化和控制台，重建离线版及发布包。

## 本轮已完成改动清单
- 开工前已在 HANDOFF.md 写入架构、阶段和验收标准。下文历史版本的测试与交付仅对应天气动物版。

- 1. src/camp/state.ts 的 readCamp、nextBuild、bonus 定义兼容营地存档和资源规则。src/camp/lodge.ts 的 Lodge 生成八级分批几何、浅水栈桥、屋身、顶棚、吊床、暖光与建造动画。src/game/{data.ts,game.ts,effects.ts}、src/world/tree.ts、src/ui/hud.ts 统一显示和落地原木加成，src/audio/forest.ts 增加建造及水声。模型和经济规则就绪，界面接线安排在阶段 3。

- 2. src/camp/fishing.ts 的 Fishing、fishModel 提供鱼群、鱼竿、浮标、计时、涟漪与拉鱼动画，使用天气、时段、木屋和渔具权重，成功时持久化鱼篓与图鉴。

- 3. src/camp/{camp.ts,garden.ts,camp.css} 接入营地视角、抽屉、养殖园与鱼塘模型、喂养抚摸、产出结算、鱼篓出售和升级。src/world/animals.ts 复用原模型，src/game/game.ts 和 src/ui/hud.ts 接入操作与互斥。

- 4. src/ui/jungle.woff2 用本地 Noto Sans SC 重建。dist/ 是本轮 Vite 生产构建。/mnt/data/amazon-forest.html 用本地 esbuild 将引擎、字体、样式和脚本合并为单文件，amazon-pages.zip 为站点构建及许可，amazon-source.zip 为本轮源码快照和交接文档。其他版本的交付与测试记录仅作历史参考。

## 本轮已运行验证与真实结果
- 已核对现有工作区，保留上两轮所有源码与资源。

- 阶段 1 的 npx tsc --noEmit 通过。

- 阶段 2 的 npx tsc --noEmit 通过。

- 阶段 3 的 npx tsc --noEmit 通过。

- 最终 npx tsc --noEmit、npm run build 和 git diff --check 均通过。Vite 7.3.8 转换 32 个模块，入口 225.06 kB，最大引擎包 324.29 kB。/tmp/amazon-test/env/bin/python fontcoverage.py 核查 465 个中文字符及标点，缺失 0。
- 在 /tmp/amazon-test 执行 bash runprod camp-test.cjs phone 和 bash runprod camp-test.cjs desktop，Chromium 生产版 390×844 触屏模拟与 1120×700 桌面均 PASS。使用只有原存档字段的测试数据，135 原木、精钢手斧、已发现水豚和金刚鹦鹉。建第一级剩 127 原木，分别触屏和键盘抛竿、咬钩收竿，均抓到霓虹灯鱼 1 条。升级至铁叉，扩建第一栏，入住水豚，喂鱼后鱼篓归零、图鉴保留 1，抚摸，建二级，返回雨林并刷新。等级、装备、住户保留，计时产出后领取至少 4 原木、1 彩羽。无页面异常、控制台错误或警告、失败请求及运行时外部请求。日志 camp-phone.log、camp-desktop.log，截图 /mnt/data/house-{phone,desktop}.jpg 和 garden-{phone,desktop}.jpg。
- 本轮测试未穷举满级工坊、全部稀有渔获、每个物种、夜间灯笼与鱼塘布置组合，也未对新单文件在 file:// 下单独重测。实测为生产站点的低画质路径。单核 SwiftShader 画面更新明显慢于输入，不能据此声称实体设备帧率或所有画质均流畅。

## 上轮下一步（归档）
本轮功能、双端主循环及交付已完成，没有待修复的测试失败。会话到达安全交接点，不在这里启动新的改造。
1. 若要继续验收，在 /wzw/kanshu 运行 npm run preview -- --port 4180，或用浏览器打开 /mnt/data/amazon-forest.html。先核对上述新文件与实际工作区。按 E 就近互动，C 进入木屋，F 前往码头，Esc 收起或返回雨林。新玩家砍倒首棵红木后等 8 原木入账可建栈桥。
2. 下一次深化可优先覆盖三至八级木屋、四栏混养及夜间实机画质，复用 /tmp/amazon-test/camp-test.cjs 扩展验收。场景中点养殖园默认抚摸第一个住户，要单独选择其他伙伴请用照料面板。
3. 后续改动后重新补字、类型检查、构建、测试并更新独立交付文件。交接提示可用「请先阅读项目根目录的 HANDOFF.md，核对当前代码与进度后，直接从「下一步」继续完成剩余任务。」

## 关键约束与已排雷结论
营地入口提供远程快捷视角，返回时恢复原来的砍伐位置。养殖用本地时间，单个住户最多累计 90 轮，游戏存档不依赖服务器。鱼篓、图鉴和住户分别保存，消耗渔获时先用低价鱼，只有无鱼时喂果实。保持 vite.config.js 的 base: './'。单核软件渲染会延迟，需要保留 ForestCache 动态层和低档降级。新增文案要重新生成 src/ui/jungle.woff2。旧版存档键为 amazon-forest-save-1，pending 是尚未飞入的原木奖励。

---

## 上轮天气与动物目标
实现手动与自动渐变天气、降雨风场与雷虹、雨林动物互动、持久图鉴与巨树慢镜。保持纯本地资源、旧存档、相对部署路径和低画质核心玩法，类型、构建、双端浏览器及长运行验证通过。

## 本轮里程碑
- [x] A. 天气控制、风雨、湿光、闪电雷声、雾与彩虹，接入模式和存档。
- [x] B. 分层动物、惊飞与拾取、发现提示和图鉴，巨树镜头与效果，补字。
- [x] C. 核对低画质、生产版双端实测、长期资源占用，更新交付。

## 本轮已完成改动与验证
- A. src/world/weather.ts Weather.select/tick、world.ts illuminate、light.ts Drifts 创建五段渐变、阵风、雨圈水花、雾、雷光与彩虹。src/game/cache.ts、game.ts 接入缓存与雷声，src/audio/forest.ts 动态风雨与延迟雷声，src/game/data.ts 和 src/ui/{hud.ts,icons.ts,style.css} 增加六项天气与闪光开关。首次 tsc 报 TS2749（V 是值），改用 T.Vector3 后 npx tsc --noEmit 通过。新存档默认动态，老存档索引 0–2 保留。

- B. src/world/animals.ts 的 Animals、fieldGuide 和模型实现鸟群栖息与惊飞、幸运彩羽、浅泳水豚、箭毒蛙、树懒，配合 src/world/world.ts 的闪蝶和萤火。src/game/{data.ts,game.ts,effects.ts} 接入发现存档、彩羽补发、巨树慢镜、尘雾，src/audio/forest.ts 合成鸟鸣和蛙声。src/ui/{hud.ts,style.css,jungle.woff2} 实现提示、环境图鉴及补字。npx tsc --noEmit、git diff --check 通过，font.py 仅报告换行未收录。

- C. npx tsc --noEmit、npm run build、git diff --check 全部通过。Vite 7.3.8 构建 26 个模块，主入口 175.49 kB，保留 vite.config.js 的 base: './'，运行时无外部资源。/tmp/amazon-test/eco-images.py 检查本地字库覆盖 353 个中文与标点字符，缺失 0。图片工具在此环境只返回占位符，截图通过像素统计和 DOM 联合核对。
- C. /tmp/amazon-test 下 bash runprod ecoplay.cjs phone 与 bash runprod ecoplay.cjs desktop 均通过。Playwright + Chromium 158 生产版触屏模拟 390×844 流畅画质、桌面 1120×700 均衡画质。首击 6 → 5、惊鸟、发现存档、六个天气选项、七项图鉴、手动雷暴与初霁、切回自动均通过，无页面错误、控制台报错或警告、失败请求或外部请求。截图 /mnt/data/eco-phone3.jpg、eco-phone4.jpg、eco-desktop3.jpg、eco-desktop4.jpg，3 为雷暴，4 为初霁。手机两张 RGB 均值分别为 84/96/89 和 124/116/83，桌面为 79/97/94 和 117/117/86。
- C. bash withdev ecoplay.cjs logic 首次测试直接调用 Tree.damage 绕过了 Game.impact 的奖励登记且采样太早，造成测试 pending=-45、slow=false。改由命中流程驱动并在倾倒 1.16 秒时采样后通过。开发版步进跳过绘制，四轮晴、雾、阵雨、雷暴、初霁循环，雷声回调 6 次，彩虹透明度峰值 0.59，场景对象四次均为 410。降档时雨圈 144 → 36，保留两只鸟、三只蛙、河岸水豚、树懒和昆虫。固定随机数验证彩羽 +3，全部七种动物发现、巨树慢镜、奖励与原木清空通过。另四轮各 122 秒模拟后强制 GC，JS 堆字节 5683688、5690516、5699860、5706288，未见显著累积。该检查不覆盖长期显存泄漏。软件渲染器仅一核，重绘和大幅转场仍可能慢，未实测真机 FPS 或真人听感。
- C. /mnt/data/amazon-forest.html 离线版由 node /tmp/amazon-test/offline.cjs 重建，ecoplay.cjs offline 用 file:// 打开并通过首击、动物发现与无网络请求验证。amazon-pages.zip 为最新 dist 和本地许可，amazon-source.zip 为源码和交接文档，两个归档均通过校验。测试脚本和日志在 /tmp/amazon-test，非游戏依赖，验收服务已退出。

## 上轮使用说明
本轮 A、B、C 已完成，无待修复的自动测试失败。可直接打开 /mnt/data/amazon-forest.html，或运行 npm run dev -- --port 5180。点击右上角雨林环境选择天气，向下滚动查看图鉴。默认动态流转一轮约 122 秒，老存档保留手动偏好。闪电亮光、震动与慢镜可以在设置中关闭。离线版和站点存档独立。
后续若继续优化，优先用真机测雷暴、镜头转场与长时显存，并检查耳机和外放平衡。交接提示为「请先阅读项目根目录的 HANDOFF.md，核对当前代码与进度后，直接从「下一步」继续完成剩余任务。」

---

## 上轮目标与验收标准
保留现有离线第一人称砍树、双模式、六件工具和旧存档，交付有精准暴击、落地与拾取反馈、稀有奖励、清晰成长和响应式引导的精美雨林小游戏。验收要求为 npx tsc --noEmit 和 npm run build 零报错，Playwright + Chromium 生产版桌面与触屏实玩、截图检查、无页面错误及外部依赖。

## 优化诊断（本轮开始前的基线）
- 已读上一版交接、src 全部源码与工程配置。基线有五类树、藤蔓、河流、四时段三天气、Web Audio、商店、再生和低核心深度缓存。保留玩法与存档键 amazon-forest-save-1。
- 现有焦点只按水平角与距离判断，准星固定且与鼠标偏移、实际切口分离。按下立即挥斧会误判转身，手机隐藏所有快捷提示。攻击被遮挡或靠近边界时需测自动导航。
- 近景树皮有平直的重复斑块，受击区域纹理少，水面由平面与同向平移的三角纹构成，光柱有硬边。手机视野窄，低核心缓存会冻结静态层。
- 无甜点暴击、稀有树或称号。倒树无回弹，原木沿直线缩小，拾取音高随机。狂热只有边缘染色，切换时的提示与耐久栏可能重叠。中文本地字集需要随新文案补全。

## 升级规划
- [x] 1. 核心交互。统一树干锁定、投影标记、拖动与选树，精准点击与节奏暴击、稀有树和成长状态。
- [x] 2. 打击与收集。倒树惯性回弹、尘浪、弹跳弧线与拖尾，分层音效、拾取音阶、狂热强化。
- [x] 3. 美术与界面。树皮和植被、光束、流动水面与生态，优化开局构图、桌面及触屏 HUD、成长展示和本地字集。
- [x] 4. 实测。开发版逻辑与压力测试、构建、生产预览双端实玩和截图检查，修复验收问题并标记完成。

## 已完成改动清单
- 0. 开工前在 HANDOFF.md 记录诊断与规划。上一版工程基于 Three.js 0.180、Vite 7 和 TypeScript，入口 src/main.ts，核心为 src/game/game.ts，场景在 src/world，界面在 src/ui，合成声音在 src/audio/forest.ts。

- 1. src/game/aim.ts 新增 Aim.pick 与 update，使用圆柱相交选树、投影受击点和脚下光环。src/game/input.ts 的 Input 区分轻点、按住和滑动。src/game/game.ts 的 move、impact、update 统一选树、节奏窗口、双倍伤害、镜头缓动和称号解锁。src/game/axe.ts 和 effects.ts 对齐斧刃与木屑。
- 1. src/world/land.ts 随机布置两棵黄金古树，src/world/tree.ts 的 gild、damage、tick 负责金色变体、木纹和再生抽取。src/game/data.ts 兼容旧存档，新增累计暴击与金树计数。src/ui/hud.ts、style.css、jungle.woff2 接入光圈、飘字、称号与帮助。

- 2. src/world/tree.ts 增加倾倒加速度、贴地角和阻尼回弹，src/game/cache.ts、game.ts 同步落地时间。src/game/effects.ts 增加落地散射、弹跳、金色粒子、分批磁吸，src/game/trails.ts 用一个动态缓冲绘制拾取弧线。
- 2. src/audio/forest.ts 的 hit、fever、crash、pickup、configure 分层合成木材共振、暴击、狂热低音、落地和连续拾取，限制并发音量。src/ui/hud.ts、style.css 加入狂热金边、速度线、减弱动画与声音确认。

- 3. src/world/light.ts 的 stream、lightShafts 和 Drifts 创建程序化林岸倒影、水面波纹、柔光、落叶与金树光点。src/world/world.ts 统一天气、光照和动态层。src/world/tree.ts、plants.ts、land.ts 细化树皮沟槽、苔藓、冠层、花叶和根部近景。
- 3. src/game/game.ts、aim.ts、axe.ts、input.ts 调整竖屏初距、视角、标签投影和斧柄，加入独立触屏挥斧。src/ui/hud.ts、icons.ts、style.css 实现首树两步提示、平滑耐久、升级提醒、称号进度、触屏双控与面板操作，jungle.woff2 已补字。

- 4. src/game/cache.ts 的 ForestCache.draw 缓存静止树冠并保留动态切口，倾倒和生长时更新整个树身。src/world/geo.ts 的 Batch.tiles 和 src/world/land.ts 按区域划分植被以便剔除视野外几何，src/world/world.ts 微调阴影负载。src/game/game.ts 限制渲染像素、复用移动向量，src/game/axe.ts 复用斧刃拖尾缓冲。src/ui/style.css 避免小屏提示与摇杆重叠，低核心关闭背景模糊。src/game/data.ts、game.ts 用 pending 支持倒树后未收完原木时刷新补发，旧存档仍有效。
- 4. dist/ 为最终 Vite 构建。/mnt/data/amazon-forest.html 为独立离线单文件，含本地字体、样式、代码及许可。/mnt/data/amazon-pages.zip 根层是可部署的 index.html、assets 和字体、引擎许可。/mnt/data/amazon-source.zip 为源码快照。未向外部服务发布，未修改 vite.config.js、依赖清单、旧的 .codex_last_message.txt 或现有存档键。

## 已运行验证与真实结果
- 基线 npm run dev -- --port 5180 --strictPort 启动，Chromium 1280×800 空格挥斧并成功截图 /tmp/amazon-test/before.jpg。容器仅一核，图像工具返回占位符，结合 Pillow 像素分析和 DOM 测量核验截图。

- 阶段 1 的 npx tsc --noEmit 通过。/tmp/amazon-test/sim.cjs 通过 Playwright 驱动开发版并加速逻辑，跳过绘制与音频。验证转身不挥刀、第一斧 6 → 5、点击弱点 5 → 3、倒树入账 8、自动切树、狂热、称号计数。第一次测试假设 22 秒内一定遇到金树，随机位置使该断言失败。调整为单独寻找金树后实测 133 → 175，购买精钢手斧 175 → 159。

- 阶段 1 的刷新与 390×844 控件边界检查也通过。阶段 2 的 npx tsc --noEmit、npm run build 通过。/tmp/amazon-test/physics.cjs 在 Chromium 实际启用 AudioContext 并分步运行逻辑，回弹角 1.620 → 1.539 弧度，暴击新增 56 木屑与 36 火花，6 根原木，拖尾缓冲出现 210 顶点，合计 8 原木。记录到拾取音高 392、440、494、523、587、659 Hz，断言全部通过。

- 阶段 3 的 npx tsc --noEmit 和 npm run build 通过。/tmp/amazon-test/shot.cjs 在 1280×800 用 Chromium 渲染新版水面、光束和落叶，无着色器异常。env/bin/python font.py 从本地字库重建，报告仅换行符未收录。

- 阶段 4 已完成。最终 npx tsc --noEmit、npm run build 及 git diff --check 均通过。Vite 7.3.8 构建 24 个模块，主 JS 139.73 kB，最大引擎分包 324.29 kB。index.html 资源路径均为 ./assets/。
- /tmp/amazon-test 下 bash runprod finalplay.cjs mobile 和 bash runprod finalplay.cjs desktop 均通过。Playwright + Chromium 158 生产预览 390×844 触屏模拟与 1280×800 键鼠，首击 6 → 5、点木纹 5 → 3、长按砍倒、8 原木、首个称号、六件工具、开关声音、连击模式、荧光之夜和微雨正常。无页面异常、崩溃、控制台报错或警告、失败请求及外部资源请求。结果见 touch4.log 和 desk4.log。
- bash withdev layout.cjs 初检发现 320×568 和 375×667 的提示条触碰摇杆。修复后复查 320×568、360×740、375×667、390×844、568×320、667×375、844×390、768×1024、1024×768、1280×800 的主控件边界、重叠及面板横向溢出，全部通过。第一轮夜景截图取帧过早，改为等待切换后连续提交 3 帧再截图。env/bin/python checks.py 验证 6 张截图的尺寸、对比度、目标区域颜色、日夜变化，字体 cmap 覆盖 272 个汉字及相关标点，缺失 0。/mnt/data/desktop-open.jpg、touch-mark.jpg、desktop-night.jpg 为实测截图。
- bash withdev stress.cjs 跳过渲染和音频，模拟每件工具连续使用 120 秒，六件合计砍倒 352 棵，未出现超过 6 秒的寻路停滞。释放后再运行 20 秒，18 棵树均恢复存活，原木、木屑、火花全清空。最后一轮性能改动后又执行 physics.cjs 通过。
- bash runprod finalextra.cjs 和直接打开 file:///mnt/data/amazon-forest.html 的 offline-test.cjs 均通过。测试强制使用非缓存渲染路径，模拟原木 9 加未收取 8，刷新结算 17，购买精钢手斧剩 1，空格砍伐耐久降到 4。本地独立 HTML 无网络请求。两个交付 ZIP 均完成完整性检查。

## 上轮交付
本轮开发与自动验收已完成，无未修复的自动测试失败。下载 /mnt/data/amazon-forest.html，用支持 WebGL 2 的浏览器直接打开。源码开发运行 npm run dev -- --port 5180，构建后用 npm run preview -- --port 4180。发布 GitHub Pages 时解压 amazon-pages.zip，将 index.html 和 assets 放在发布目录同一级。验收用服务已退出。

点击树干选树，按住鼠标、空格或右侧斧头连砍，点亮起的木纹可触发双倍伤害。WASD、方向键或左侧摇杆移动，拖动转身，滚轮缩放，B 商店，H 帮助，M 静音，Esc 关闭面板。

若后续继续优化，先在目标手机和桌面独显上采样实际帧率和温升，并用耳机和手机外放复核音量。交接提示可用「请先阅读项目根目录的 HANDOFF.md，核对当前代码与进度后，直接从「下一步」继续完成剩余任务。」

## 关键约束与已排雷结论
- 保留 vite.config.js 的 base: './'。不得依赖外部资源，保留 public/FONT-LICENSE.txt，程序生成模型和声音。新文案可在 /tmp/amazon-test 使用 env/bin/python font.py 从本地 Noto Sans SC 补字。
- 浏览器测试环境在 /tmp/amazon-test，使用 bash withdev 脚本名.cjs 启动，Chromium 路径 /tmp/chromium，依赖库位于 deps/usr/lib/x86_64-linux-gnu。SwiftShader 单核截图比真实 GPU 慢，保留渲染队列限制与低核心缓存，独立验证逻辑与可见渲染。
- 单核 SwiftShader 是软件渲染。benchmark.cjs 在 390×844 记录到优化前后首帧三角形数 604424 → 484767，静止缓存命中时 13130 → 4330。优化后软件渲染仍可能耗时数百毫秒，首帧和大幅转场可达数秒。没有实机帧率或真人听感结论，截图通过程序分析核验，未人工目视评分。
- /tmp/amazon-test 中的临时测试脚本、日志、离线导出脚本 offline.cjs 和字库仅用于本机验收，游戏不依赖该目录。离线文件和站点版各自保存进度。后续编辑源码后需重新构建，已导出的 ZIP、HTML 不会自动同步。
