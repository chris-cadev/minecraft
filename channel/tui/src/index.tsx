import React, {useEffect, useState} from 'react';
import {existsSync} from 'node:fs';
import {render, Box, Text, useApp} from 'ink';
import {Select, TextInput, Msg, Header, ProgressBar, parseProgress, YT_LIMITS, validateTitle, validateTags, validateDescription, titleWarning} from './components.js';
import {readToml, writeToml, openTomlInEditor, validateToml, validatePublish, zoneOffset, formatPublish, DEFAULT_TIMEZONE, type TomlInfo} from './toml.js';

const PY = (() => {
  // Prefiere el venv de PDM (channel/.venv); fallback al python del sistema.
  const venv = new URL('../../.venv/bin/python', import.meta.url).pathname;
  return existsSync(venv) ? venv : 'python3';
})();
const SCRIPTS = new URL('../../scripts/', import.meta.url).pathname;
const QUEUE_PY = SCRIPTS + 'upload_queue.py';
const LOG_FILE = new URL('../../.state/queue.log', import.meta.url).pathname;
const RAW_DIR = new URL('../../videos/raw/', import.meta.url).pathname;

type LocalItem = {name: string; path: string; mtime: string; size_mb: number; duration_s: number; width: number; height: number; has_meta?: boolean; meta_path?: string};
type RemoteItem = {id: string; title: string; published: string; privacy: string; views: string};

async function runPy(args: string[], onProgress?: (line: string) => void): Promise<{code: number; out: string; err: string}> {
  const proc = Bun.spawn([PY, ...args], {stderr: 'pipe', stdout: 'pipe'});
  const errReader = proc.stderr.getReader();
  const dec = new TextDecoder();
  let err = '';
  const pump = async () => {
    while (true) {
      const {done, value} = await errReader.read();
      if (done) break;
      const chunk = dec.decode(value);
      err += chunk;
      if (onProgress) for (const line of chunk.split('\n')) if (line.trim()) onProgress(line.trim());
    }
  };
  await pump();
  await proc.exited;
  const out = await new Response(proc.stdout).text();
  return {code: proc.exitCode ?? 1, out: out.trim(), err: err.trim()};
}

async function runRaw(cmd: string[]): Promise<{code: number; out: string; err: string}> {
  const proc = Bun.spawn(cmd, {stdout: 'pipe', stderr: 'pipe'});
  const errReader = proc.stderr.getReader();
  const dec = new TextDecoder();
  let err = '';
  while (true) {
    const {done, value} = await errReader.read();
    if (done) break;
    err += dec.decode(value);
  }
  await proc.exited;
  const out = await new Response(proc.stdout).text();
  return {code: proc.exitCode ?? 1, out: out.trim(), err: err.trim()};
}

const fmtDur = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
const pctOf = (line: string): number | null => parseProgress(line) ?? (line.match(/(\d+)%/) ? parseInt(line.match(/(\d+)%/)![1], 10) : null);
const short = (s: string, n = 300) => (s.length > n ? s.slice(0, n) + '…' : s);

function useAsync<T>(fn: () => Promise<T>): {data?: T; error?: string} {
  const [st, setSt] = useState<{data?: T; error?: string}>({});
  useEffect(() => {
    let live = true;
    fn().then(data => live && setSt({data})).catch(e => live && setSt({error: String(e?.message ?? e)}));
    return () => { live = false; };
  }, []);
  return st;
}

function Home({go}: {go: (s: string) => void}) {
  return (
    <Box flexDirection="column">
      <Header crumb="home" title="Otro Server · YouTube" />
      <Select
        crumb="home" title="Otro Server · YouTube"
        items={[
          {label: 'Subir video de exports/', value: 'local'},
          {label: 'Generar metadata (.toml)', value: 'meta'},
          {label: 'Preparar raw -> exports/', value: 'prep'},
          {label: 'Gestionar videos del canal', value: 'remote'},
          {label: 'Programar / ver cola', value: 'queue'},
          {label: 'Salir', value: 'exit'},
        ]}
        onSelect={v => (v === 'exit' ? process.exit(0) : go(v))}
      />
    </Box>
  );
}

function LocalList({go, pick}: {go: (s: string) => void; pick: (it: LocalItem) => void}) {
  const {data, error} = useAsync(async () => {
    const r = await runPy([SCRIPTS + 'local_list.py']);
    const j = JSON.parse(r.out || '{}');
    if (j.error) throw new Error(j.error + (r.err ? ` (${r.err})` : ''));
    return (j.items ?? []) as LocalItem[];
  });
  if (error) return <Msg text={error} ok={false} onOk={() => go('home')} />;
  if (!data) return <Text>Cargando exports/…</Text>;
  if (data.length === 0)
    return (
      <Box flexDirection="column">
        <Header crumb="home > subir" title="Elegir video de exports/" />
        <Text>No hay renders. Pon el mp4 en videos/exports/ con nombre YYYY-MM-DD_serie_titulo.</Text>
        <Select items={[{label: 'Volver', value: 'back'}]} onSelect={() => go('home')} />
      </Box>
    );
  return (
    <Select
      crumb="home > subir" title="Elegir video de exports/" filterable
      items={[...data.map(d => ({
        label: d.name,
        detail: `${d.size_mb}MB · ${fmtDur(d.duration_s)} · ${d.width}x${d.height} · ${d.mtime}`,
        badge: (d.has_meta ? 'toml' : 'notoml') as 'toml' | 'notoml',
        value: d.path,
      })), {label: 'Volver', value: 'back'}]}
      onSelect={v => (v === 'back' ? go('home') : pick(data.find(d => d.path === v)!))}
    />
  );
}

