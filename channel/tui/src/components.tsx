import React, {useState} from 'react';
import {Box, Text, useInput, usePaste} from 'ink';

export type Item = {label: string; value: string; detail?: string; badge?: 'toml' | 'notoml' | 'private' | 'unlisted' | 'public' | 'pending' | 'uploading' | 'uploaded' | 'failed'};

export const BRAND = {accent: '#9fd08a', warn: 'yellow' as const, danger: 'red' as const};

export function truncate(s: string, w: number): string {
  const width = Math.max(20, w);
  if (s.length <= width) return s;
  return s.slice(0, width - 1) + '…';
}

export function termWidth(): number {
  return Math.max(60, process.stdout.columns ?? 80);
}

export function Badge({kind}: {kind: NonNullable<Item['badge']>}) {
  if (kind === 'toml') return <Text color="green">[toml] </Text>;
  if (kind === 'notoml') return <Text color="yellow">[sin toml] </Text>;
  if (kind === 'private') return <Text color="yellow">[privado] </Text>;
  if (kind === 'unlisted') return <Text color="blue">[no listado] </Text>;
  if (kind === 'pending') return <Text color="yellow">[pendiente] </Text>;
  if (kind === 'uploading') return <Text color="cyan">[subiendo] </Text>;
  if (kind === 'uploaded') return <Text color="green">[subido] </Text>;
  if (kind === 'failed') return <Text color="red">[falló] </Text>;
  return <Text color="green">[público] </Text>;
}

export function Header({crumb, title}: {crumb: string; title: string}) {
  return (
    <Box flexDirection="column">
      <Text dimColor>{crumb}</Text>
      <Text bold color={BRAND.accent}>{title}</Text>
      <Text dimColor>{'─'.repeat(Math.min(48, Math.max(20, termWidth() - 8)))}</Text>
    </Box>
  );
}

export function HelpLine({text}: {text?: string}) {
  return <Text dimColor>{text ?? '↑↓ elegir · 1-9 atajo · / filtrar · Enter confirmar · Esc volver'}</Text>;
}

export function ProgressBar({pct, label}: {pct: number; label?: string}) {
  const p = Math.max(0, Math.min(100, Math.round(pct)));
  const cells = 20;
  const full = Math.round((p / 100) * cells);
  const bar = '█'.repeat(full) + '░'.repeat(cells - full);
  return <Text color="green">{`${bar} ${p}%${label ? ` ${label}` : ''}`}</Text>;
}

export function parseProgress(line: string): number | null {
  const m = line.match(/progreso:\s*(?:\w+\s+)*(\d+)%/i);
  if (!m) return null;
  return Math.max(0, Math.min(100, parseInt(m[1], 10)));
}

// Límites YouTube (documentados en channel/copy/upload-defaults.md)
export const YT_LIMITS = {title: 100, description: 5000, tags: 500};

export function lenLimit(s: string, lim: number): string {
  return `${s.length}/${lim}`;
}

export function validateTitle(t: string): string | null {
  if (t.length > YT_LIMITS.title)
    return `Título ${t.length}/${YT_LIMITS.title}: recorta ${t.length - YT_LIMITS.title} caracteres`;
  if (!t.trim()) return 'Título vacío: escribe 2–4 palabras';
  return null;
}

export function validateTags(tags: string): string | null {
  if (tags.length > YT_LIMITS.tags)
    return `Tags ${tags.length}/${YT_LIMITS.tags}: quita ${tags.length - YT_LIMITS.tags} caracteres`;
  return null;
}

export function validateDescription(d: string): string | null {
  if (d.length > YT_LIMITS.description)
    return `Descripción ${d.length}/${YT_LIMITS.description}: recorta ${d.length - YT_LIMITS.description} caracteres`;
  return null;
}

const JARGON = ['difusa', 'vlm', 'overwrite', 'dry-run', '--force'];
export function titleWarning(title: string, slugWords: number): string | null {
  const low = title.toLowerCase();
  const hit = JARGON.find(j => low.includes(j));
  if (hit) return `El título trae jerga interna (${hit}): quítala antes de subir`;
  if (slugWords > 6) return `Título largo (${slugWords} palabras en el archivo): apunta a 2–4 palabras`;
  return null;
}

