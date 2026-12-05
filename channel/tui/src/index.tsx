import React, {useEffect, useState} from 'react';
import {render, Box, Text} from 'ink';
import {Select, TextInput, Msg} from './components.js';

const PY = 'python3';
const SCRIPTS = new URL('../../scripts/', import.meta.url).pathname;
const RAW_DIR = new URL('../../videos/raw/', import.meta.url).pathname;

type LocalItem = {name: string; path: string; mtime: string; size_mb: number; duration_s: number; width: number; height: number};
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
      <Text bold>Otro Server · YouTube</Text>
      <Select
        items={[
          {label: 'Subir video de exports/', value: 'local'},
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
        <Text>No hay renders. Pon el mp4 en videos/exports/ con nombre YYYY-MM-DD_serie_titulo.</Text>
        <Select items={[{label: 'Volver', value: 'back'}]} onSelect={() => go('home')} />
      </Box>
    );
  return (
    <Box flexDirection="column">
      <Text bold>Elegir video de exports/</Text>
      <Select
        items={[...data.map(d => ({
          label: `${d.name} · ${d.size_mb}MB ${fmtDur(d.duration_s)} ${d.width}x${d.height} ${d.mtime}`,
          value: d.path,
        })), {label: 'Volver', value: 'back'}]}
        onSelect={v => (v === 'back' ? go('home') : pick(data.find(d => d.path === v)!))}
      />
    </Box>
  );
}

function UploadForm({file, go}: {file: LocalItem; go: (s: string) => void}) {
  const [step, setStep] = useState<'load' | 'title' | 'desc' | 'tags' | 'privacy' | 'confirm' | 'run' | 'done' | 'fail'>('load');
  const [form, setForm] = useState({title: '', description: '', tags: '', privacy: 'private'});
  const [result, setResult] = useState('');
  const [progress, setProgress] = useState('');

  useEffect(() => {
    runPy([SCRIPTS + 'prefill.py', file.name]).then(r => {
      try { const j = JSON.parse(r.out); setForm({title: j.title, description: j.description, tags: j.tags, privacy: j.privacy}); }
      catch { setForm(f => ({...f, title: file.name})); }
      setStep('title');
    });
  }, []);

  useEffect(() => {
    if (step !== 'run') return;
    runPy([SCRIPTS + 'upload.py', file.path, '--title', form.title, '--description', form.description, '--tags', form.tags, '--privacy', form.privacy],
      line => { if (line.startsWith('progreso:')) setProgress(line); })
      .then(r => { setResult(r.code === 0 ? r.out : `falló: ${r.err || r.out}`); setStep(r.code === 0 ? 'done' : 'fail'); });
  }, [step]);

  if (step === 'load') return <Text>Generando prefill desde naming.md + copy/…</Text>;
  if (step === 'title') return (<Box flexDirection="column"><Text bold>Título</Text><TextInput initial={form.title} onSubmit={v => { setForm(f => ({...f, title: v})); setStep('desc'); }} onBack={() => go('local')} /></Box>);
  if (step === 'desc') return (<Box flexDirection="column"><Text bold>Descripción (Enter = salto de línea; Alt+Enter para seguir)</Text><TextInput multiline initial={form.description} onSubmit={v => { setForm(f => ({...f, description: v || f.description})); setStep('tags'); }} onBack={() => setStep('title')} /></Box>);
  if (step === 'tags') return (<Box flexDirection="column"><Text bold>Tags (separados por coma)</Text><TextInput initial={form.tags} onSubmit={v => { setForm(f => ({...f, tags: v})); setStep('privacy'); }} onBack={() => setStep('desc')} /></Box>);
  if (step === 'privacy') return (<Box flexDirection="column"><Text bold>Privacidad</Text><Select items={['private', 'unlisted', 'public'].map(p => ({label: p, value: p}))} onSelect={v => { setForm(f => ({...f, privacy: v})); setStep('confirm'); }} onBack={() => setStep('tags')} /></Box>);
  if (step === 'confirm')
    return (
      <Box flexDirection="column">
        <Text>Archivo: {file.name} ({file.size_mb}MB)</Text>
        <Text>Título: {form.title}</Text>
        <Text>Descripción:</Text>
        <Text>{form.description || '(vacía)'}</Text>
        <Text>Privacidad: {form.privacy}</Text>
        <Select
          items={[{label: `Subir a YouTube como ${form.privacy}`, value: 'go'}, {label: 'Volver', value: 'back'}]}
          onSelect={v => (v === 'go' ? setStep('run') : setStep('privacy'))}
        />
      </Box>
    );
  if (step === 'run') return <Text>Subiendo… {progress}</Text>;
  return <Msg text={result} ok={step === 'done'} onOk={() => go('home')} />;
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
    <Box flexDirection="column">
      <Text bold>Elegir crudo de raw/ (sale a exports/ con nombre YYYY-MM-DD_serie_titulo)</Text>
      <Select
        items={[...data.map(d => ({
          label: `${d.name} · ${d.size_mb}MB ${fmtDur(d.duration_s)} ${d.width}x${d.height} ${d.mtime}`,
          value: d.path,
        })), {label: 'Volver', value: 'back'}]}
        onSelect={v => (v === 'back' ? go('home') : pick(data.find(d => d.path === v)!))}
      />
    </Box>
  );
}