function UploadForm({file, go, mode = 'upload'}: {file: LocalItem; go: (s: string) => void; mode?: 'upload' | 'queue'}) {
  const {suspendTerminal} = useApp();
  const [step, setStep] = useState<'load' | 'choose' | 'txtpath' | 'gen' | 'gate' | 'when' | 'confirm' | 'run' | 'done' | 'fail'>('load');
  const [publish, setPublish] = useState('');
  const [publishErr, setPublishErr] = useState('');
  const [toml, setToml] = useState<TomlInfo | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [result, setResult] = useState('');
  const [progress, setProgress] = useState('');
  const [pct, setPct] = useState(0);
  // Generación (igual que MetaGenForm: template primero, capítulos después).
  const [templates, setTemplates] = useState<string[]>([]);
  const [tpl, setTpl] = useState('');
  const [caps, setCaps] = useState<'txt' | 'resolve' | 'no' | ''>('');
  const [pathErr, setPathErr] = useState('');

  // Puerta de validación sobre el contenido fresco del toml (lo editado en nvim manda).
  const gate = async (info: TomlInfo) => {
    setToml(info);
    const ps = await validateToml(runPy, SCRIPTS + 'prefill.py', info);
    setProblems(ps);
    setPublish(info.publish_at || '');
    setStep(ps.length > 0 ? 'gate' : (mode === 'queue' ? 'when' : 'confirm'));
  };
  const openAndGate = async (info: TomlInfo) => {
    await openTomlInEditor(suspendTerminal, info.path);
    const r = await readToml(runPy, SCRIPTS + 'prefill.py', file.path);
    await gate(r.info ?? info);
  };

  useEffect(() => {
    runPy([SCRIPTS + 'prefill.py', '--list-templates']).then(r => {
      try { setTemplates((JSON.parse(r.out).templates ?? []) as string[]); }
      catch { setTemplates([]); }
    });
    // Lectura fresca con path absoluto: si hay sidecar, el JSON trae "from".
    readToml(runPy, SCRIPTS + 'prefill.py', file.path).then(async r => {
      if (r.exists && r.info) await openAndGate(r.info);
      else setStep('choose');
    }).catch(e => { setResult(`no se pudo leer metadata: ${String(e?.message ?? e)}`); setStep('fail'); });
  }, []);

  const gen = (template: string, capsSrc: string) => {
    setStep('gen');
    writeToml(runPy, SCRIPTS + 'prefill.py', file.path, template, capsSrc, false).then(async r => {
      const rd = await readToml(runPy, SCRIPTS + 'prefill.py', file.path);
      await openAndGate(rd.info ?? {path: r.file, title: '', description: '', tags: '', privacy: 'private'});
    }).catch(e => { setResult(String(e?.message ?? e)); setStep('fail'); });
  };

  useEffect(() => {
    if (step !== 'run' || !toml) return;
    const args = mode === 'queue'
      ? [QUEUE_PY, 'add', file.path, '--from-file', toml.path, '--publish-at', publish, '--timezone', toml.timezone || DEFAULT_TIMEZONE]
      : [SCRIPTS + 'upload.py', file.path, '--from-file', toml.path];
    runPy(args,
      line => { const p = pctOf(line); if (p !== null) { setPct(p); setProgress(line); } else if (line) setProgress(line); })
      .then(r => { setResult(r.code === 0 ? r.out : `falló: ${r.err || r.out}`); setStep(r.code === 0 ? 'done' : 'fail'); });
  }, [step]);

  if (step === 'load') return <Text>Leyendo .toml junto al video…</Text>;
  if (step === 'gen') return <Text>Generando .toml…</Text>;
  if (step === 'txtpath')
    return (
      <Box flexDirection="column">
        <Header crumb="home > subir > capítulos" title={caps === 'resolve' ? `Capítulos desde export de Resolve · ${file.name}` : `Capítulos desde archivo · ${file.name}`} />
        <Text dimColor>{caps === 'resolve' ? 'Path del .edl o .csv de Resolve (Timeline Markers o Edit Index)' : 'Path del .txt con capítulos (MM:SS título por línea)'}</Text>
        {pathErr && <Text color="red">{pathErr}</Text>}
        <TextInput
          initial=""
          onSubmit={v => {
            const p = v.trim();
            if (!p) { setStep('choose'); return; }
            if (caps === 'resolve' && !/\.((edl)|(csv))$/i.test(p)) {
              setPathErr('Necesito un .edl o .csv de Resolve (Timeline Markers o Edit Index).');
              return;
            }
            setPathErr('');
            gen(tpl, p.trim());
          }}
          onBack={() => { setPathErr(''); setStep('choose'); }}
        />
      </Box>
    );
  // Sin toml: un solo Select activo a la vez (dos Select montados pelean el foco).
  if (!tpl)
    return (
      <Box flexDirection="column">
        <Header crumb="home > subir" title={`Sin .toml · ${file.name}`} />
        <Text dimColor>1) Elige template:</Text>
        <Select
          items={[...templates.map(t => ({label: t, value: `tpl:${t}`})),
            {label: 'Volver', value: 'back'}]}
          onSelect={v => {
            if (v === 'back') { go('local'); return; }
            setTpl(v.replace(/^tpl:/, ''));
          }}
        />
      </Box>
    );
  if (step === 'choose')
    return (
      <Box flexDirection="column">
        <Header crumb="home > subir" title={`Sin .toml · ${file.name}`} />
        <Text color="green">Template: {tpl}</Text>
        <Text dimColor>2) Capítulos:</Text>
        <Select
          items={[
            {label: 'Desde export de Resolve (.edl/.csv)', value: 'resolve'},
            {label: 'Desde archivo .txt', value: 'txt'},
            {label: 'Sin capítulos', value: 'no'},
            {label: 'Cambiar template', value: 'retpl'},
            {label: 'Volver', value: 'back'},
          ]}
          onSelect={v => {
            if (v === 'back') { go('local'); return; }
            if (v === 'retpl') { setTpl(''); return; }
            if (v === 'txt') { setCaps('txt'); setPathErr(''); setStep('txtpath'); return; }
            if (v === 'resolve') { setCaps('resolve'); setPathErr(''); setStep('txtpath'); return; }
            setCaps(v as 'txt' | 'resolve' | 'no');
            gen(tpl, '');
          }}
        />
      </Box>
    );
  if (step === 'when')
    return (
      <Box flexDirection="column">
        <Header crumb="home > programar > fecha" title={`¿Cuándo se publica? · ${file.name}`} />
        <Text dimColor>Formato YYYY-MM-DD HH:mm · zona {toml?.timezone || DEFAULT_TIMEZONE}</Text>
        {publishErr && <Text color="red">{publishErr}</Text>}
        <TextInput
          initial={publish}
          onSubmit={v => {
            const value = v.trim();
            const problems = validatePublish(value, toml?.timezone || DEFAULT_TIMEZONE);
            if (problems.length) { setPublishErr(problems.join(' · ')); return; }
            setPublishErr('');
            setPublish(value);
            setStep('confirm');
          }}
          onBack={() => go(mode === 'queue' ? 'queuemenu' : 'local')}
        />
      </Box>
    );
  if (step === 'gate')
    return (
      <Box flexDirection="column">
        <Header crumb="home > subir > validar" title="El .toml necesita ajustes" />
        {toml && <Text dimColor>{toml.path}</Text>}
        {problems.map((p, i) => <Text key={i} color="red">• {p}</Text>)}
        <Text dimColor>Edítalo en nvim y se re-valida al salir.</Text>
        <Select
          items={[{label: 'Reabrir en nvim', value: 'edit'}, {label: 'Volver', value: 'back'}]}
          onSelect={async v => {
            if (v === 'back') { go('local'); return; }
            if (toml) await openAndGate(toml);
          }}
        />
      </Box>
    );
  if (step === 'confirm' && toml) {
    return (
      <Box flexDirection="column">
        <Header crumb="home > subir > confirmar" title="Confirma antes de subir" />
        <Text>Archivo: {file.name} ({file.size_mb}MB)</Text>
        <Text dimColor>Fuente: {toml.path}</Text>
        <Text>Título ({toml.title.length}/{YT_LIMITS.title}): {toml.title}</Text>
        <Text>Descripción ({toml.description.length}/{YT_LIMITS.description}):</Text>
        <Text dimColor>{short(toml.description || '(vacía)')}</Text>
        <Text>Tags ({toml.tags.length}/{YT_LIMITS.tags}): {short(toml.tags || '(sin tags)')}</Text>
        {mode === 'queue' ? (
          <>
            <Text>Publicación: {formatPublish(publish)} · {toml.timezone || DEFAULT_TIMEZONE} ({zoneOffset(publish, toml.timezone || DEFAULT_TIMEZONE)})</Text>
            <Text color="green">Privacidad: private — YouTube publica solo en esa fecha</Text>
            <Text dimColor>Se sube cuando elijas «Subir pendientes ahora»; la hora exacta la mantiene YouTube.</Text>
          </>
        ) : (
          <Text>Privacidad: {toml.privacy}</Text>
        )}
        <Select
          items={[
            {label: mode === 'queue' ? `Programar para ${formatPublish(publish)}` : `Subir a YouTube como ${toml.privacy}`, value: 'go'},
            {label: 'Editar en nvim', value: 'edit'},
            {label: 'Volver', value: 'back'},
          ]}
          onSelect={async v => {
            if (v === 'go') { setStep('run'); return; }
            if (v === 'edit') { await openAndGate(toml); return; }
            go('local');
          }}
        />
      </Box>
    );
  }
  if (step === 'run') return (<Box flexDirection="column"><Header crumb="home > subir" title="Subiendo…" /><ProgressBar pct={pct} label={progress} /></Box>);
  return <Msg text={result} ok={step === 'done'} onOk={() => go('home')} />;
}