export function Select({items, onSelect, onBack, filterable = false, crumb, title}: {
  items: Item[];
  onSelect: (value: string) => void;
  onBack?: () => void;
  filterable?: boolean;
  crumb?: string;
  title?: string;
}) {
  const [i, setI] = useState(0);
  const [query, setQuery] = useState('');
  const [filtering, setFiltering] = useState(false);
  const visible = query
    ? items.filter(it => (it.label + ' ' + (it.detail ?? '')).toLowerCase().includes(query.toLowerCase()))
    : items;
  // Ventana por alto de terminal (paginación simple)
  const maxRows = Math.max(5, (process.stdout.rows ?? 24) - 10);
  const capped = visible.slice(0, Math.max(maxRows, 10));
  const shownCount = capped.length;
  const sel = Math.min(i, Math.max(0, shownCount - 1));

  useInput((input, key) => {
    if (filtering) {
      if (key.return) { setFiltering(false); return; }
      if (key.escape) { setQuery(''); setFiltering(false); setI(0); return; }
      if (key.backspace || key.delete) { setQuery(q => q.slice(0, -1)); setI(0); return; }
      if (input && !key.ctrl && !key.meta) { setQuery(q => q + input); setI(0); return; }
      return;
    }
    if (filterable && input === '/') { setFiltering(true); return; }
    if (/^[1-9]$/.test(input ?? '') && !key.ctrl && !key.meta) {
      const n = parseInt(input, 10) - 1;
      if (n < shownCount) onSelect(capped[n].value);
      return;
    }
    if (key.escape && query) { setQuery(''); setI(0); return; }
    if (key.upArrow) setI(v => (v + shownCount - 1) % Math.max(1, shownCount));
    else if (key.downArrow) setI(v => (v + 1) % Math.max(1, shownCount));
    else if (key.return && shownCount > 0) onSelect(capped[sel].value);
    else if (key.escape && onBack) onBack();
  });
  const w = termWidth() - 6;
  return (
    <Box flexDirection="column">
      {crumb && title && <Header crumb={crumb} title={title} />}
      {filterable && (filtering || query) && (
        <Text color="cyan">{filtering ? `filtrar: ${query}█ (Enter listo, Esc limpiar)` : `filtro: ${query} (Esc limpiar)`}</Text>
      )}
      {capped.map((it, n) => (
        <Box key={it.value + n} flexDirection="column">
          <Text color={n === sel ? 'green' : undefined}>
            {n === sel ? '❯ ' : '  '}{it.badge && <Badge kind={it.badge} />}{truncate(it.label, w)}
          </Text>
          {it.detail && <Text dimColor>    {truncate(it.detail, w)}</Text>}
        </Box>
      ))}
      {visible.length > shownCount && (
        <Text dimColor>… {visible.length - shownCount} más (filtra con / para acotar)</Text>
      )}
      {visible.length === 0 && <Text color="yellow">Sin resultados para "{query}" (Esc limpia)</Text>}
      <HelpLine />
    </Box>
  );
}

