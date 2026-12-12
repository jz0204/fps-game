# 沉潮　/　ECHO BELOW

![弧光站日落，塔冠挡住了最后一条航道](docs/cover.jpg)

> 北大西洋，17:42。弧光站失联了。每隔六十秒，潮位表里就会传来同一串敲击声。仔细听，最后一下越来越快。

一部约半小时的中英双语单人第一人称射击游戏。作为回收员，你要从风暴中的浮港进入海下 212 米的声井，找出信号来源，带十三名失联人员回家。

**[在线游玩](https://jz0204.github.io/fps-game/)　·　[Play in English](https://jz0204.github.io/fps-game/?lang=en)　·　[下载单文件游戏](dist/Echo-Below.html)　·　[操作速查](PLAY.txt)　·　[制作与许可](CREDITS.md)**

**预告片 MP4　/　Official trailer**　[普通话版](dist/Echo-Below-Trailer.mp4)　·　[English dub](dist/Echo-Below-Trailer-EN.mp4)

Select **English** in the top right of the main menu or open **Settings → Language** while paused. Your choice carries over to the next session in the same browser. It changes the interface, objectives, subtitles, radio voices and trailer without resetting your checkpoint. See [PLAY.txt](PLAY.txt) for the English quick start.

## 开始行动

1. 在 GitHub 文件页面用 **Download raw file** 保存 `Echo-Below.html`，再用新版 Chrome 或 Edge 打开。全部战役资源已经内嵌。建议使用硬件加速、横屏和耳机。
2. 想从主菜单观看成片，可将普通话版 `Echo-Below-Trailer.mp4` 和英文版 `Echo-Below-Trailer-EN.mp4` 保存在 HTML 旁边。游戏根据当前语言播放和下载相应版本。视频可独立播放，长 **48 秒**，1080p / 24 fps，H.264 视频，立体声 AAC 音频，含简中和英文两条可选字幕。也可下载 [中文字幕](tools/zh-Hans.srt) 或 [English SRT](tools/en.srt)。
3. 选择「开始行动」，沿青色菱形前进。左上角显示当前目标。每个区域开始时自动保存，可在「章节选择」回到已解锁的章节。请使用同一浏览器和文件路径继续游戏。若浏览器限制本地存储，建议用下文的本地服务启动。
4. 点击主菜单右上角的 **English** 或 **简体中文** 切换界面、任务、字幕和配音。暂停后也可以在「设置与操作 → 语言」中切换，不会重置当前任务。分享链接时可以加上 `?lang=en` 或 `?lang=zh` 指定启动语言。
5. 「设置与操作」提供剧情、标准、深潜三档难度，可调节曝光、语音、灵敏度及镜头晃动。游戏有雷电和闪光效果，对闪光敏感请谨慎游玩。

## 从浮港到声井

| 章节 | 地点 | 行动 |
| --- | --- | --- |
| 01　风暴登陆 | 北堤与装卸栈桥 | 重新接通升降机，截获求救码 |
| 02　冷却回路 | 泵站 | 同步两台涡轮，护送熔芯 |
| 03　天线之海 | 阵列桥 | 穿越涌水区，解除信号压制 |
| 04　水下花园 | 生态舱 | 穿过藻池，送出种子样本 |
| 05　深渊来电 | 海底声井 | 调回液压锁，启动救生舱 |
| 06　最后的潮汐 | 弧光塔 | 恢复航标，指引救援船归航 |

战役包含 **24 个区域、66 个任务目标、两场多阶段首领战**，穿插潜航、风暴和救援场景。岚与林通过 49 段对白的普通话或英语合成配音和同步字幕引导行动。下图由游戏引擎在指定场景和视角下渲染。

| 浮港 | 水下花园 | 塔冠 |
| :---: | :---: | :---: |
| [![雨中的装卸栈桥](docs/deck.jpg)](docs/deck.jpg) | [![玻璃后的鱼群和海藻](docs/habitat.jpg)](docs/habitat.jpg) | [![日落时分的弧光塔](docs/crown.jpg)](docs/crown.jpg) |

## 操作

| 动作 | 键鼠 | 标准布局手柄 |
| --- | --- | --- |
| 移动 / 观察 | WASD / 鼠标 | 左 / 右摇杆 |
| 冲刺 / 跳跃 / 蹲伏 | Shift / 空格 / C | 按下左摇杆 / A / B |
| 开火 / 瞄准 | 左键 / 右键 | RT / LT |
| 充能 / 切换脉冲、弧光、聚焦 | R / 1–3 或滚轮 | RB / Y |
| 交互 / 扫描与干扰 | E / Q | X / LB |
| 暂停 / 全屏 | Esc 或 P / F | 菜单键暂停 |
| 跳过章节转场 | 空格 | A |

鼠标无法锁定时，可拖动视角，或用方向键观察、J 开火、K 瞄准。触屏横握，左侧摇杆推到底冲刺，右侧滑动转向。手柄用方向键选择，A 确认，B 返回。

- 控制台被锁定时，先清除附近的失控机器。校准频率时，等指针进入绿色区域再按交互键，完成三次即可。
- 护送时靠近运输车供电。守住信标时留在光环内。干扰波可以短暂瘫痪附近的机器。
- 「超高」画质使用超采样。默认开启自动调节，识别到软件图形设备时会切换到简化渲染。若想查看完整的材质、湿地反射和动态阴影，请使用支持 WebGL 2 的硬件加速浏览器。

## 从源码启动

源码用原生 JavaScript、WebGL 2 和 Web Audio 编写。安装 Node.js 22 或 24 后，在仓库根目录运行以下命令即可打开本地服务。启动服务和生成单文件均只依赖 Node.js 内置模块。

```sh
npm start
```

服务默认监听 `127.0.0.1:3000`，支持通过 `PORT` 指定端口。访问根目录进入源码版，访问 `/dist/Echo-Below.html` 检查打包版。预告片支持 HTTP 范围请求。单独保留 HTML 时，主菜单可通过游戏引擎实时重放分镜，流畅度及效果取决于设备。

### 部署到 Vercel

将 `jz0204/fps-game` 导入 Vercel，项目根目录保留为仓库根目录。[vercel.json](vercel.json) 指定静态构建命令 `npm run build:site` 和发布目录 `site`。构建只用 Node.js 内置模块，无需安装开发依赖或配置密钥。

网站在根路径启动游戏。两版预告片分别位于 `/dist/Echo-Below-Trailer.mp4` 和 `/dist/Echo-Below-Trailer-EN.mp4`。点击观看时才加载对应语言的影片。浏览器存档按网站域名保存，建议一直使用同一域名。不要将 Vercel 认领链接写进公开文档或提交到仓库。

`npm run test:site` 会构建并检查发布目录，验证主菜单、游戏操作、旧存档兼容性、双语切换、配音、预告片播放与下载。发布目录由构建生成，无需提交到 Git。

### 构建和测试

```sh
npm ci
npm run build
npm test
npm run test:balance
npm run test:browser
```

- `npm test` 检查任务状态、移动碰撞、章节存档、片段与镜头，并让自动玩家用常规输入跑完 24 个区域。标准难度固定种子下，行动约 26 分 23 秒，完整转场约 2 分 12 秒，合计 **28 分 36 秒**。这是程序模拟的节奏参考，真人路线、重试和跳过转场会改变耗时。
- `npm run test:balance` 覆盖不同模拟步长、随机种子和全部难度。`npm run test:browser` 在 Chromium 中验证四档着色器、软件渲染、音频、读档、键鼠、多点触控、模拟手柄、断网操作和电影播放。截图位于 `.cache/checks/`。
- 浏览器脚本优先使用 `CHROME_PATH`，其次查找 `/usr/bin/chromium`。若没有本机 Chromium，可先运行 `npx playwright install chromium`。完整视频播放测试需浏览器能解码 H.264 和 AAC。建议安装思源黑体或 Noto Sans CJK，确保中文显示正确。
- 运行 `npm run release` 重新构建 HTML，验证两个版本的音视频与各自的两轨字幕并打包为 `dist/Echo-Below.zip`。需要 Python 3、FFmpeg 和 ffprobe。可通过 `npm run release -- /path/to/Echo-Below.zip` 指定路径。

### 预告片与资源

`src/film.js` 编排 13 个三维镜头和 3 张字幕卡。镜头在与战役共用的场景中按时间采样，第一人称片段保留游戏视角。单独编排了出场和动作。每版的配乐、环境声和对应语言的无线电对白混为 48 kHz 立体声。默认生成普通话版。在下列命令前添加 `FILM_LANG=en` 可生成英文版，两个版本的帧缓存分开保存。

```sh
npm run score
npm run film
```

- 资源已经随仓库提供。上面第一步仅用于重制配乐，依赖 Python 3、NumPy、SciPy 和 FFmpeg，写入 `.cache/master.wav` 和游戏内的 MP3。没有 WAV 时，拍摄脚本会使用已有的 MP3。
- 第二步需要 Chromium、中文字体和带 libx264 的 FFmpeg。完整拍摄为 1,152 帧，使用软件渲染时可能超过一小时。缓存路径会打印到终端，中断后重复执行可以续拍。已有完整帧序列时，可用 `FRAME_DIR=缓存目录 ENCODE_ONLY=1 npm run film` 重新编码。
- `npm run title` 和 `npm run stills` 分别重建菜单静帧和宣传图。`npm run props` 会联网获取 Poly Haven 道具并用 curl、ImageMagick 与 meshoptimizer 转换。`python3 tools/footsteps.py` 获取并校验脚步音效源文件。
- 重制语音需安装 `sherpa-onnx==1.13.8`、NumPy、SciPy 和 FFmpeg，普通话版将 [Kokoro 1.1 模型](https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-multi-lang-v1_1.tar.bz2) 解压到 `.cache/voice/kokoro-multi-lang-v1_1/`，再运行 `python3 tools/radio.py`。英文版将 [Kokoro 1.0 模型](https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-multi-lang-v1_0.tar.bz2) 解压到 `.cache/voice/kokoro-multi-lang-v1_0/`，运行 `python3 tools/radio.py --english`。两种语言的语音成品均已附带，游玩时无需模型。

资源来源、改编和授权见 [CREDITS.md](CREDITS.md)。

## 许可

本项目的原创游戏代码采用 [MIT 许可证](LICENSE)。第三方素材的来源与许可见[制作资料与授权](CREDITS.md)。