function MetaList({go, pick}: {go: (s: string) => void; pick: (it: LocalItem) => void}) {
  const {data, error} = useAsync(async () => {
    const r = await runPy([SCRIPTS + 'local_list.py']);
    const j = JSON.parse(r.out || '{}');
    if (j.error) throw new Error(j.error + (r.err ? ` (${r.err})` : ''));
    return (j.items ?? []) as LocalItem[];
  });
  if (error) return <Msg text={error} ok={false} onOk={() => go('home')} />;
  if (!data) return <Text>Cargando exports/…</Text>;
  if (data.length === 0)
    return (
      <Box flexDirection="column">
        <Text>No hay renders. Pon el mp4 en videos/exports/ con nombre YYYY-MM-DD_serie_titulo.</Text>
        <Select items={[{label: 'Volver', value: 'back'}]} onSelect={() => go('home')} />
      </Box>
    );
  return (
    <Box flexDirection="column">
      <Select
        crumb="home > metadata" title="Generar metadata (.toml) — todos los videos de exports/" filterable
        items={[...data.map(d => ({
          label: d.name, detail: `${d.size_mb}MB · ${d.mtime}`, badge: (d.has_meta ? 'toml' : 'notoml') as 'toml' | 'notoml', value: d.path,
        })), {label: 'Volver', value: 'back'}]}
        onSelect={v => {
          if (v === 'back') go('home');
          else pick(data.find(d => d.path === v)!);
        }}
      />
      <Text dimColor>{data.filter(d => d.has_meta).length} con .toml · {data.filter(d => !d.has_meta).length} sin .toml</Text>
    </Box>
  );
}

