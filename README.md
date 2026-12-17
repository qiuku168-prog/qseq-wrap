# qseq-wrap

Reflow long subtitle lines without moving a single timestamp. This standalone
tool adapts the line-wrapping logic from Q序列 for UTF-8 SubRip files.
It runs locally with Node.js 22 or newer and has no package dependencies.

## Try it

Download and extract the repository. Run these commands in the extracted folder.

```sh
node cli.mjs example.srt wrapped.srt 16
node --test wrap.test.mjs
```

The optional width defaults to 40 Unicode grapheme clusters. Use a fresh
output filename each time. The CLI refuses to overwrite existing files.

For example, with a target of 16, the first English line in the sample starts as

```text
The rain stopped. One light stayed on.
```

The result keeps the Chinese line in the same cue.

```srt
1
00:00:01,120 --> 00:00:04,960
雨停了，站台上只剩下最后一盏灯。
The rain stopped.
One light stayed on.
```

## Use in JavaScript

```js
import { wrapText, wrapSrt } from './wrap.mjs';

console.log(wrapText('天黑了，灯亮了。', 5));
const srt = '1\n00:00:00,250 --> 00:00:03,000\nHello world.';
console.log(wrapSrt(srt, 5));
```

## Behavior and limits

- Existing lines stay separate, so bilingual subtitles keep their language order.
  The wrapper prefers nearby punctuation, then word boundaries. Long words can
  exceed the target. The width is neither a pixel measurement nor a line count limit.
- Cue numbers, timing lines, separators, consistent line endings and a UTF-8 BOM
  are preserved. Spaces at new line breaks are trimmed. The tool skips cues
  containing HTML-like tags or ASS-style override blocks.
- Use comma millisecond timestamps such as `00:00:01,250`. Mixed line endings
  and missing timing lines are rejected. The tool does not check reading speed,
  overlaps or chronological order. Review line count in your target player.
- Word breaks can vary with the ICU version bundled with Node.js.

## 中文说明

这是从 Q序列拆出的独立字幕换行工具。适用于 UTF-8 编码的 SRT 字幕，支持中英双语。
只在原有字幕行内增加换行，保留编号、时间码和原有分行。无需安装依赖，字幕留在本机。

安装 Node.js 22 或更新版本，下载并解压本仓库，在目录内打开终端运行

```sh
node cli.mjs "原字幕.srt" "换行后.srt" 18
```

最后的数字是每行的目标字数，默认 40。工具优先在标点和单词边界换行，长单词可能超长。
已存在的输出文件不会被覆盖。带格式标签的字幕块会原样保留。工具不限制每条字幕的行数，
导入剪辑软件后请检查画面是否能容纳换行后的字幕。

## Contributing

Run `node --test wrap.test.mjs` before opening a pull request. For a bug report,
include your Node.js version, width, a short invented example and expected line
breaks. Keep private or copyrighted subtitles out of issues.

[MIT license](LICENSE)
