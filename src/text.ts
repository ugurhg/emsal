import type { KararOzet } from './api';

const NAMED: Record<string, string> = {
  nbsp: ' ',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  laquo: '«',
  raquo: '»',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
  sect: '§',
  deg: '°',
};

export function decodeEntities(s: string) {
  return s.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (m, code: string) => {
    if (code[0] === '#') {
      const n = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 ? String.fromCodePoint(n) : m;
    }
    return NAMED[code.toLowerCase()] ?? m;
  });
}

/** Karar HTML'ini okunur paragraflara çevirir. */
export function htmlToParagraphs(html: string | undefined): string[] {
  if (!html) return [];
  let s = html.replace(/\r/g, '');
  s = s.replace(/<head[\s\S]*?<\/head>/gi, '');
  s = s.replace(/<(script|style)[\s\S]*?<\/\1>/gi, '');
  s = s.replace(/\n/g, ' ');
  s = s.replace(/<br\s*\/?>/gi, '\n');
  s = s.replace(/<\/(p|div|li|h[1-6]|tr|ul|ol|table)>/gi, '\n\n');
  s = s.replace(/<(p|div|ul|ol|table|tr|h[1-6])(\s[^>]*)?>/gi, '\n');
  s = s.replace(/<li[^>]*>/gi, '\n• ');
  s = s.replace(/<[^>]+>/g, '');
  s = decodeEntities(s);
  s = s.replace(/\t+/g, ' ').replace(/[ \u00a0]{3,}/g, '  ');
  // Yargıtay metinlerinde paragraflar çoğunlukla <br> ile ayrılır; her satır ayrı paragraf olur.
  return s
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && l !== '•');
}

export const plainText = (paragraphs: string[]) => paragraphs.join('\n\n');

/** Türkçe'ye uygun, uzunluğu koruyan küçük harfe çevirme. */
export function trLower(s: string) {
  let out = '';
  for (const ch of s) {
    if (ch === 'I') out += 'ı';
    else if (ch === 'İ') out += 'i';
    else {
      const l = ch.toLowerCase();
      out += l.length === ch.length ? l : ch;
    }
  }
  return out;
}

/** Arama ifadesinden vurgulanacak kelimeleri çıkarır. */
export function termsFrom(query: string): string[] {
  const cleaned = query.replace(/["'()*+\-~^]/g, ' ');
  const words = cleaned
    .split(/\s+/)
    .map((w) => trLower(w.trim()))
    .filter((w) => w.length >= 2 && !['ve', 'veya', 'and', 'or', 'not', 'ile'].includes(w));
  return Array.from(new Set(words)).sort((a, b) => b.length - a.length);
}

export type Seg = { t: string; hit: boolean };

export function highlight(text: string, terms: string[]): Seg[] {
  if (!terms.length || !text) return [{ t: text, hit: false }];
  const lower = trLower(text);
  const segs: Seg[] = [];
  let i = 0;
  let plainStart = 0;
  while (i < lower.length) {
    let matched = 0;
    for (const term of terms) {
      if (lower.startsWith(term, i)) {
        matched = term.length;
        break;
      }
    }
    if (matched) {
      if (plainStart < i) segs.push({ t: text.slice(plainStart, i), hit: false });
      segs.push({ t: text.slice(i, i + matched), hit: true });
      i += matched;
      plainStart = i;
    } else {
      i += 1;
    }
  }
  if (plainStart < text.length) segs.push({ t: text.slice(plainStart), hit: false });
  return segs;
}

export const countHits = (text: string, terms: string[]) => highlight(text, terms).filter((s) => s.hit).length;

/** Servisin <em> ile işaretlediği özet metni parçalara ayırır. */
export function snippetSegments(snippet: string | undefined): Seg[] {
  if (!snippet) return [];
  const segs: Seg[] = [];
  const re = /<em>([\s\S]*?)<\/em>/gi;
  let last = 0;
  let m: RegExpExecArray | null;
  const clean = (s: string) => decodeEntities(s.replace(/<[^>]+>/g, ''));
  while ((m = re.exec(snippet))) {
    if (m.index > last) segs.push({ t: clean(snippet.slice(last, m.index)), hit: false });
    segs.push({ t: clean(m[1]), hit: true });
    last = m.index + m[0].length;
  }
  if (last < snippet.length) segs.push({ t: clean(snippet.slice(last)), hit: false });
  return segs.filter((s) => s.t);
}

export function trDate(iso?: string) {
  if (!iso) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : iso;
}

/** gg.aa.yyyy → yyyy-mm-dd (geçersizse null) */
export function parseTrDate(s: string): string | null {
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(s.trim());
  if (!m) return null;
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  if (y < 1868 || y > 2100) return null;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

export function maskTrDate(input: string) {
  const digits = input.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
  return `${digits.slice(0, 2)}.${digits.slice(2, 4)}.${digits.slice(4)}`;
}

export function shortDaire(daire?: string) {
  if (!daire) return '';
  return daire
    .replace(/\(Kapatılan\)\s*/i, '')
    .replace(/Hukuk Genel Kurulu/i, 'HGK')
    .replace(/Ceza Genel Kurulu/i, 'CGK')
    .replace(/Hukuk Dairesi/i, 'HD')
    .replace(/Ceza Dairesi/i, 'CD')
    .trim();
}

export const esasNo = (k: KararOzet) => (k.dosyaYil ? `${k.dosyaYil}/${k.dosyaSira ?? ''}` : '');
export const kararNo = (k: KararOzet) => (k.kararYil ? `${k.kararYil}/${k.kararSira ?? ''}` : '');

/** Atıfta kullanılabilecek künye: Yargıtay 6. HD, E. 2013/13464, K. 2014/4513, T. 08.04.2014 */
export function kunye(k: KararOzet) {
  const parts = [`Yargıtay ${shortDaire(k.daireAdi)}`.trim()];
  if (esasNo(k)) parts.push(`E. ${esasNo(k)}`);
  if (kararNo(k)) parts.push(`K. ${kararNo(k)}`);
  if (k.kararTarihi) parts.push(`T. ${trDate(k.kararTarihi)}`);
  return parts.join(', ');
}

export const fmtInt = (n: number) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