function MetaGenForm({file, go}: {file: LocalItem; go: (s: string) => void}) {
  const {suspendTerminal} = useApp();
  const [step, setStep] = useState<'choose' | 'txtpath' | 'run' | 'edit' | 'done' | 'fail'>('choose');
  const [templates, setTemplates] = useState<string[]>([]);
  const [tpl, setTpl] = useState('');
  const [caps, setCaps] = useState<'txt' | 'resolve' | 'no' | ''>('');
  const [pathErr, setPathErr] = useState('');
  const [result, setResult] = useState('');
  useEffect(() => {
    runPy([SCRIPTS + 'prefill.py', '--list-templates']).then(r => {
      try { const t = (JSON.parse(r.out).templates ?? []) as string[]; setTemplates(t); if (t.length === 1) setTpl(t[0]); }
      catch { setTemplates([]); }
    });
  }, []);
  const gen = (template: string, capsMode: string, capsSrc: string) => {
    setStep('run');
    writeToml(runPy, SCRIPTS + 'prefill.py', file.path, template, capsSrc, file.has_meta ?? false).then(async r => {
      // Se abre solo en nvim (o $EDITOR/vi): al salir del editor vuelve al menú.
      setStep('edit');
      await openTomlInEditor(suspendTerminal, r.file);
      setResult(`Listo: ${r.file} (template ${template}). Ya puedes subirlo o actualizar el video.`);
      setStep('done');
    }).catch(e => { setResult(String(e?.message ?? e)); setStep('fail'); });
  };
  if (step === 'run') return <Text>Generando .toml…</Text>;
  if (step === 'edit') return <Text>Abriendo editor… (al salir vuelves aquí)</Text>;
  if (step === 'done' || step === 'fail') return <Msg text={result} ok={step === 'done'} onOk={() => go('home')} />;
  if (step === 'txtpath')
    return (
      <Box flexDirection="column">
        <Header crumb="home > metadata > capítulos" title={caps === 'resolve' ? `Capítulos desde export de Resolve · ${file.name}` : `Capítulos desde archivo · ${file.name}`} />
        <Text dimColor>{caps === 'resolve' ? 'Path del .edl o .csv de Resolve (Timeline Markers o Edit Index)' : 'Path del .txt con capítulos (MM:SS título por línea)'}</Text>
        {pathErr && <Text color="red">{pathErr}</Text>}
        <TextInput
          initial=""
          onSubmit={v => {
            const p = v.trim();
            if (!p) { setStep('choose'); return; }
            if (caps === 'resolve' && !/\.((edl)|(csv))$/i.test(p)) {
              setPathErr('Necesito un .edl o .csv de Resolve (Timeline Markers o Edit Index).');
              return;
            }
            setPathErr('');
            gen(tpl, caps || 'txt', p.trim());
          }}
          onBack={() => { setPathErr(''); setStep('choose'); }}
        />
      </Box>
    );
  // Pantalla única: un solo Select activo a la vez (dos Select montados
  // pelean el foco y se mueven juntos). Sin template: elige template;
  // con template: texto fijo + elige capítulos.
  if (!tpl)
    return (
      <Box flexDirection="column">
        <Header crumb="home > metadata" title={`${file.name}${file.has_meta ? ' (ya tiene .toml → se va a sobrescribir)' : ''}`} />
        <Text dimColor>1) Elige template{file.has_meta ? ' (sobrescribe el .toml actual)' : ''}:</Text>
        <Select
          items={[...templates.map(t => ({label: `${t}${file.has_meta ? ' (sobrescribir)' : ''}`, value: `tpl:${t}`})),
            {label: 'Volver', value: 'back'}]}
          onSelect={v => {
            if (v === 'back') { go('meta'); return; }
            setTpl(v.replace(/^tpl:/, ''));
          }}
        />
      </Box>
    );
  return (
    <Box flexDirection="column">
      <Header crumb="home > metadata" title={`${file.name}${file.has_meta ? ' (ya tiene .toml → se va a sobrescribir)' : ''}`} />
      <Text color="green">Template: {tpl}</Text>
      <Text dimColor>2) Capítulos:</Text>
      <Select
        items={[
          {label: 'Desde export de Resolve (.edl/.csv)', value: 'resolve'},
          {label: 'Desde archivo .txt', value: 'txt'},
          {label: 'Sin capítulos', value: 'no'},
          {label: 'Cambiar template', value: 'retpl'},
          {label: 'Volver', value: 'back'},
        ]}
        onSelect={v => {
          if (v === 'back') { go('meta'); return; }
          if (v === 'retpl') { setTpl(''); return; }
          if (v === 'txt') { setCaps('txt'); setPathErr(''); setStep('txtpath'); return; }
          if (v === 'resolve') { setCaps('resolve'); setPathErr(''); setStep('txtpath'); return; }
          setCaps(v as 'txt' | 'resolve' | 'no');
          gen(tpl, v, '');
        }}
      />
    </Box>
  );
}

function RawList({go, pick}: {go: (s: string) => void; pick: (it: LocalItem) => void}) {
  const {data, error} = useAsync(async () => {
    const r = await runPy([SCRIPTS + 'local_list.py', RAW_DIR]);
    const j = JSON.parse(r.out || '{}');
    if (j.error) throw new Error(j.error + (r.err ? ` (${r.err})` : ''));
    return (j.items ?? []) as LocalItem[];
  });
  if (error) return <Msg text={error} ok={false} onOk={() => go('home')} />;
  if (!data) return <Text>Cargando raw/…</Text>;
  if (data.length === 0)
    return (
      <Box flexDirection="column">
        <Text>No hay crudos. Pon el mp4 en videos/raw/.</Text>
        <Select items={[{label: 'Volver', value: 'back'}]} onSelect={() => go('home')} />
      </Box>
    );
  return (
    <Select
      crumb="home > preparar" title="Elegir crudo de raw/ (sale a exports/)" filterable
      items={[...data.map(d => ({
        label: d.name, detail: `${d.size_mb}MB · ${fmtDur(d.duration_s)} · ${d.width}x${d.height} · ${d.mtime}`, value: d.path,
      })), {label: 'Volver', value: 'back'}]}
      onSelect={v => (v === 'back' ? go('home') : pick(data.find(d => d.path === v)!))}
    />
  );
}

