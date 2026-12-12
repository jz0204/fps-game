# 《沉潮》 · 制作资料与授权

弧光站、人物、对白、关卡、机械角色、运镜和音乐为《沉潮 / ECHO BELOW》创作。预告片使用本作的三维场景、灯光、粒子和第一人称视角，按分镜安排出场和动作。画面包含为本作生成的冰川远景 `assets/range.png`。菜单静帧和宣传图由游戏引擎渲染。

## 环境与材质

下列环境图、材质和三维道具均由 [Poly Haven](https://polyhaven.com/license) 按 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 提供。游戏本地保存转换过的天空图、颜色贴图、法线贴图和简化网格。原作者的署名列在下方。

| 来源 | 作者 | 游戏中的用途 |
|---|---|---|
| [Kloofendal Overcast Pure Sky](https://polyhaven.com/a/kloofendal_overcast_puresky) | Greg Zaal | 阴天天空 |
| [Industrial Sunset 02 Pure Sky](https://polyhaven.com/a/industrial_sunset_02_puresky) | Sergej Majboroda、Jarod Guest | 落日天空 |
| [Blue Metal Plate](https://polyhaven.com/a/blue_metal_plate) | Rob Tuytel | 蓝钢板和法线细节 |
| [Metal Plate 02](https://polyhaven.com/a/metal_plate_02) | Rob Tuytel | 甲板和沟槽 |
| [Green Metal Rust](https://polyhaven.com/a/green_metal_rust) | Rob Tuytel | 锈蚀 |
| [Concrete Floor Painted](https://polyhaven.com/a/concrete_floor_painted) | Rob Tuytel | 舱壁及地面磨损 |

## 工业道具

`tools/props.mjs` 从源文件生成 `assets/equipment.bin` 和三张共享纹理图集。源资源的 ID 保留了发布时的拼写与大小写。

| Poly Haven 资源 | 作者 |
|---|---|
| [concrete_road_barrier](https://polyhaven.com/a/concrete_road_barrier) | Amal Kumar |
| [concrete_road_barrier_02](https://polyhaven.com/a/concrete_road_barrier_02) | Amal Kumar |
| [barrel_03](https://polyhaven.com/a/barrel_03) | Serhii Khromov |
| [Barrel_01](https://polyhaven.com/a/Barrel_01) | Jorge Camacho |
| [portable_generator](https://polyhaven.com/a/portable_generator) | James Ray Cock |
| [metal_tool_chest](https://polyhaven.com/a/metal_tool_chest) | Yann Kervran、John Hutcheson |
| [utility_box_01](https://polyhaven.com/a/utility_box_01) | James Ray Cock |
| [utility_box_02](https://polyhaven.com/a/utility_box_02) | James Ray Cock |
| [power_box_01](https://polyhaven.com/a/power_box_01) | Rico Cilliers、Yann Kervran |
| [wooden_crate_02](https://polyhaven.com/a/wooden_crate_02) | James Ray Cock、Jurita Burger |
| [industrial_storage_cart](https://polyhaven.com/a/industrial_storage_cart) | Jule Bielitz |
| [industrial_microscope](https://polyhaven.com/a/industrial_microscope) | Lukas Walzer |
| [metal_toolbox](https://polyhaven.com/a/metal_toolbox) | Mateusz Sadek |
| [fire_alarm](https://polyhaven.com/a/fire_alarm) | Slinc |
| [industrial_pastic_container](https://polyhaven.com/a/industrial_pastic_container) | Galo Benivegna |
| [metal_jerrycan_green](https://polyhaven.com/a/metal_jerrycan_green) | Ulan Cabanilla |

## 脚步声

`assets/steps.mp3` 根据 congusbongus 在 OpenGameArt 发布的 [Footsteps on different surfaces](https://opengameart.org/content/footsteps-on-different-surfaces) 制作。下列原始录音、该素材包及本作的脚步采样改编均按 [Creative Commons Attribution 3.0 Unported](https://creativecommons.org/licenses/by/3.0/) 授权。选用了硬地、金属、涉水和机械声，对片段做了电平调整、淡入淡出、拼接与 MP3 转码。运行时会改变声像和速度。

| 录音 | 作者 |
|---|---|
| [footstep-concrete.wav](https://freesound.org/people/swuing/sounds/38873/) | swuing |
| [fboots on aluminum ladder 01](https://freesound.org/people/Eelke/sounds/462598/) | Eelke |
| [Water Footsteps](https://freesound.org/people/EminYILDIRIM/sounds/608663/) | EminYILDIRIM |
| [Robotic mechanic step sounds](https://archive.org/details/Berklee44Barkovich) | Lee Barkovich |

单文件游戏内的「设置与操作 → 制作与许可」也保留了署名和授权链接。

## 语音、音乐与开发工具

- 岚和林的普通话对白使用 [Kokoro-82M v1.1 中文版](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh)，英文对白使用 [Kokoro-82M v1.0](https://huggingface.co/hexgrad/Kokoro-82M) 的预设合成声音。两版均经 [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) 生成，使用 `tools/radio.py` 做时长和无线电效果处理。这两个项目使用 Apache 2.0 许可。成品只含音频。
- `tools/score.py` 合成预告片的立体声配乐和声音效果。战役环境音、交互提示与动态乐曲由 `src/sound.js` 实时生成。
- [meshoptimizer](https://github.com/zeux/meshoptimizer) 用于简化道具网格，[Playwright](https://playwright.dev/) 用于浏览器测试和离线逐帧拍摄，[FFmpeg](https://ffmpeg.org/) 用于媒体编码和校验。游戏运行时无需安装这些工具。
