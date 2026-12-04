import React, {useState} from 'react';
import {Box, Text, useInput} from 'ink';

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

export function TextInput({initial = '', onSubmit, onBack}: {
  initial?: string;
  onSubmit: (value: string) => void;
  onBack?: () => void;
}) {
  const [v, setV] = useState(initial);
  useInput((input, key) => {
    if (key.return) onSubmit(v);
    else if (key.escape && onBack) onBack();
    else if (key.backspace || key.delete) setV(s => s.slice(0, -1));
    else if (input && !key.ctrl && !key.meta && !key.shift) setV(s => s + input);
  });
  return (
    <Box>
      <Text>❯ </Text>
      <Text>{v}</Text>
      <Text color="gray">█</Text>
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