function ProcessForm({file, go}: {file: LocalItem; go: (s: string) => void}) {
  const [step, setStep] = useState<'serie' | 'titulo' | 'confirm' | 'dry' | 'drydone' | 'run' | 'done' | 'fail'>('serie');
  const [serie, setSerie] = useState('gameplay');
  const [titulo, setTitulo] = useState(file.name.replace(/\.mp4$/i, '').replace(/_/g, '-').slice(0, 60));
  const [result, setResult] = useState('');
  const [dryinfo, setDryinfo] = useState('');
  const [progress, setProgress] = useState('');

  const baseArgs = [SCRIPTS + 'process.py', file.path, '--serie', serie, '--titulo', titulo];

  useEffect(() => {
    if (step !== 'dry' && step !== 'run') return;
    const args = step === 'dry' ? [...baseArgs, '--dry-run'] : [...baseArgs, '--force'];
    runPy(args, line => { if (line.startsWith('progreso:')) setProgress(line); })
      .then(r => {
        if (step === 'dry') {
          try {
            const j = JSON.parse(r.out);
            setDryinfo(`Cortaría ${j.cuts.length} tramos, ahorra ${Math.round(j.duration_cut)}s de ${Math.round(j.duration_in)}s (${j.cut_ratio_pct}%).`);
          } catch { setDryinfo(r.out.slice(0, 300) || r.err.slice(0, 300)); }
          setStep(r.code === 0 ? 'drydone' : 'fail');
          if (r.code !== 0) setResult(`falló dry-run: ${r.err || r.out}`);
        } else {
          setResult(r.code === 0 ? r.out : `falló: ${r.err || r.out}`);
          setStep(r.code === 0 ? 'done' : 'fail');
        }
      });
  }, [step]);

  if (step === 'serie') return (<Box flexDirection="column"><Text bold>Serie (para YYYY-MM-DD_serie_titulo)</Text><Select items={['recopilacion', 'gameplay', 'tutorial'].map(s => ({label: s, value: s}))} onSelect={v => { setSerie(v); setStep('titulo'); }} onBack={() => go('prep')} /></Box>);
  if (step === 'titulo') return (<Box flexDirection="column"><Text bold>Título corto (guiones, sin espacios)</Text><TextInput initial={titulo} onSubmit={v => { setTitulo(v || titulo); setStep('confirm'); }} onBack={() => setStep('serie')} /></Box>);
  if (step === 'confirm')
    return (
      <Box flexDirection="column">
        <Text>Crudo: {file.name} ({file.size_mb}MB)</Text>
        <Text>Sale a: exports/ + {'<fecha>_'}{serie}_{titulo || '...'}.mp4 (CRF 18, preserva {file.width}x{file.height})</Text>
        <Select
          items={[
            {label: 'Ver cortes primero (dry-run)', value: 'dry'},
            {label: 'Procesar directo', value: 'run'},
            {label: 'Volver', value: 'back'},
          ]}
          onSelect={v => (v === 'back' ? setStep('titulo') : setStep(v as 'dry' | 'run'))}
        />
      </Box>
    );
  if (step === 'dry') return <Text>Analizando silencios + congelados… {progress}</Text>;
  if (step === 'drydone')
    return (
      <Box flexDirection="column">
        <Text>{dryinfo}</Text>
        <Select
          items={[{label: 'Procesar de verdad a exports/', value: 'go'}, {label: 'Volver', value: 'back'}]}
          onSelect={v => (v === 'go' ? setStep('run') : setStep('confirm'))}
        />
      </Box>
    );
  if (step === 'run') return <Text>Procesando… {progress}</Text>;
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
  return (
    <Box flexDirection="column">
      <Text bold>Videos de @OtroServerMC</Text>
      <Select
        items={[...data.map(d => ({label: `${d.published} [${d.privacy}] ${d.views} views · ${d.title}`, value: d.id})), {label: 'Volver', value: 'back'}]}
        onSelect={v => (v === 'back' ? go('home') : pick(data.find(d => d.id === v)!))}
      />
    </Box>
  );
}

