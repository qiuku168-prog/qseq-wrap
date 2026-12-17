import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, writeFile, unlink, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { wrapText, wrapSrt } from './wrap.mjs';

const clock = '00:00:01,250 --> 00:00:04,000';
const cue = '7\n' + clock + '\nHello world.';
test('breaks at a Chinese comma and keeps closing marks with the phrase', () => {
  assert.equal(wrapText('天黑了，灯亮了。', 5), '天黑了，\n灯亮了。');
  assert.equal(wrapText('Hello!) Bye', 5), 'Hello!)\nBye');
});
test('protects decimals and long words', () => {
  assert.equal(wrapText('Price 3.14 today', 5), 'Price\n3.14\ntoday');
  assert.equal(wrapText('A verylongwordhere', 5), 'A\nverylongwordhere');
});
test('preserves graphemes and existing line boundaries', () => {
  assert.equal(wrapText('👨‍👩‍👧‍👦🍋\ne\u0301 🐦', 1), '👨‍👩‍👧‍👦\n🍋\ne\u0301\n🐦');
});
test('keeps BOM, CRLF, blank separators, indexes and timestamps', () => {
  const input = ('\uFEFF' + cue + '\n\n\n12\n' + clock + '\n你好\n').replaceAll('\n', '\r\n');
  assert.equal(wrapSrt(input, 5), input.replace('Hello world.', 'Hello\r\nworld.'));
});
test('skips entire formatted cues', () => {
  for (const tag of ['<i>title</i>', '{\\an8}title']) {
    const original = cue + '\n' + tag;
    assert.equal(wrapSrt(original, 2), original);
  }
});
test('allows unnumbered cues and position metadata', () => {
  const s = clock + ' X1:12 X2:48\nHello world.';
  assert.equal(wrapSrt(s, 5), s.replace('Hello world.', 'Hello\nworld.'));
});
test('rejects malformed input and invalid widths', () => {
  for (const s of ['', '1\nbad timing\ntext', clock, cue + '\n' + cue, cue + '\r\n']) {
    assert.throws(() => wrapSrt(s));
  }
  for (const width of [0, -2, NaN, 1.5]) assert.throws(() => wrapSrt(cue, width));
});
test('CLI reads the example, refuses overwrites and rejects invalid UTF-8', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'qseq-wrap-'));
  const out = join(dir, 'result.srt');
  const bad = join(dir, 'invalid.srt');
  const fixture = fileURLToPath(new URL('./example.srt', import.meta.url));
  const cli = fileURLToPath(new URL('./cli.mjs', import.meta.url));
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
  t.after(async () => {
    for (const file of [out, bad]) {
      try { await unlink(file); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    }
    await rmdir(dir);
  });
  const result = run(fixture, out, '16');
  assert.equal(result.status, 0, result.stderr);
  const expected = await readFile(out, 'utf8');
  assert.match(expected, /The rain stopped\.\r?\nOne light stayed on\./);
  assert.equal(run(fixture, out).status, 1);
  assert.equal(await readFile(out, 'utf8'), expected);
  await writeFile(bad, Uint8Array.of(255));
  assert.equal(run(bad, out).status, 1);
  assert.doesNotMatch(run(bad, out).stderr, /already exists/);
});
