# Design

## Context

Ver `proposal.md`. Estado actual verificado:
- `TextInput` (`channel/tui/src/components.tsx`): estado = string plano, append al final; Backspace borra último char; sin cursor, sin navegación, sin borrado por palabra.
- Usos: `UploadForm` (título/desc/tags), `ProcessForm` (título), `MetaAction` (título/desc/tags), `ThumbAction` (path), `DeleteAction` (confirm). Descripción truncada a 200 chars en display y etiquetada "una línea".
- Ink `useInput` expone `leftArrow/rightArrow/upArrow/downArrow/home/end/return/escape/ctrl/meta/backspace/delete` (verificado en `node_modules/ink/build/hooks/use-input.js`).
- Backend: `Bun.spawn([PY, ...args])` con array (sin shell) → `\n` viaja intacto; YouTube acepta multilínea.

## Goals / Non-Goals

**Goals:**
- Cursor + borrado por palabra en todos los inputs de una línea, sin cambiar sus teclas de envío.
- Multilínea real solo donde importa (descripciones), con envío explícito verificable por pty.

**Non-Goals:**
- No editor de pantalla completa ni mouse; no validación de longitud YouTube (la API responde si excede); no tocar `Select`, `Msg` ni backend python.

## Decisions

1. **Estado = texto + offset de cursor.**
   - `TextInput` pasa a `{text, cursor}`; inserción/borrado en el cursor; render con bloque `█` en la posición (o `|` + highlight, según legibilidad en pty). Pegado (input de >1 char) se inserta en el cursor.
   - Por qué: cambio mínimo que habilita todo lo demás; un solo componente para ambos modos.
2. **Atajos con lo que Ink sí distingue.**
   - Una línea: igual que hoy (Enter envía) + flechas/Home/End + Alt+Backspace (borra palabra: `[^ ]* *$` hacia atrás desde el cursor).
   - Multilínea (`multiline` prop): Enter = `\n` + mueve cursor; Up/Down = línea anterior/siguiente manteniendo columna aproximada; envío = Alt+Enter (`meta+return`, distinguible de Enter solo). Fallback si la terminal del usuario no lo manda distinto: documentar alternativa (p. ej. Ctrl+D, `key.ctrl+d`, también distinguible) — la implementación lo decide con test pty y lo deja en una constante.
   - Por qué no Ctrl+Enter: en la mayoría de terminales llega idéntico a Enter (xterm), indistinguible sin Kitty protocol.
3. **Descripciones sin truncar, con preview real.**
   - Quitar el `slice(0, 200)` en pantallas de descripción y renderizar el texto con saltos (Ink `Text` respeta `\n`). Confirm muestra las líneas tal cual irán a YouTube.
   - `title`/`tags`/`path` quedan en modo una línea (con cursor, eso sí).

## Risks / Trade-offs

- [Risk] Secuencias Alt+* varían por terminal/emulador (algunos mandan ESC+tecla, otros meta directo) → Mitigación: test pty con las secuencias reales + constante de fallback + ayuda visible en cada campo (`↑↓←→ mover · Alt+Backspace borrar palabra · Alt+Enter enviar`).
- [Risk] Up/Down en multilínea con líneas de distinto largo → Mitigación: columna deseada recordada (goal column), clamp al largo de la línea.
- [Trade-off] Más código en un componente sin tests unitarios (no hay runner JS en el repo) → Mitigación: verificación por `bun build` + drive-through pty con keystrokes, como en changes anteriores.

## Migration Plan

- Aditivo: props nuevas con defaults que conservan el comportamiento actual en campos de una línea. Rollback: revertir `components.tsx` + usos en `index.tsx`.
- Validación: `bun build` limpio + pty (navegar, Alt+Backspace, multilínea con Alt+Enter, dry de subida) + subida real de prueba si hay video de test.

## Open Questions

- Ninguna que cambie spec o tareas; la tecla exacta de envío multilínea se fija en la implementación tras el test pty.