function ItemMenu({video, go}: {video: RemoteItem; go: (s: string) => void}) {
  const [action, setAction] = useState('');
  const [msg, setMsg] = useState<{text: string; ok: boolean} | null>(null);
  if (msg) return <Msg text={msg.text} ok={msg.ok} onOk={() => (msg.ok ? go('remote') : setMsg(null))} />;
  if (action === 'privacy') return <PrivacyAction video={video} done={setMsg} back={() => setAction('')} />;
  if (action === 'meta') return <MetaAction video={video} done={setMsg} back={() => setAction('')} />;
  if (action === 'thumb') return <ThumbAction video={video} done={setMsg} back={() => setAction('')} />;
  if (action === 'delete') return <DeleteAction video={video} done={setMsg} back={() => setAction('')} />;
  return (
    <Box flexDirection="column">
      <Text bold>{video.title}</Text>
      <Text dimColor>{video.published} · {video.privacy} · {video.views} views · {video.id}</Text>
      <Select
        items={[
          {label: 'Cambiar privacidad', value: 'privacy'},
          {label: 'Editar título / descripción / tags', value: 'meta'},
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
  useEffect(() => { if (data && step === 0) { setF(data); setStep(1); } }, [data]);
  if (error) return <Msg text={error} ok={false} onOk={back} />;
  if (step === 0) return <Text>Leyendo snippet actual…</Text>;
  const run = async () => {
    const r = await runPy([SCRIPTS + 'manage.py', 'metadata', video.id, '--title', f.title, '--description', f.description, '--tags', f.tags]);
    done({text: r.code === 0 ? r.out : (r.err || r.out), ok: r.code === 0});
  };
  if (step === 1) return (<Box flexDirection="column"><Text bold>Título</Text><TextInput initial={f.title} onSubmit={v => { setF(s => ({...s, title: v})); setStep(2); }} onBack={back} /></Box>);
  if (step === 2) return (<Box flexDirection="column"><Text bold>Descripción (Enter = salto de línea; Alt+Enter para seguir)</Text><TextInput multiline initial={f.description} onSubmit={v => { setF(s => ({...s, description: v})); setStep(3); }} onBack={() => setStep(1)} /></Box>);
  if (step === 3) return (<Box flexDirection="column"><Text bold>Tags</Text><TextInput initial={f.tags} onSubmit={v => { setF(s => ({...s, tags: v})); setStep(4); }} onBack={() => setStep(2)} /></Box>);
  return (
    <Box flexDirection="column">
      <Text>Se re-envía el snippet COMPLETO (la API no acepta parcial).</Text>
      <Text>Título: {f.title}</Text>
      <Text>Descripción:</Text>
      <Text>{f.description || '(vacía)'}</Text>
      <Select items={[{label: 'Guardar cambios', value: 'go'}, {label: 'Cancelar', value: 'no'}]} onSelect={v => (v === 'go' ? run() : back())} />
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
  const [screen, setScreen] = useState(initial === 'manage' ? 'remote' : initial === 'upload' ? 'local' : initial === 'prep' ? 'prep' : 'home');
  const [file, setFile] = useState<LocalItem | null>(null);
  const [raw, setRaw] = useState<LocalItem | null>(null);
  const [video, setVideo] = useState<RemoteItem | null>(null);
  if (screen === 'home') return <Home go={setScreen} />;
  if (screen === 'local') return <LocalList go={setScreen} pick={it => { setFile(it); setScreen('form'); }} />;
  if (screen === 'form' && file) return <UploadForm file={file} go={setScreen} />;
  if (screen === 'prep') return <RawList go={setScreen} pick={it => { setRaw(it); setScreen('prepform'); }} />;
  if (screen === 'prepform' && raw) return <ProcessForm file={raw} go={setScreen} />;
  if (screen === 'remote') return <RemoteList go={setScreen} pick={it => { setVideo(it); setScreen('item'); }} />;
  if (screen === 'item' && video) return <ItemMenu video={video} go={setScreen} />;
  return <Home go={setScreen} />;
}

render(<App initial={process.argv[2] ?? 'home'} />);