function ProcessForm({file, go}: {file: LocalItem; go: (s: string) => void}) {
  const [step, setStep] = useState<'serie' | 'titulo' | 'confirm' | 'dry' | 'drydone' | 'run' | 'done' | 'fail'>('serie');
  const [serie, setSerie] = useState('gameplay');
  const [titulo, setTitulo] = useState(file.name.replace(/\.mp4$/i, '').replace(/_/g, '-').slice(0, 60));
  const [result, setResult] = useState('');
  const [dryinfo, setDryinfo] = useState('');
  const [progress, setProgress] = useState('');
  const [pct, setPct] = useState(0);

  const baseArgs = [SCRIPTS + 'process.py', file.path, '--serie', serie, '--titulo', titulo];

  useEffect(() => {
    if (step !== 'dry' && step !== 'run') return;
    const args = step === 'dry' ? [...baseArgs, '--dry-run'] : [...baseArgs, '--force'];
    runPy(args, line => { const p = pctOf(line); if (p !== null) { setPct(p); setProgress(line); } else if (line) setProgress(line); })
      .then(r => {
        if (step === 'dry') {
          try {
            const j = JSON.parse(r.out);
            setDryinfo(`Cortaría ${j.cuts.length} tramos, ahorra ${Math.round(j.duration_cut)}s de ${Math.round(j.duration_in)}s (${j.cut_ratio_pct}%).`);
          } catch { setDryinfo(short(r.out || r.err, 300)); }
          setStep(r.code === 0 ? 'drydone' : 'fail');
          if (r.code !== 0) setResult(`falló la vista previa: ${r.err || r.out}`);
        } else {
          setResult(r.code === 0 ? r.out : `falló: ${r.err || r.out}`);
          setStep(r.code === 0 ? 'done' : 'fail');
        }
      });
  }, [step]);

  if (step === 'serie') return (<Box flexDirection="column"><Header crumb="home > preparar" title="Paso 1/3 · Serie" /><Select items={['recopilacion', 'gameplay', 'tutorial'].map(s => ({label: s, value: s}))} onSelect={v => { setSerie(v); setStep('titulo'); }} onBack={() => go('prep')} /></Box>);
  if (step === 'titulo') return (<Box flexDirection="column"><Header crumb="home > preparar" title="Paso 2/3 · Título corto" /><Text dimColor>Guiones, sin espacios · 2–4 palabras</Text><TextInput initial={titulo} onSubmit={v => { setTitulo(v || titulo); setStep('confirm'); }} onBack={() => setStep('serie')} /></Box>);
  if (step === 'confirm')
    return (
      <Box flexDirection="column">
        <Header crumb="home > preparar > confirmar" title="Paso 3/3 · Confirma" />
        <Text>Crudo: {file.name} ({file.size_mb}MB)</Text>
        <Text>Sale a: exports/ + {'<fecha>_'}{serie}_{titulo || '...'}.mp4 (CRF 18, preserva {file.width}x{file.height})</Text>
        {titleWarning(titulo.replace(/-/g, ' '), titulo.split('-').length) && <Text color="yellow">{titleWarning(titulo.replace(/-/g, ' '), titulo.split('-').length)}</Text>}
        <Select
          items={[
            {label: 'Vista previa de cortes', value: 'dry'},
            {label: 'Procesar directo', value: 'run'},
            {label: 'Volver', value: 'back'},
          ]}
          onSelect={v => (v === 'back' ? setStep('titulo') : setStep(v as 'dry' | 'run'))}
        />
      </Box>
    );
  if (step === 'dry') return (<Box flexDirection="column"><Header crumb="home > preparar" title="Analizando… (vista previa)" /><ProgressBar pct={pct} label={progress} /></Box>);
  if (step === 'drydone')
    return (
      <Box flexDirection="column">
        <Header crumb="home > preparar" title="Vista previa lista" />
        <Text>{dryinfo}</Text>
        <Select
          items={[{label: 'Procesar de verdad a exports/ (sobrescribe si existe)', value: 'go'}, {label: 'Volver', value: 'back'}]}
          onSelect={v => (v === 'go' ? setStep('run') : setStep('confirm'))}
        />
      </Box>
    );
  if (step === 'run') return (<Box flexDirection="column"><Header crumb="home > preparar" title="Analizando… / Procesando…" /><ProgressBar pct={pct} label={progress} /></Box>);
  return <Msg text={result} ok={step === 'done'} onOk={() => go('home')} />;
}

function RemoteList({go, pick}: {go: (s: string) => void; pick: (it: RemoteItem) => void}) {
  const {data, error} = useAsync(async () => {
    const r = await runPy([SCRIPTS + 'manage.py', 'list', '--json']);
    if (r.code !== 0) throw new Error(r.err || r.out || 'falló manage.py list');
    return JSON.parse(r.out || '[]') as RemoteItem[];
  });
  if (error) return <Msg text={error + ' — ¿corriste mise run channel:auth?'} ok={false} onOk={() => go('home')} />;
  if (!data) return <Text>Cargando canal…</Text>;
  if (data.length === 0) return (<Box flexDirection="column"><Text>El canal no tiene videos.</Text><Select items={[{label: 'Volver', value: 'back'}]} onSelect={() => go('home')} /></Box>);
  const badgeOf = (p: string) => (p === 'public' ? 'public' : p === 'unlisted' ? 'unlisted' : 'private') as 'private' | 'unlisted' | 'public';
  return (
    <Select
      crumb="home > canal" title="Videos de @OtroServerMC" filterable
      items={[...data.map(d => ({label: d.title, detail: `${d.published} · ${d.privacy} · ${d.views} views`, badge: badgeOf(d.privacy), value: d.id})), {label: 'Volver', value: 'back'}]}
      onSelect={v => (v === 'back' ? go('home') : pick(data.find(d => d.id === v)!))}
    />
  );
}