export function TextInput({initial = '', onSubmit, onBack, multiline = false, limit, warn}: {
  initial?: string;
  onSubmit: (value: string) => void;
  onBack?: () => void;
  multiline?: boolean;
  limit?: number;
  warn?: string | null;
}) {
  const [text, setText] = useState(initial);
  const [cursor, setCursor] = useState(initial.length);
  const [goalCol, setGoalCol] = useState<number | null>(null);

  const lineStart = (pos: number) => text.lastIndexOf('\n', pos - 1) + 1;
  const lineEnd = (pos: number) => {
    const i = text.indexOf('\n', pos);
    return i === -1 ? text.length : i;
  };
  const colOf = (pos: number) => pos - lineStart(pos);

  const insertAt = (pos: number, s: string) => {
    setText(t => t.slice(0, pos) + s + t.slice(pos));
    setCursor(pos + s.length);
    setGoalCol(null);
  };
  const deleteWordBefore = (pos: number) => {
    let i = pos;
    while (i > 0 && text[i - 1] === ' ') i--;
    while (i > 0 && text[i - 1] !== ' ' && text[i - 1] !== '\n') i--;
    setText(t => t.slice(0, i) + t.slice(pos));
    setCursor(i);
    setGoalCol(null);
  };
  const moveVertical = (dir: -1 | 1, pos: number) => {
    const lines = text.split('\n');
    let lineIdx = 0, acc = 0;
    for (let l = 0; l < lines.length; l++) {
      if (pos <= acc + lines[l].length) { lineIdx = l; break; }
      acc += lines[l].length + 1;
      lineIdx = l;
    }
    const target = lineIdx + dir;
    if (target < 0 || target >= lines.length) return pos;
    const want = goalCol ?? colOf(pos);
    let tacc = 0;
    for (let l = 0; l < target; tacc += lines[l].length + 1, l++) {}
    setGoalCol(want);
    return tacc + Math.min(want, lines[target].length);
  };

  useInput((input, key) => {
    if (key.escape && onBack) { onBack(); return; }
    // Envío: Enter en una línea; Ctrl+S o Ctrl+D en multilínea (Ctrl+Enter como compat).
    if (!multiline && key.return) { onSubmit(text); return; }
    if (multiline && key.ctrl && (input === 's' || input === 'S' || input === 'd' || input === 'D' || key.return)) { onSubmit(text); return; }
    if (key.leftArrow) { setCursor(c => Math.max(0, c - 1)); setGoalCol(null); return; }
    if (key.rightArrow) { setCursor(c => Math.min(text.length, c + 1)); setGoalCol(null); return; }
    if (key.home) { setCursor(lineStart(cursor)); setGoalCol(null); return; }
    if (key.end) { setCursor(lineEnd(cursor)); setGoalCol(null); return; }
    if (multiline && key.upArrow) { setCursor(c => moveVertical(-1, c)); return; }
    if (multiline && key.downArrow) { setCursor(c => moveVertical(1, c)); return; }
    if (key.backspace || key.delete) {
      if ((key.meta && key.backspace) || (key.ctrl && (input === 'w' || input === 'W'))) { deleteWordBefore(cursor); return; }
      if (key.backspace && cursor > 0) {
        setText(t => t.slice(0, cursor - 1) + t.slice(cursor));
        setCursor(cursor - 1);
        setGoalCol(null);
      } else if (key.delete && cursor < text.length) {
        setText(t => t.slice(0, cursor) + t.slice(cursor + 1));
        setGoalCol(null);
      }
      return;
    }
    if (multiline && key.return) { insertAt(cursor, '\n'); return; }
    if (input && !key.ctrl && !key.meta) insertAt(cursor, input);
  });
  // Pegado directo: llega como un solo string (con saltos incluidos).
  // En una línea, los saltos se vuelven espacios para no disparar envío.
  usePaste(pasted => {
    const clean = multiline
      ? pasted.replace(/\r\n?/g, '\n')
      : pasted.replace(/\r\n?/g, '\n').replace(/\n+/g, ' ');
    if (clean) insertAt(cursor, clean);
  });
  const before = text.slice(0, cursor);
  const after = text.slice(cursor);
  // Un solo nodo Text para que Ink haga wrap al ancho de la terminal.
  // El cursor se muestra como bloque insertado (no altera el valor real).
  const display = before + '█' + after;
  const hint = multiline
    ? '↑↓←→ mover · Ctrl+W borrar palabra · Ctrl+S enviar · Esc volver'
    : '←→ mover · Ctrl+W borrar palabra · Enter enviar · Esc volver';
  return (
    <Box flexDirection="column" width="100%">
      <Text wrap="wrap">❯ {display}</Text>
      {typeof limit === 'number' && (
        <Text color={text.length > limit ? 'red' : 'green'}>{lenLimit(text, limit)}</Text>
      )}
      {warn && <Text color="yellow">{warn}</Text>}
      <Text dimColor>{hint}</Text>
    </Box>
  );
}

export function Msg({text, ok, onOk}: {text: string; ok: boolean; onOk: () => void}) {
  useInput((_, key) => { if (key.return || key.escape) onOk(); });
  const label = text.startsWith('OK: ') || text.startsWith('Error: ') ? text : `${ok ? 'OK' : 'Error'}: ${text}`;
  return (
    <Box flexDirection="column">
      <Text color={ok ? 'green' : 'red'}>{label}</Text>
      <Text dimColor>Enter para seguir</Text>
    </Box>
  );
}
