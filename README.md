# zhang.beer

**中文** | [English](README.en.md)

**一张会立起来、变成 3D 小岛的网页。** 在线玩：**<https://zhang.beer>**（电脑和手机都可以）

[![网页里的字掉下来砸碎发送键，随后整张网页立起来变成一座岛](docs/demo.webp)](https://zhang.beer)

打开时是一张普通的作品页。拉到最下面点「进入 AI 时代」，在输入框里点「发送」，这张网页会原地立起来，变成一座能走、能跳、能玩的岛。

## 怎么玩

| 操作 | 电脑 | 手机 |
| --- | --- | --- |
| 走 | `W` `A` `S` `D` 或方向键 | 左手拖动 |
| 跳 | 空格 | 右手的跳跃按钮 |
| 写点什么 | 回车，写完发送 | 点下方输入框 |

- 岛上有六处作品，跟着箭头走，每处都有自己的玩法。
- 下方输入框写什么就来什么，比如「下雪」「鲸鱼」「彩虹桥」「天黑了」「麻将雨」。它靠关键词匹配，不联网，也不调用任何模型。

| 写「彩虹桥」 | 写「天黑了」 |
| --- | --- |
| ![小人面前架起一座彩虹桥](docs/bridge.jpg) | ![入夜以后的岛](docs/night.jpg) |

## 本地运行

需要 Node.js 20.19 以上或 22.12 以上。

```bash
npm install
npm run dev
```

打包用 `npm run build`，产物在 `dist/`，是纯静态文件，放到任何静态服务器都能用。

## 怎么做的

- 没有用前端框架，只依赖 [three.js](https://threejs.org)（渲染）和 [Rapier](https://rapier.rs)（物理）。
- 立体世界不是另做的一套场景：进入时从网页里量出每一块的位置、大小、颜色和文字，再照着搭出来。改了网页，岛也跟着变。
- 没有模型文件和音频文件，造型、海面、天空和音效都由代码生成。

```
index.html          网页内容
src/handmade.js     网页部分的动画和交互
src/phones.js       三台手机里的画面
src/page.js         从网页量出排版和颜色
src/game.js         进入流程、主循环、镜头和操作
src/hero.js         角色
src/phys.js         物理
src/sound.js        音效
src/world/build.js     搭出整座岛
src/world/stations.js  六处作品的玩法
src/world/summon.js    输入框能变出来的东西
src/world/shaders.js   海面、天空和地面花纹
tools/glyphs.py     从字体里取出用到的字
```

### 改了文字之后

网站只带了用到的那些字。加了新字要重新生成一次，否则新字会显示成别的字体，在立体世界里还可能缺字：

```bash
pip install fonttools brotli
npm install --no-save @fontsource/noto-sans-sc @fontsource/zcool-kuaile
npm run glyphs
```

只在立体世界里出现的字，写进 `tools/extra.txt`（标题字体）、`extra-b.txt`（粗体）或 `extra-r.txt`（常规）。

## 反馈

玩的时候遇到问题，或者想让输入框多认识一个词，欢迎[提 issue](https://github.com/acheding/zhang.beer/issues)。觉得有意思的话，点个 Star 能让更多人看到它。

## 授权

代码用 [MIT](LICENSE) 协议，可以随意使用和修改。下面这些不包含在内：

- **字体**：思源黑体（Noto Sans SC）和站酷快乐体，使用 SIL Open Font License 1.1，全文在 [`licenses/`](licenses)。`public/fonts/` 和 `src/glyphs.json` 都是从这两款字体里取出来的。
- **个人内容**：作品介绍、联系方式和 `public/qr/` 里的小程序码。拿去做自己的网站时请换掉。
- **角色形象**：参考了 Claude 的像素小人，形象归 Anthropic 所有。本项目与 Anthropic 无关。
