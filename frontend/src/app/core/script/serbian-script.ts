export type Script = 'lat' | 'cir';

const LATIN_TO_CYRILLIC: Record<string, string> = {
  a: 'а', b: 'б', c: 'ц', č: 'ч', ć: 'ћ', d: 'д', đ: 'ђ', e: 'е', f: 'ф', g: 'г', h: 'х', i: 'и', j: 'ј', k: 'к',
  l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', r: 'р', s: 'с', š: 'ш', t: 'т', u: 'у', v: 'в', z: 'з', ž: 'ж',
  A: 'А', B: 'Б', C: 'Ц', Č: 'Ч', Ć: 'Ћ', D: 'Д', Đ: 'Ђ', E: 'Е', F: 'Ф', G: 'Г', H: 'Х', I: 'И', J: 'Ј', K: 'К',
  L: 'Л', M: 'М', N: 'Н', O: 'О', P: 'П', R: 'Р', S: 'С', Š: 'Ш', T: 'Т', U: 'У', V: 'В', Z: 'З', Ž: 'Ж',
};

const DIGRAPHS: Record<string, string> = {
  lj: 'љ', Lj: 'Љ', LJ: 'Љ', nj: 'њ', Nj: 'Њ', NJ: 'Њ', dž: 'џ', Dž: 'Џ', DŽ: 'Џ',
};

const CYRILLIC_TO_LATIN: Record<string, string> = {
  ...Object.fromEntries(Object.entries(LATIN_TO_CYRILLIC).map(([latin, cyrillic]) => [cyrillic, latin])),
  љ: 'lj', њ: 'nj', џ: 'dž', Љ: 'Lj', Њ: 'Nj', Џ: 'Dž',
};

const SPLIT_DIGRAPH = ['injek', 'konjug', 'konjunk', 'vanjez', 'nadži', 'nadžn', 'nadžd', 'podžup', 'podžan', 'odživ'];

const KEEP_WORDS = new Set(
  [
    'facebook', 'instagram', 'google', 'viber', 'tiktok', 'zoom', 'moodle', 'teams', 'office', 'microsoft', 'gmail',
    'android', 'iphone', 'ios', 'apple', 'linkedin', 'chrome', 'pdf', 'docx', 'xlsx', 'jpg', 'png', 'url', 'html',
    'api', 'jwt', 'rss', 'fide', 'fiba', 'fifa', 'uefa', 'ehf', 'fivb', 'iaaf', 'ok', 'online', 'e-mail', 'email',
  ],
);

const PROTECTED = new RegExp(
  [
    String.raw`(?:https?:\/\/|www\.)[^\s<>"']+`,
    String.raw`[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}`,
    String.raw`\b[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.(?:rs|com|org|net|srb|ba|me|info|io|eu|edu|gov)\b(?:\/[^\s<>"']*)?`,
  ].join('|'),
  'gu',
);

const ROMAN = /^(?=[IVX]{2,}$|[VX]$)X{0,3}(IX|IV|V?I{0,3})$/;

const HAS_LATIN = /[a-zA-ZčćđšžČĆĐŠŽ]/;

const HAS_CYRILLIC = /[Ѐ-ӿ]/;

function wordToCyrillic(word: string): string {
  const lower = word.toLowerCase();
  if (KEEP_WORDS.has(lower) || /[qwxy]/i.test(word) || ROMAN.test(word)) {
    return word;
  }
  const split = SPLIT_DIGRAPH.find((part) => lower.includes(part));
  let result = '';
  for (let index = 0; index < word.length; index++) {
    const pair = word.slice(index, index + 2);
    const breaks = split !== undefined && lower.indexOf(split) <= index && index < lower.indexOf(split) + split.length - 1 && /^(nj|dž|lj)$/i.test(pair);
    if (!breaks && DIGRAPHS[pair]) {
      result += DIGRAPHS[pair];
      index++;
      continue;
    }
    result += LATIN_TO_CYRILLIC[word[index]] ?? word[index];
  }
  return result;
}

function convertPlain(text: string): string {
  return text.replace(/[\p{L}-]+/gu, (token) =>
    token
      .split('-')
      .map((part) => (KEEP_WORDS.has(token.toLowerCase()) ? part : wordToCyrillic(part)))
      .join('-'),
  );
}

export function toCyrillic(text: string): string {
  if (!HAS_LATIN.test(text)) {
    return text;
  }
  let result = '';
  let last = 0;
  for (const match of text.matchAll(PROTECTED)) {
    result += convertPlain(text.slice(last, match.index)) + match[0];
    last = match.index + match[0].length;
  }
  return result + convertPlain(text.slice(last));
}

export function toLatin(text: string): string {
  if (!HAS_CYRILLIC.test(text)) {
    return text;
  }
  let result = '';
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    const latin = CYRILLIC_TO_LATIN[char];
    if (latin === undefined) {
      result += char;
      continue;
    }
    if (latin.length > 1) {
      const neighbours = (text[index + 1] ?? '') + (text[index - 1] ?? '');
      const upperWord = /[\p{Lu}]/u.test(neighbours) && !/[\p{Ll}]/u.test(neighbours);
      result += upperWord ? latin.toUpperCase() : latin;
      continue;
    }
    result += latin;
  }
  return result;
}

export function convertScript(text: string, script: Script): string {
  return script === 'cir' ? toCyrillic(text) : toLatin(text);
}
