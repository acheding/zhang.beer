# zhang.beer

[中文](README.md) | **English**

**A web page that stands up and becomes a 3D island.** Play it at **<https://zhang.beer>** (desktop and mobile).

[![A character falls out of the headline and smashes the send button, then the whole page stands up and becomes an island](docs/demo.webp)](https://zhang.beer)

It opens as an ordinary portfolio page. Scroll to the bottom and click 「进入 AI 时代」 ("Enter the AI era"), or click 「发送」 ("Send") next to the input box. The page then stands up in place and turns into an island you can walk, jump and play on. The site itself is in Chinese.

## How to play

| Action | Desktop | Mobile |
| --- | --- | --- |
| Walk | `W` `A` `S` `D` or arrow keys | Drag with your left hand |
| Jump | Space | Jump button on the right |
| Make something appear | Enter, type, send | Tap the input box at the bottom |

- There are six works on the island. Follow the arrow; each one plays differently.
- Type a word and it appears. English words such as `snow`, `whale`, `rainbow`, `night`, `cat` and `rocket` work too. This is plain keyword matching: no network requests and no AI model.

| Type 「彩虹桥」 (rainbow bridge) | Type 「天黑了」 (night falls) |
| --- | --- |
| ![A rainbow bridge in front of the character](docs/bridge.jpg) | ![The island at night](docs/night.jpg) |

## Run it locally

Requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

`npm run build` writes plain static files to `dist/`, which any static server can host.

## How it works

- No front-end framework. The only runtime dependencies are [three.js](https://threejs.org) for rendering and [Rapier](https://rapier.rs) for physics.
- The 3D world is not a separate scene. On entry, the code measures the position, size, colour and text of every block on the page and builds the island from those measurements. Change the page and the island changes with it.
- There are no model files and no audio files. Shapes, sea, sky and sound effects are all generated in code.

The [Chinese README](README.md) has a file-by-file guide and explains how to regenerate the font subset after changing text.

## Feedback

Found a bug, or want the input box to learn a new word? [Open an issue](https://github.com/acheding/zhang.beer/issues). If you enjoyed it, a star helps other people find it.

## License

The code is [MIT](LICENSE). This does not cover:

- **Fonts**: Noto Sans SC and ZCOOL KuaiLe, under the SIL Open Font License 1.1 (full text in [`licenses/`](licenses)). `public/fonts/` and `src/glyphs.json` are derived from them.
- **Personal content**: descriptions of the works, contact details and the mini-program codes in `public/qr/`. Please replace them if you reuse the site.
- **The character**: inspired by Claude's pixel mascot, which belongs to Anthropic. This project is not affiliated with Anthropic.
