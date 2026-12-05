import React, {useState} from 'react';
import {Box, Text, useInput, usePaste} from 'ink';

export type Item = {label: string; value: string};

export function Select({items, onSelect, onBack}: {
  items: Item[];
  onSelect: (value: string) => void;
  onBack?: () => void;
}) {
  const [i, setI] = useState(0);
  useInput((input, key) => {
    if (key.upArrow) setI(v => (v + items.length - 1) % items.length);
    else if (key.downArrow) setI(v => (v + 1) % items.length);
    else if (key.return) onSelect(items[i].value);
    else if (key.escape && onBack) onBack();
  });
  return (
    <Box flexDirection="column">
      {items.map((it, n) => (
        <Text key={it.value + n} color={n === i ? 'green' : undefined}>
          {n === i ? '❯ ' : '  '}{it.label}
        </Text>
      ))}
      <Text dimColor>↑↓ elegir · Enter confirmar · Esc volver</Text>
    </Box>
  );
}

export function TextInput({initial = '', onSubmit, onBack, multiline = false}: {
  initial?: string;
  onSubmit: (value: string) => void;
  onBack?: () => void;
  multiline?: boolean;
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
    for (let l = 0; l < target; l++) tacc += lines[l].length + 1;
    setGoalCol(want);
    return tacc + Math.min(want, lines[target].length);
  };

  useInput((input, key) => {
    if (key.escape && onBack) { onBack(); return; }
    // Envío: Enter en una línea; Alt+Enter o Ctrl+D en multilínea.
    if (!multiline && key.return) { onSubmit(text); return; }
    if (multiline && ((key.return && (key.meta || key.ctrl)) || (key.ctrl && input === 'd'))) { onSubmit(text); return; }
    if (key.leftArrow) { setCursor(c => Math.max(0, c - 1)); setGoalCol(null); return; }
    if (key.rightArrow) { setCursor(c => Math.min(text.length, c + 1)); setGoalCol(null); return; }
    if (key.home) { setCursor(lineStart(cursor)); setGoalCol(null); return; }
    if (key.end) { setCursor(lineEnd(cursor)); setGoalCol(null); return; }
    if (multiline && key.upArrow) { setCursor(c => moveVertical(-1, c)); return; }
    if (multiline && key.downArrow) { setCursor(c => moveVertical(1, c)); return; }
    if (key.backspace || key.delete) {
      if (key.meta && key.backspace) { deleteWordBefore(cursor); return; }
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
    ? '↑↓←→ mover · Alt+Backspace borrar palabra · Alt+Enter enviar · Esc volver'
    : '←→ mover · Alt+Backspace borrar palabra · Enter enviar · Esc volver';
  return (
    <Box flexDirection="column" width="100%">
      <Text wrap="wrap">❯ {display}</Text>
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