function ItemMenu({video, go}: {video: RemoteItem; go: (s: string) => void}) {
  const [action, setAction] = useState('');
  const [msg, setMsg] = useState<{text: string; ok: boolean} | null>(null);
  if (msg) return <Msg text={msg.text} ok={msg.ok} onOk={() => (msg.ok ? go('remote') : setMsg(null))} />;
  if (action === 'privacy') return <PrivacyAction video={video} done={setMsg} back={() => setAction('')} />;
  if (action === 'meta') return <MetaAction video={video} done={setMsg} back={() => setAction('')} />;
  if (action === 'metafile') return <MetaFileAction video={video} done={setMsg} back={() => setAction('')} />;
  if (action === 'thumb') return <ThumbAction video={video} done={setMsg} back={() => setAction('')} />;
  if (action === 'delete') return <DeleteAction video={video} done={setMsg} back={() => setAction('')} />;
  return (
    <Box flexDirection="column">
      <Header crumb="home > canal > video" title={short(video.title, 60)} />
      <Text dimColor>{video.published} · {video.privacy} · {video.views} views · {video.id}</Text>
      <Select
        items={[
          {label: 'Cambiar privacidad', value: 'privacy'},
          {label: 'Editar título / descripción / tags', value: 'meta'},
          {label: 'Actualizar desde .toml local', value: 'metafile'},
          {label: 'Subir thumbnail', value: 'thumb'},
          {label: 'Borrar (doble confirmación)', value: 'delete'},
          {label: 'Volver', value: 'back'},
        ]}
        onSelect={v => (v === 'back' ? go('remote') : setAction(v))}
      />
    </Box>
  );
}

function PrivacyAction({video, done, back}: {video: RemoteItem; done: (m: {text: string; ok: boolean}) => void; back: () => void}) {
  return (
    <Box flexDirection="column">
      <Text bold>Privacidad actual: {video.privacy}</Text>
      <Select
        items={['private', 'unlisted', 'public'].map(p => ({label: p, value: p}))}
        onSelect={async v => {
          const r = await runPy([SCRIPTS + 'manage.py', 'privacy', video.id, v]);
          done({text: r.code === 0 ? r.out : (r.err || r.out), ok: r.code === 0});
        }}
        onBack={back}
      />
    </Box>
  );
}

function MetaAction({video, done, back}: {video: RemoteItem; done: (m: {text: string; ok: boolean}) => void; back: () => void}) {
  const {data, error} = useAsync(async () => {
    const r = await runPy([SCRIPTS + 'manage.py', 'get', video.id, '--json']);
    if (r.code !== 0) throw new Error(r.err || r.out);
    const j = JSON.parse(r.out);
    return {title: j.snippet.title as string, description: (j.snippet.description ?? '') as string, tags: ((j.snippet.tags ?? []) as string[]).join(',')};
  });
  const [step, setStep] = useState(0);
  const [f, setF] = useState({title: '', description: '', tags: ''});
  const [blockMsg, setBlockMsg] = useState('');
  useEffect(() => { if (data && step === 0) { setF(data); setStep(1); } }, [data]);
  if (error) return <Msg text={error} ok={false} onOk={back} />;
  if (step === 0) return <Text>Leyendo snippet actual…</Text>;
  const run = async () => {
    const r = await runPy([SCRIPTS + 'manage.py', 'metadata', video.id, '--title', f.title, '--description', f.description, '--tags', f.tags]);
    done({text: r.code === 0 ? r.out : (r.err || r.out), ok: r.code === 0});
  };
  if (step === 1) return (<Box flexDirection="column"><Header crumb="home > canal > editar" title="Paso 1/3 · Título" /><TextInput limit={YT_LIMITS.title} warn={titleWarning(f.title, f.title.split(/\s+/).length)} initial={f.title} onSubmit={v => { const e = validateTitle(v); if (e) { setBlockMsg(e); return; } setBlockMsg(''); setF(s => ({...s, title: v})); setStep(2); }} onBack={back} />{blockMsg && <Text color="red">{blockMsg}</Text>}</Box>);
  if (step === 2) return (<Box flexDirection="column"><Header crumb="home > canal > editar" title="Paso 2/3 · Descripción" /><Text dimColor>Enter = salto de línea; Ctrl+S para seguir</Text><TextInput multiline limit={YT_LIMITS.description} initial={f.description} onSubmit={v => { const e = validateDescription(v); if (e) { setBlockMsg(e); return; } setBlockMsg(''); setF(s => ({...s, description: v})); setStep(3); }} onBack={() => setStep(1)} />{blockMsg && <Text color="red">{blockMsg}</Text>}</Box>);
  if (step === 3) return (<Box flexDirection="column"><Header crumb="home > canal > editar" title="Paso 3/3 · Tags" /><TextInput limit={YT_LIMITS.tags} initial={f.tags} onSubmit={v => { const e = validateTags(v); if (e) { setBlockMsg(e); return; } setBlockMsg(''); setF(s => ({...s, tags: v})); setStep(4); }} onBack={() => setStep(2)} />{blockMsg && <Text color="red">{blockMsg}</Text>}</Box>);
  return (
    <Box flexDirection="column">
      <Header crumb="home > canal > confirmar" title="Confirma cambios" />
      <Text dimColor>Se re-envía el snippet COMPLETO (la API no acepta parcial).</Text>
      <Text>Título ({f.title.length}/{YT_LIMITS.title}): {f.title}</Text>
      <Text>Descripción ({f.description.length}/{YT_LIMITS.description}):</Text>
      <Text dimColor>{short(f.description || '(vacía)')}</Text>
      <Select items={[{label: 'Guardar cambios', value: 'go'}, {label: 'Cancelar', value: 'no'}]} onSelect={v => (v === 'go' ? run() : back())} />
    </Box>
  );
}

