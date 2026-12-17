// Adapted from Q序列's whole-caption line wrapper.
const graphemes = new Intl.Segmenter('und', { granularity: 'grapheme' });
const words = new Intl.Segmenter('und', { granularity: 'word' });
const punctuation = /^[，,、；;：:。！？!?.]$/u;
const closing = /^[，,。.!?！？;；:：、)\]】）”’»]$/u;
const digit = /^\p{Nd}$/u;

function checkWidth(width) {
  if (!Number.isSafeInteger(width) || width < 1) {
    throw new RangeError('Width must be a positive integer.');
  }
}

function wrapLine(line, width, eol) {
  const text = line.trim();
  const units = Array.from(graphemes.segment(text), part => part.segment);
  if (units.length <= width) return line;
  const ends = new Set(Array.from(words.segment(text), w => w.index + w.segment.length));
  let offset = 0;
  const breaks = units.map(unit => ends.has(offset += unit.length));
  const lines = [];
  const low = Math.max(1, Math.floor(width * 0.35));
  const high = width + Math.ceil(width * 0.2);

  for (let start = 0; start < units.length;) {
    const target = start + width;
    if (target >= units.length) {
      lines.push(units.slice(start).join(''));
      break;
    }
    // Favor punctuation near the target, except within numbers.
    let cut = 0;
    for (let i = start + low - 1; i < Math.min(start + high, units.length); i++) {
      if (!punctuation.test(units[i])) continue;
      if (digit.test(units[i - 1]) && digit.test(units[i + 1])) continue;
      if (!cut || Math.abs(i + 1 - target) <= Math.abs(cut - target)) cut = i + 1;
    }
    if (!cut) {
      cut = target;
      while (cut > start && !breaks[cut - 1]) cut--;
      if (cut === start) {
        cut = target;
        while (cut < units.length && !breaks[cut - 1]) cut++;
      }
    }
    while (cut < units.length && closing.test(units[cut])) cut++;
    lines.push(units.slice(start, cut).join('').trim());
    start = cut;
    while (start < units.length && !units[start].trim()) start++;
  }
  return lines.join(eol);
}

export function wrapText(text, width = 40) {
  checkWidth(width);
  const eol = text.match(/\r\n?|\n/)?.[0] ?? '\n';
  return text.split(/\r\n?|\n/).map(line => wrapLine(line, width, eol)).join(eol);
}

const timing = /^(\d{2,}:[0-5]\d:[0-5]\d,\d{3})[ \t]+-->[ \t]+(\d{2,}:[0-5]\d:[0-5]\d,\d{3})(?:[ \t].*)?$/;
const markup = /<[^>]*>|\{\\[^}]*\}/u;

export function wrapSrt(source, width = 40) {
  checkWidth(width);
  const bom = source.startsWith('\uFEFF') ? '\uFEFF' : '';
  const text = source.slice(bom.length);
  const eol = text.match(/\r\n?|\n/)?.[0] ?? '\n';
  if (/[\r\n]/.test(text.split(eol).join(''))) throw Error('Mixed line endings.');
  const lines = text.split(eol);
  let count = 0;
  for (let i = 0; i < lines.length;) {
    if (!lines[i].trim()) { i++; continue; }
    const first = i;
    if (/^\d+$/.test(lines[i].trim())) i++;
    if (!timing.test(lines[i]?.trim() ?? '')) throw Error('Invalid timing at line ' + (i + 1));
    const start = ++i;
    while (i < lines.length && lines[i].trim()) {
      if (timing.test(lines[i].trim())) throw Error('Missing separator before line ' + (i + 1));
      i++;
    }
    if (i === start) throw Error('Empty cue at line ' + (first + 1));
    if (!lines.slice(start, i).some(line => markup.test(line))) {
      for (let j = start; j < i; j++) lines[j] = wrapLine(lines[j], width, eol);
    }
    count++;
  }
  if (!count) throw Error('No subtitles found.');
  return bom + lines.join(eol);
}
