import english from './en.json';

export type Language = 'vi' | 'en';
const messages = new Map(Object.entries(english));

// Some existing formatters return complete Vietnamese messages. Match only whole
// templates and keep their parameters (names, identifiers, etc.) verbatim.
const patterns = [...messages]
  .filter(([source]) => source.includes('{}'))
  .map(([source, target]) => ({ parts: source.split('{}'), target, size: source.replaceAll('{}', '').length }))
  .sort((a, b) => b.size - a.size);

function formatMessage(text: string) {
  for (const { parts, target } of patterns) {
    const end = parts[parts.length - 1];
    if (!text.startsWith(parts[0]) || !text.endsWith(end)) continue;
    let pos = parts[0].length;
    const values: string[] = [];
    for (let i = 1; i < parts.length; i++) {
      const next = i === parts.length - 1 ? text.length - end.length : text.indexOf(parts[i], pos);
      if (next < pos) break;
      values.push(text.slice(pos, next));
      pos = next + parts[i].length;
    }
    if (values.length === parts.length - 1) {
      // A duration is one value. Don't consume a joined caption such as
      // "20:00 · Hằng ngày" as the number in "{} ngày".
      if (!parts[0] && /^ (ngày|giờ|phút|năm kinh nghiệm|đ$)/.test(parts[1]) && /\s/.test(values[0])) continue;
      let index = 0;
      return target.replace(/\{\}/g, () => values[index++]);
    }
  }
  return undefined;
}

/** Only pass UI copy here. Form values, API payloads and free text stay untouched. */
export function toEnglish(text: string): string {
  const exact = messages.get(text);
  if (exact !== undefined) return exact;
  if (text.startsWith('Ngày trong tuần · ')) {
    const days = text.slice('Ngày trong tuần · '.length).split(', ').map(toEnglish);
    return `${toEnglish('Ngày trong tuần')} · ${days.join(', ')}`;
  }
  if (!/[À-ỹ]/.test(text)) return text;
  const formatted = formatMessage(text);
  if (formatted !== undefined) return formatted;
  // Joined statuses, date captions and option lists.
  const pieces = text.split(/( · |\n|, |: | • )/);
  if (pieces.length > 1) return pieces.map((part, i) => i % 2 ? part : toEnglish(part)).join('');
  return text;
}

export function translator(language: Language) {
  function translate(text: string): string;
  function translate(text: string | null): string | null;
  function translate(text: string | undefined): string | undefined;
  function translate(text: string | null | undefined) {
    return language === 'en' && text ? toEnglish(text) : text;
  }
  return translate;
}