function MetaFileAction({video, done, back}: {video: RemoteItem; done: (m: {text: string; ok: boolean}) => void; back: () => void}) {
  return (
    <Box flexDirection="column">
      <Text bold>Path del .meta.toml (de exports/)</Text>
      <Text dimColor>Tip: genera/edita con "Generar metadata (.toml)" y pega aquí la ruta.</Text>
      <TextInput
        initial=""
        onSubmit={async v => {
          const r = await runPy([SCRIPTS + 'manage.py', 'metadata', video.id, '--from-file', v.trim()]);
          done({text: r.code === 0 ? r.out : (r.err || r.out), ok: r.code === 0});
        }}
        onBack={back}
      />
    </Box>
  );
}

function ThumbAction({video, done, back}: {video: RemoteItem; done: (m: {text: string; ok: boolean}) => void; back: () => void}) {
  return (
    <Box flexDirection="column">
      <Text bold>Path del PNG/JPG 1280x720 (&lt;2MB)</Text>
      <Text dimColor>Sugerencia: channel/brand/thumbnails/thumb-*.png</Text>
      <TextInput
        initial=""
        onSubmit={async v => {
          const r = await runPy([SCRIPTS + 'manage.py', 'thumbnail', video.id, v.trim()]);
          done({text: r.code === 0 ? r.out : (r.err || r.out), ok: r.code === 0});
        }}
        onBack={back}
      />
    </Box>
  );
}

function DeleteAction({video, done, back}: {video: RemoteItem; done: (m: {text: string; ok: boolean}) => void; back: () => void}) {
  const [step, setStep] = useState(1);
  if (step === 1)
    return (
      <Box flexDirection="column">
        <Text color="red" bold>Borrar "{video.title}" es IRREVERSIBLE. ¿Seguro? (1/2)</Text>
        <Select items={[{label: 'Sí, seguir', value: 'y'}, {label: 'No, cancelar', value: 'n'}]} onSelect={v => (v === 'y' ? setStep(2) : back())} />
      </Box>
    );
  return (
    <Box flexDirection="column">
      <Text color="red" bold>Última oportunidad. Escribe el video ID para confirmar (2/2): {video.id}</Text>
      <TextInput
        initial=""
        onSubmit={async v => {
          if (v.trim() !== video.id) { done({text: 'no coincide: cancelado, nada se borró', ok: false}); return; }
          const r = await runPy([SCRIPTS + 'manage.py', 'delete', video.id, '--confirm', video.id]);
          done({text: r.code === 0 ? r.out : (r.err || r.out), ok: r.code === 0});
        }}
        onBack={back}
      />
    </Box>
  );
}

type QueueItem = {
  stem: string; title: string; publish_local: string; timezone: string; publish_at: string;
  status: string; video_id: string | null; error: string;
};
type QueueBadge = 'pending' | 'uploading' | 'uploaded' | 'failed';

function QueueList({go, pick}: {go: (s: string) => void; pick: (it: QueueItem) => void}) {
  const {data, error} = useAsync(async () => {
    const r = await runPy([QUEUE_PY, 'list', '--json']);
    if (r.code !== 0) throw new Error(r.err || r.out || 'falló la lista de programados');
    return JSON.parse(r.out || '[]') as QueueItem[];
  });
  if (error) return <Msg text={error} ok={false} onOk={() => go('home')} />;
  if (!data) return <Text>Cargando cola…</Text>;
  if (data.length === 0)
    return (
      <Box flexDirection="column">
        <Header crumb="home > cola" title="Videos programados" />
        <Text>No hay videos programados. Genera metadata con fecha en el .toml o elige «Programar video».</Text>
        <Select
          items={[{label: 'Programar video', value: 'add'}, {label: 'Volver', value: 'back'}]}
          onSelect={v => go(v === 'add' ? 'queueadd' : 'home')}
        />
      </Box>
    );
  const badgeOf = (s: string): QueueBadge =>
    (s === 'pending' || s === 'uploading' || s === 'uploaded' ? s : 'failed');
  return (
    <Select
      crumb="home > cola" title="Videos programados" filterable
      items={[
        ...data.map(d => ({
          label: d.title || d.stem,
          detail: `${formatPublish(d.publish_local)} ${d.timezone} · ${d.status}${d.video_id ? ` · ${d.video_id}` : ''}${d.error ? ` · ${short(d.error, 60)}` : ''}`,
          badge: badgeOf(d.status),
          value: d.stem,
        })),
        {label: 'Programar video', value: 'add'},
        {label: 'Volver', value: 'back'},
      ]}
      onSelect={v => (v === 'back' ? go('home') : v === 'add' ? go('queueadd') : pick(data.find(d => d.stem === v)!))}
    />
  );
}

function QueueUploadNow({done}: {done: (m: {text: string; ok: boolean}) => void}) {
  const [pct, setPct] = useState(0);
  const [progress, setProgress] = useState('');
  useEffect(() => {
    runPy([QUEUE_PY, 'tick'], line => {
      const p = pctOf(line);
      if (p !== null) { setPct(p); setProgress(line); } else if (line) setProgress(line);
    }).then(r => done({text: r.code === 0 ? (r.out || 'Listo: cola procesada') : (r.err || r.out), ok: r.code === 0}));
  }, []);
  return (
    <Box flexDirection="column">
      <Header crumb="home > cola > subir" title="Subiendo pendientes…" />
      <ProgressBar pct={pct} label={progress} />
    </Box>
  );
}

