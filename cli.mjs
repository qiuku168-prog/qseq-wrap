#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import { wrapSrt } from './wrap.mjs';

const args = process.argv.slice(2);
const usage = 'Usage: node cli.mjs input.srt output.srt [width=40]';
if (args.length === 1 && ['-h', '--help'].includes(args[0])) {
  console.log(usage);
} else {
  try {
    const [input, output, width = '40'] = args;
    if (args.length < 2 || args.length > 3 || !/^\d+$/.test(width)) throw Error(usage);
    const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
    const result = wrapSrt(decoder.decode(await readFile(input)), Number(width));
    await writeFile(output, result, { flag: 'wx' });
  } catch (error) {
    console.error(error.code === 'EEXIST' ? 'Output already exists. Choose a new file.' : error.message);
    process.exitCode = 1;
  }
}
