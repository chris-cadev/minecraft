// Helpers compartidos del flujo toml (subida y generación).
// La TUI orquesta; el .meta.toml junto al mp4 es la única fuente de verdad.
// Toda edición de texto largo pasa por el editor externo (nvim), nunca por TextInput.
import {validateDescription, validateTags, validateTitle} from './components.js';

export type RunFn = (
  args: string[],
  onProgress?: (line: string) => void,
) => Promise<{code: number; out: string; err: string}>;

export type TomlInfo = {
  path: string;
  title: string;
  description: string;
  tags: string;
  privacy: string;
};

/** Lee la metadata con path absoluto. Si hay sidecar, el JSON trae "from". */
export async function readToml(run: RunFn, prefillPy: string, mp4Path: string): Promise<{exists: boolean; info?: TomlInfo}> {
  const r = await run([prefillPy, mp4Path]);
  let j: any;
  try {
    j = JSON.parse(r.out || '{}');
  } catch {
    throw new Error(`prefill no devolvió JSON: ${(r.err || r.out || '').slice(0, 200)}`);
  }
  if (j && j.from) {
    return {
      exists: true,
      info: {
        path: String(j.from),
        title: String(j.title ?? ''),
        description: String(j.description ?? ''),
        tags: String(j.tags ?? ''),
        privacy: String(j.privacy ?? 'private'),
      },
    };
  }
  return {exists: false};
}

/** Genera el .meta.toml junto al mp4. Nunca sobrescribe salvo force explícito. */
export async function writeToml(
  run: RunFn, prefillPy: string, mp4Path: string, template: string, capsSrc: string, force: boolean,
): Promise<{file: string}> {
  const args = [prefillPy, mp4Path, '--write', '--template', template];
  if (force) args.push('--force');
  if (capsSrc) args.push('--chapters', capsSrc);
  const r = await run(args);
  let j: any;
  try {
    j = JSON.parse(r.out);
  } catch {
    throw new Error(`no se pudo generar el .toml: ${r.err || r.out}`);
  }
  if (!j || !j.file) throw new Error(`no se pudo generar el .toml: ${r.err || r.out}`);
  return {file: String(j.file)};
}

/** Abre el toml en nvim (o $EDITOR/vi) con la terminal suspendida. Al salir, vuelve al flujo. */
export async function openTomlInEditor(
  suspend: (fn: () => Promise<void>) => Promise<void>, tomlPath: string,
): Promise<void> {
  const bin = Bun.which('nvim') ?? null;
  const cmd = bin ? [bin, tomlPath] : (process.env.EDITOR ?? 'vi').split(' ').concat(tomlPath);
  await suspend(async () => {
    const proc = Bun.spawn(cmd, {stdin: 'inherit', stdout: 'inherit', stderr: 'inherit'});
    await proc.exited;
  });
}

/** Puerta pre-subida: límites YT sobre el contenido + placeholders del archivo. Vacío = listo. */
export async function validateToml(run: RunFn, prefillPy: string, toml: TomlInfo): Promise<string[]> {
  const problems: string[] = [];
  const t = validateTitle(toml.title);
  if (t) problems.push(t);
  const d = validateDescription(toml.description);
  if (d) problems.push(d);
  const g = validateTags(toml.tags);
  if (g) problems.push(g);
  const r = await run([prefillPy, toml.path, '--check']);
  if (r.code !== 0) problems.push((r.err || r.out || 'toml inválido').split('\n')[0]);
  return problems;
}