function QueueStatusView({back}: {back: () => void}) {
  const {data, error} = useAsync(async () => {
    const r = await runPy([QUEUE_PY, 'status']);
    if (r.code !== 0) throw new Error(r.err || r.out || 'falló el estado');
    const logs = await runRaw(['tail', '-n', '10', LOG_FILE]);
    return `${r.out}\n${logs.out || '(sin registros todavía)'}`;
  });
  if (error) return <Msg text={error} ok={false} onOk={back} />;
  if (!data) return <Text>Leyendo estado…</Text>;
  return (
    <Box flexDirection="column">
      <Header crumb="home > cola > estado" title="Estado de la cola" />
      <Text>{data}</Text>
      <Select items={[{label: 'Listo', value: 'ok'}]} onSelect={back} />
    </Box>
  );
}

function QueueCancel({item, done, back}: {
  item: QueueItem; done: (m: {text: string; ok: boolean}) => void; back: () => void;
}) {
  const [step, setStep] = useState(1);
  if (step === 1)
    return (
      <Box flexDirection="column">
        <Text color="red" bold>Cancelar la programación de "{item.title || item.stem}" no subirá el video. ¿Seguro? (1/2)</Text>
        <Select items={[{label: 'Sí, seguir', value: 'y'}, {label: 'No, cancelar', value: 'n'}]}
          onSelect={v => (v === 'y' ? setStep(2) : back())} />
      </Box>
    );
  return (
    <Box flexDirection="column">
      <Text color="red" bold>Última oportunidad. Escribe el nombre exacto para confirmar (2/2): {item.stem}</Text>
      <TextInput
        initial=""
        onSubmit={async v => {
          if (v.trim() !== item.stem) { done({text: 'no coincide: cancelado, nada se borró', ok: false}); return; }
          const r = await runPy([QUEUE_PY, 'cancel', item.stem]);
          done({text: r.code === 0 ? r.out : (r.err || r.out), ok: r.code === 0});
        }}
        onBack={back}
      />
    </Box>
  );
}

function QueueMenu({item, go}: {item: QueueItem; go: (s: string) => void}) {
  const [action, setAction] = useState('');
  const [msg, setMsg] = useState<{text: string; ok: boolean} | null>(null);
  if (msg) return <Msg text={msg.text} ok={msg.ok} onOk={() => go(msg.ok ? 'queue' : 'queuemenu')} />;
  if (action === 'now') return <QueueUploadNow done={setMsg} />;
  if (action === 'status') return <QueueStatusView back={() => setAction('')} />;
  if (action === 'cancel') return <QueueCancel item={item} done={setMsg} back={() => setAction('')} />;
  return (
    <Box flexDirection="column">
      <Header crumb="home > cola > video" title={short(item.title || item.stem, 60)} />
      <Text dimColor>{formatPublish(item.publish_local)} {item.timezone} · {item.status}{item.video_id ? ` · ${item.video_id}` : ''}</Text>
      <Select
        items={[
          {label: 'Subir pendientes ahora', value: 'now'},
          {label: 'Ver estado / logs', value: 'status'},
          {label: 'Cancelar programación (doble confirmación)', value: 'cancel'},
          {label: 'Volver', value: 'back'},
        ]}
        onSelect={v => (v === 'back' ? go('queue') : setAction(v))}
      />
    </Box>
  );
}

function App({initial}: {initial: string}) {
  const [screen, setScreen] = useState(initial === 'manage' ? 'remote' : initial === 'upload' ? 'local' : initial === 'prep' ? 'prep' : initial === 'meta' ? 'meta' : initial === 'queue' ? 'queue' : 'home');
  const [file, setFile] = useState<LocalItem | null>(null);
  const [queueItem, setQueueItem] = useState<QueueItem | null>(null);
  const [metaFile, setMetaFile] = useState<LocalItem | null>(null);
  const [raw, setRaw] = useState<LocalItem | null>(null);
  const [video, setVideo] = useState<RemoteItem | null>(null);
  if (screen === 'home') return <Home go={setScreen} />;
  if (screen === 'local') return <LocalList go={setScreen} pick={it => { setFile(it); setScreen('form'); }} />;
  if (screen === 'form' && file) return <UploadForm file={file} go={setScreen} />;
  if (screen === 'meta') return <MetaList go={setScreen} pick={it => { setMetaFile(it); setScreen('metaform'); }} />;
  if (screen === 'metaform' && metaFile) return <MetaGenForm file={metaFile} go={setScreen} />;
  if (screen === 'prep') return <RawList go={setScreen} pick={it => { setRaw(it); setScreen('prepform'); }} />;
  if (screen === 'prepform' && raw) return <ProcessForm file={raw} go={setScreen} />;
  if (screen === 'remote') return <RemoteList go={setScreen} pick={it => { setVideo(it); setScreen('item'); }} />;
  if (screen === 'item' && video) return <ItemMenu video={video} go={setScreen} />;
  if (screen === 'queue') return <QueueList go={setScreen} pick={it => { setQueueItem(it); setScreen('queuemenu'); }} />;
  if (screen === 'queueadd') return <LocalList go={setScreen} pick={it => { setFile(it); setScreen('queueform'); }} />;
  if (screen === 'queueform' && file) return <UploadForm file={file} go={setScreen} mode="queue" />;
  if (screen === 'queuemenu' && queueItem) return <QueueMenu item={queueItem} go={setScreen} />;
  return <Home go={setScreen} />;
}

render(<App initial={process.argv[2] ?? 'home'} />);
