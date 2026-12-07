import React, {useEffect, useState} from 'react';
import {render, Box, Text, useApp} from 'ink';
import {Select, TextInput, Msg, Header, ProgressBar, parseProgress, YT_LIMITS, validateTitle, validateTags, validateDescription, titleWarning} from './components.js';

const PY = 'python3';
const SCRIPTS = new URL('../../scripts/', import.meta.url).pathname;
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

function UploadForm({file, go}: {file: LocalItem; go: (s: string) => void}) {
  const [step, setStep] = useState<'load' | 'title' | 'desc' | 'tags' | 'privacy' | 'confirm' | 'run' | 'done' | 'fail'>('load');
  const [form, setForm] = useState({title: '', description: '', tags: '', privacy: 'private'});
  const [result, setResult] = useState('');
  const [progress, setProgress] = useState('');
  const [pct, setPct] = useState(0);
  const [blockMsg, setBlockMsg] = useState('');

  useEffect(() => {
    runPy([SCRIPTS + 'prefill.py', file.name]).then(r => {
      try { const j = JSON.parse(r.out); setForm({title: j.title, description: j.description, tags: j.tags, privacy: j.privacy}); }
      catch { setForm(f => ({...f, title: file.name})); }
      setStep('title');
    });
  }, []);

  useEffect(() => {
    if (step !== 'run') return;
    const args = file.has_meta && file.meta_path
      ? [SCRIPTS + 'upload.py', file.path, '--from-file', file.meta_path]
      : [SCRIPTS + 'upload.py', file.path, '--title', form.title, '--description', form.description, '--tags', form.tags, '--privacy', form.privacy];
    runPy(args,
      line => { const p = pctOf(line); if (p !== null) { setPct(p); setProgress(line); } else if (line) setProgress(line); })
      .then(r => { setResult(r.code === 0 ? r.out : `falló: ${r.err || r.out}`); setStep(r.code === 0 ? 'done' : 'fail'); });
  }, [step]);

  if (step === 'load') return <Text>Generando prefill desde naming.md + copy/…</Text>;
  if (step === 'title') {
    const warn = titleWarning(form.title, file.name.split('_').pop()?.split('-').length ?? 0);
    return (<Box flexDirection="column"><Header crumb="home > subir > formulario" title="Paso 1/4 · Título" /><TextInput limit={YT_LIMITS.title} warn={warn} initial={form.title} onSubmit={v => { const e = validateTitle(v); if (e) { setBlockMsg(e); return; } setBlockMsg(''); setForm(f => ({...f, title: v})); setStep('desc'); }} onBack={() => go('local')} />{blockMsg && <Text color="red">{blockMsg}</Text>}</Box>);
  }
  if (step === 'desc') return (<Box flexDirection="column"><Header crumb="home > subir > formulario" title="Paso 2/4 · Descripción" /><Text dimColor>Enter = salto de línea; Alt+Enter para seguir</Text><TextInput multiline limit={YT_LIMITS.description} initial={form.description} onSubmit={v => { const e = validateDescription(v || form.description); if (e) { setBlockMsg(e); return; } setBlockMsg(''); setForm(f => ({...f, description: v || f.description})); setStep('tags'); }} onBack={() => setStep('title')} />{blockMsg && <Text color="red">{blockMsg}</Text>}</Box>);
  if (step === 'tags') return (<Box flexDirection="column"><Header crumb="home > subir > formulario" title="Paso 3/4 · Tags" /><Text dimColor>Separados por coma</Text><TextInput limit={YT_LIMITS.tags} initial={form.tags} onSubmit={v => { const e = validateTags(v); if (e) { setBlockMsg(e); return; } setBlockMsg(''); setForm(f => ({...f, tags: v})); setStep('privacy'); }} onBack={() => setStep('desc')} />{blockMsg && <Text color="red">{blockMsg}</Text>}</Box>);
  if (step === 'privacy') return (<Box flexDirection="column"><Header crumb="home > subir > formulario" title="Paso 4/4 · Privacidad" /><Select items={['private', 'unlisted', 'public'].map(p => ({label: p, value: p}))} onSelect={v => { setForm(f => ({...f, privacy: v})); setStep('confirm'); }} onBack={() => setStep('tags')} /></Box>);
  if (step === 'confirm') {
    const tErr = validateTitle(form.title);
    const warn = titleWarning(form.title, file.name.split('_').pop()?.split('-').length ?? 0);
    return (
      <Box flexDirection="column">
        <Header crumb="home > subir > confirmar" title="Confirma antes de subir" />
        <Text>Archivo: {file.name} ({file.size_mb}MB)</Text>
        {file.has_meta
          ? <Text dimColor>Usa {file.meta_path} (lo editado a mano manda).</Text>
          : <Text dimColor>Sin .toml: se sube lo del formulario.</Text>}
        <Text>Título ({form.title.length}/{YT_LIMITS.title}): {form.title}</Text>
        {warn && <Text color="yellow">{warn}</Text>}
        <Text>Descripción ({form.description.length}/{YT_LIMITS.description}):</Text>
        <Text dimColor>{short(form.description || '(vacía)')}</Text>
        <Text>Privacidad: {form.privacy}</Text>
        {tErr && <Text color="red">{tErr}</Text>}
        <Select
          items={[{label: file.has_meta ? `Subir usando .toml como ${form.privacy}` : `Subir a YouTube como ${form.privacy}`, value: 'go'}, {label: 'Volver', value: 'back'}]}
          onSelect={v => {
            if (v === 'go') {
              if (tErr) return;
              setStep('run');
            } else setStep('privacy');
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
  const [step, setStep] = useState<'choose' | 'txtpath' | 'about' | 'run' | 'edit' | 'done' | 'fail'>('choose');
  const [templates, setTemplates] = useState<string[]>([]);
  const [tpl, setTpl] = useState('');
  const [caps, setCaps] = useState<'auto' | 'txt' | 'no' | ''>('');
  const [result, setResult] = useState('');
  useEffect(() => {
    runPy([SCRIPTS + 'prefill.py', '--list-templates']).then(r => {
      try { const t = (JSON.parse(r.out).templates ?? []) as string[]; setTemplates(t); if (t.length === 1) setTpl(t[0]); }
      catch { setTemplates([]); }
    });
  }, []);
  const gen = (template: string, capsMode: string, capsSrc: string, about = '') => {
    setStep('run');
    const args = [SCRIPTS + 'prefill.py', file.path, '--write', '--template', template];
    if (file.has_meta) args.push('--force');
    const traceDir = file.path.replace(/\.mp4$/i, '') + '.chapters-trace';
    if (capsSrc) {
      args.push('--chapters', capsSrc);
      // Traza siempre en TUI cuando hay capítulos: permite auditar qué vio
      // y qué dijo el modelo sin re-correr (ver run.json + vlm-response.txt).
      args.push('--trace-dir', traceDir);
    }
    if (about.trim()) args.push('--about', about.trim());
    runPy(args).then(async r => {
      let created = '';
      let traced = '';
      try { const j = JSON.parse(r.out); created = j.file ?? ''; traced = j.trace ?? ''; }
      catch { setResult(`falló: ${r.err || r.out}`); setStep('fail'); return; }
      // Se abre solo en nvim (o $EDITOR/vi): al salir del editor vuelve al menú.
      setStep('edit');
      const bin = Bun.which('nvim') ?? null;
      const cmd = bin ? [bin, created] : (process.env.EDITOR ?? 'vi').split(' ').concat(created);
      await suspendTerminal(async () => {
        const proc = Bun.spawn(cmd, {stdin: 'inherit', stdout: 'inherit', stderr: 'inherit'});
        await proc.exited;
      });
      setResult(`Listo: ${created} (template ${template}).${traced ? ` Traza en ${traced}.` : ''} Ya puedes subirlo o actualizar el video.`);
      setStep('done');
    });
  };
  if (step === 'run') return <Text>Generando .toml…</Text>;
  if (step === 'edit') return <Text>Abriendo editor… (al salir vuelves aquí)</Text>;
  if (step === 'done' || step === 'fail') return <Msg text={result} ok={step === 'done'} onOk={() => go('home')} />;
  if (step === 'about')
    return (
      <Box flexDirection="column">
        <Header crumb="home > metadata > contexto" title={`¿De qué trata? · ${file.name}`} />
        <Text dimColor>Una línea para guiar los títulos (Enter vacío = omitir, se usa el título)</Text>
        <TextInput
          initial=""
          onSubmit={v => gen(tpl, 'auto', file.path, v)}
          onBack={() => setStep('choose')}
        />
      </Box>
    );
  if (step === 'txtpath')
    return (
      <Box flexDirection="column">
        <Header crumb="home > metadata > capítulos" title={`Capítulos desde archivo · ${file.name}`} />
        <Text dimColor>Path del .txt con capítulos (MM:SS título por línea)</Text>
        <TextInput
          initial=""
          onSubmit={v => (v.trim() ? gen(tpl, 'txt', v.trim()) : setStep('choose'))}
          onBack={() => setStep('choose')}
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
          {label: 'Automáticos del video', value: 'auto'},
          {label: 'Desde archivo .txt', value: 'txt'},
          {label: 'Sin capítulos', value: 'no'},
          {label: 'Cambiar template', value: 'retpl'},
          {label: 'Volver', value: 'back'},
        ]}
        onSelect={v => {
          if (v === 'back') { go('meta'); return; }
          if (v === 'retpl') { setTpl(''); return; }
          if (v === 'txt') { setCaps('txt'); setStep('txtpath'); return; }
          if (v === 'auto') { setCaps('auto'); setStep('about'); return; }
          setCaps(v as 'auto' | 'no');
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
  if (step === 'dry') return (<Box flexDirection="column"><Header crumb="home > preparar" title="Vista previa de cortes…" /><ProgressBar pct={pct} label={progress} /></Box>);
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
  if (step === 'run') return (<Box flexDirection="column"><Header crumb="home > preparar" title="Procesando…" /><ProgressBar pct={pct} label={progress} /></Box>);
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
  if (step === 2) return (<Box flexDirection="column"><Header crumb="home > canal > editar" title="Paso 2/3 · Descripción" /><Text dimColor>Enter = salto de línea; Alt+Enter para seguir</Text><TextInput multiline limit={YT_LIMITS.description} initial={f.description} onSubmit={v => { const e = validateDescription(v); if (e) { setBlockMsg(e); return; } setBlockMsg(''); setF(s => ({...s, description: v})); setStep(3); }} onBack={() => setStep(1)} />{blockMsg && <Text color="red">{blockMsg}</Text>}</Box>);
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

function App({initial}: {initial: string}) {
  const [screen, setScreen] = useState(initial === 'manage' ? 'remote' : initial === 'upload' ? 'local' : initial === 'prep' ? 'prep' : initial === 'meta' ? 'meta' : 'home');
  const [file, setFile] = useState<LocalItem | null>(null);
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
  return <Home go={setScreen} />;
}

render(<App initial={process.argv[2] ?? 'home'} />);
