// Test de presencia (cambio add-presence-traffic-indicator) sin red: el sondeo
// se inyecta. Cubre muestreo, huecos, rollup horario, zona local, baseline y
// estados del modelo.
// Uso: node test/presencia.test.mjs   (DB temporal, no toca /data)
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  closeDb,
  getDb,
  guardarHoraPresencia,
  guardarPuntoTipico,
  horasPresenciaEntre,
  muestrasPresencia,
  puntosTipicos,
  purgarMuestrasPresencia,
  registrarMuestraPresencia,
  ultimaMuestraPresencia,
} from '../src/lib/db.ts';
import { loadServidores } from '../src/lib/servidores.ts';
import {
  FLOTA,
  aprenderTipica,
  claveHora,
  configPresencia,
  consolidarHoras,
  detenerPoller,
  diaHoraDeClave,
  escritorActivo,
  ensurePresencia,
  integrar,
  iniciarPoller,
  modeloPresencia,
  mundos,
  nivelDe,
  resolverSondeo,
  sembrarBaseline,
  sembrarBaselines,
  sondear,
  tsAlineado,
} from '../src/lib/presencia.ts';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'www-presencia-test-'));
process.env.DB_PATH = path.join(tmp, 'whitelist.db');

const conf = configPresencia({ PRESENCIA_TZ: 'America/Tijuana', PRESENCIA_INTERVALO_MS: '60000' });
const t0 = Date.UTC(2026, 10, 30, 7, 0, 0); // 23:00 del domingo 29 en Tijuana
const BUCKET = { dia: 0, hora: 23 };
// Hay mundos configurados: "sin datos" significa sin muestras, no sin env.
process.env.SERVERS_JSON = JSON.stringify([
  { name: 'Supervivencia Java', host: 'j.example', port: 25565, backend: 'surv' },
  { name: 'Supervivencia Bedrock', host: 'j.example', port: 19132, edition: 'bedrock', backend: 'surv' },
]);

// --- 1.1 inalcanzable no es vacío -----------------------------------------
{
  const filas = await sondear({
    ahora: t0,
    conf,
    sondeo: async (host) =>
      host === 'malo.example'
        ? { online: false, reachable: false }
        : { online: true, reachable: true, players: 0, max: 20 },
    servidores: loadServidores(
      JSON.stringify([
        { name: 'A Java', host: 'bueno.example', port: 25565, backend: 'a' },
        { name: 'A Bedrock', host: 'malo.example', port: 19132, edition: 'bedrock', backend: 'a' },
      ]),
    ),
  });
  const a = filas.find((f) => f.unidad === 'a');
  assert.ok(a, 'el backend sondeado aparece una sola vez');
  assert.equal(a.online, 0, 'mundo con 0 jugadores = medición de cero');
  assert.equal(a.reachable, true);
  assert.equal(filas.filter((f) => f.unidad === 'a').length, 1, 'una fila por backend');
  const flota = filas.find((f) => f.unidad === FLOTA);
  assert.equal(flota.online, 0);
  assert.equal(flota.reachable, true, 'Java respondió: el mundo sigue contando');
}
{
  const filas = await sondear({
    ahora: t0 + 60_000,
    conf,
    sondeo: async () => ({ online: false, reachable: false }),
    servidores: loadServidores(JSON.stringify([{ name: 'A', host: 'malo.example', backend: 'a2' }])),
  });
  assert.equal(filas[0].online, null, 'sin respuesta = hueco, nunca 0');
  assert.equal(filas[0].reachable, false);
  assert.equal(filas.find((f) => f.unidad === FLOTA).reachable, false, 'flota con hueco no es "vacío"');
}

// --- 1.2 tablas idempotentes ----------------------------------------------
{
  getDb();
  getDb();
  const tablas = getDb()
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'presencia%' ORDER BY name")
    .all()
    .map((r) => r.name);
  assert.deepEqual(tablas, ['presencia_horas', 'presencia_samples', 'presencia_tipica']);
}

// --- 1.3 un mundo por backend, Java manda ---------------------------------
{
  const m = mundos(
    loadServidores(
      JSON.stringify([
        { name: 'Supervivencia Java', host: 'j.example', port: 25565, backend: 'surv' },
        { name: 'Supervivencia Bedrock', host: 'b.example', port: 19132, edition: 'bedrock', backend: 'surv' },
        { name: 'Creativo Java', host: 'c.example', port: 25565, backend: 'crea' },
        { name: 'Sin dirección' },
      ]),
    ),
  );
  assert.equal(m.length, 2, 'dos backends, no tres filas');
  assert.deepEqual(m.map((x) => x.id), ['surv', 'crea']);
  assert.equal(m[0].host, 'j.example', 'el Java da el conteo del mismo server');
  assert.equal(m[0].entradas.length, 2);
  assert.ok(!m.some((x) => x.id === 'Sin dirección'), 'una entrada sin host no se sondea');
}

// --- 2.3 PRESENCIA_SONDEO: objetivo configurable, sin localhost quemado -----
{
  const base = mundos(
    loadServidores(
      JSON.stringify([
        { name: 'Supervivencia Java', host: 'j.example', port: 25565, backend: 'surv' },
        { name: 'Creativo Java', host: 'c.example', port: 25565, backend: 'crea' },
      ]),
    ),
  );
  const vacio = resolverSondeo(base, '');
  assert.equal(vacio[0].host, 'j.example', 'vacío = SERVERS_JSON como hoy');
  const mapa = resolverSondeo(base, JSON.stringify({ surv: 'tun-1.playit.gg', otro: 'x.example' }));
  assert.equal(mapa[0].host, 'tun-1.playit.gg', 'el mapa manda para su backend');
  assert.equal(mapa[1].host, 'c.example', 'el resto no se toca');
  assert.equal(mapa[0].port, 25565, 'el puerto sigue siendo el de SERVERS_JSON');
  assert.equal(resolverSondeo(base, 'no-json')[0].host, 'j.example', 'JSON roto = fallback');
  assert.equal(resolverSondeo(base, '[1,2]')[0].host, 'j.example', 'no-mapa = fallback');
  // Y el sondeo usa el objetivo resuelto, no el hostname original.
  const vistos = [];
  await sondear({
    ahora: t0,
    conf,
    sondeo: async (host, port, edition) => {
      vistos.push([host, port, edition]);
      return { online: true, reachable: true, players: 2, max: 20 };
    },
    servidores: loadServidores(
      JSON.stringify([{ name: 'Supervivencia Java', host: 'j.example', port: 25565, backend: 'surv' }]),
    ),
    guardar: () => {},
  });
  assert.ok(vistos.length > 0, 'el sondeo pega a algún host');
  const antes = process.env.PRESENCIA_SONDEO;
  process.env.PRESENCIA_SONDEO = JSON.stringify({ surv: 'tun-9.playit.gg' });
  vistos.length = 0;
  await sondear({
    ahora: t0,
    conf,
    sondeo: async (host, port, edition) => {
      vistos.push([host, port, edition]);
      return { online: true, reachable: true, players: 2, max: 20 };
    },
    servidores: loadServidores(
      JSON.stringify([{ name: 'Supervivencia Java', host: 'j.example', port: 25565, backend: 'surv' }]),
    ),
    guardar: () => {},
  });
  assert.equal(vistos[0][0], 'tun-9.playit.gg', 'con la var, el ping va al objetivo del mapa');
  if (antes === undefined) delete process.env.PRESENCIA_SONDEO;
  else process.env.PRESENCIA_SONDEO = antes;
}

// --- 1.4 huecos: no se interpolan -----------------------------------------
{
  const salto = 3 * 3_600_000; // 3 horas sin mirar
  const serie = [
    { ts: t0, online: 4, reachable: true },
    { ts: t0 + 60_000, online: 4, reachable: true },
    { ts: t0 + salto, online: null, reachable: false },
    { ts: t0 + salto + 60_000, online: 2, reachable: true },
  ];
  const b = integrar(serie, conf);
  const primero = b.get(claveHora(t0, conf.zona));
  assert.equal(primero.dt, 60_000, 'solo el intervalo corto se atribuye');
  assert.equal(primero.dtOcupado, 60_000, 'los 4 adentro cuentan como tráfico');
  const trasHueco = b.get(claveHora(t0 + salto, conf.zona));
  assert.equal(trasHueco.dtMedido, 0, 'la hora hueca no suma medición alguna');
  assert.equal(trasHueco.alcanzables, 1, 'un solo sondeo bueno en esa hora');
  assert.ok(trasHueco.alcanzables / 60 < conf.coverageMin, 'y por eso su cobertura es baja');
  let dtTotal = 0;
  for (const x of b.values()) dtTotal += x.dt;
  assert.equal(dtTotal, 120_000, 'las 3 horas de hueco no se acreditan como tiempo');
}
{
  // La hora con caída reporta cobertura baja, jamás un occupancy 0 como dato.
  registrarMuestraPresencia({ unidad: 'cae', ts: t0, online: 2, max: 20, reachable: true });
  registrarMuestraPresencia({ unidad: 'cae', ts: t0 + 60_000, online: 2, max: 20, reachable: true });
  registrarMuestraPresencia({ unidad: 'cae', ts: t0 + 1_800_000, online: null, max: null, reachable: false });
  consolidarHoras({ ahora: t0 + 3_600_000, conf, desde: t0 - 60_000 });
  const [hora] = horasPresenciaEntre('cae', claveHora(t0, conf.zona), claveHora(t0, conf.zona));
  assert.ok(hora.coverage < 0.1, `cobertura baja tras la caída (${hora.coverage})`);
  assert.equal(hora.media, 2, 'la media usa solo lo medido');
  assert.equal(hora.pico, 2);
  assert.equal(hora.traficoMinutos, 1, 'un minuto acreditado, no la hora entera');
}

// --- 1.5 bucket en zona local, no en UTC ----------------------------------
{
  assert.equal(claveHora(t0, 'UTC'), '2026-11-3007');
  assert.equal(claveHora(t0, conf.zona), '2026-11-2923');
  assert.deepEqual(diaHoraDeClave('2026-11-2923'), BUCKET);
  assert.deepEqual(diaHoraDeClave('2026-11-3007'), { dia: 1, hora: 7 });
  assert.equal(tsAlineado(t0 + 45_812, conf.intervaloMs), t0);
}

// --- retención: se poda lo crudo, lo rollupeado queda ---------------------
{
  const vieja = t0 - 60 * 3_600_000; // 60h: fuera de la ventana de 48h
  registrarMuestraPresencia({ unidad: 'podar', ts: vieja, online: 1, max: 20, reachable: true });
  guardarHoraPresencia({
    unidad: 'podar',
    hora: claveHora(vieja, conf.zona),
    media: 1,
    pico: 3,
    traficoMinutos: 60,
    muestras: 60,
    alcanzables: 60,
    coverage: 1,
  });
  const podadas = purgarMuestrasPresencia(t0 - conf.retencionMs);
  assert.ok(podadas >= 1, 'la muestra vieja se borra');
  assert.equal(ultimaMuestraPresencia('podar'), undefined);
  assert.equal(
    horasPresenciaEntre('podar', claveHora(vieja, conf.zona), claveHora(vieja, conf.zona)).length,
    1,
    'el rollup de esa hora sobrevive a la poda',
  );
  assert.equal(ultimaMuestraPresencia('a').ts, t0, 'lo reciente no se toca');
}

// --- 2.1 baseline declarada ------------------------------------------------
{
  assert.equal(sembrarBaseline(undefined, 'u1'), 0);
  assert.equal(sembrarBaseline('basura{', 'u2'), 0, 'JSON roto no lanza');
  assert.equal(
    sembrarBaseline(JSON.stringify([[0, 0, 1, 2, 3, 4, 5, 6, 6, 5, 4, 3, 2, 1, 1, 2, 3, 4, 5, 6, 7, 8, 4, 1]]), 'u3'),
    24,
  );
  assert.equal(
    sembrarBaseline(JSON.stringify([{ dia: 1, hora: 20, p50: 3 }, { dia: 5, hora: 21, p50: 6, p75: 9 }]), 'u4'),
    2,
  );
  assert.equal(sembrarBaseline(JSON.stringify({ 3: [1, 1, 1] }), 'u5'), 3);
  assert.equal(sembrarBaseline(JSON.stringify({ 9: [1] }), 'u6'), 0, 'día fuera de rango se ignora');
}

// --- 2.2 aprender solo con historia suficiente -----------------------------
{
  // Mismas 23:00 del sábado, semanales (4 muestras = mismo bucket dia×hora).
  const conf2 = configPresencia({
    PRESENCIA_TZ: 'America/Tijuana',
    PRESENCIA_INTERVALO_MS: '60000',
    PRESENCIA_DIAS_OBSERVADO: '40',
    PRESENCIA_OCURRENCIAS_MIN: '3',
  });
  const base = Date.UTC(2026, 10, 8, 7, 0, 0);
  const ahora = base + 30 * 24 * 3_600_000;
  const SAB = { dia: 6, hora: 23 };
  guardarPuntoTipico({ unidad: 'aprende', ...SAB, p50: 9, p75: 9, coverage: 0, fuente: 'declared', dias: 0 });
  const hora = (d, media) =>
    guardarHoraPresencia({
      unidad: 'aprende',
      hora: claveHora(base + d * 7 * 24 * 3_600_000, conf2.zona),
      media,
      pico: media + 1,
      traficoMinutos: 60,
      muestras: 60,
      alcanzables: 60,
      coverage: 1,
    });
  hora(0, 1);
  hora(1, 2);
  assert.equal(aprenderTipica({ ahora, conf: conf2, unidad: 'aprende' }).observados, 0);
  assert.equal(puntosTipicos('aprende')[0].fuente, 'declared', 'con 2 semanas manda lo declarado');

  hora(2, 3);
  hora(3, 4);
  assert.ok(aprenderTipica({ ahora, conf: conf2, unidad: 'aprende' }).observados >= 1);
  const punto = puntosTipicos('aprende')[0];
  assert.equal(punto.fuente, 'observed', 'con 4 semanas el bucket pasa a aprendido');
  assert.ok(punto.p50 < 9, `aprendido reemplaza al declarado (${punto.p50})`);
  assert.equal(punto.dias, 4);
}

// --- 2.3 los seis estados --------------------------------------------------
{
  registrarMuestraPresencia({ unidad: 's1', ts: t0, online: 0, max: 20, reachable: true });
  assert.equal(modeloPresencia('s1', { ahora: t0, conf }).estado, 'vacio');

  registrarMuestraPresencia({ unidad: 's2', ts: t0, online: 5, max: 20, reachable: true });
  const m2 = modeloPresencia('s2', { ahora: t0, conf });
  assert.equal(m2.estado, 'ok');
  assert.equal(m2.nivel, 'movido', 'umbrales [1,3,6]: 5 adentro es movido, no lleno');

  registrarMuestraPresencia({ unidad: 's3', ts: t0, online: null, max: null, reachable: false });
  assert.equal(modeloPresencia('s3', { ahora: t0, conf }).estado, 'sin-respuesta');

  assert.equal(modeloPresencia('sin-muestras', { ahora: t0, conf }).estado, 'sin-datos');
  const viejo = modeloPresencia('s1', { ahora: t0 + conf.staleMs + 1, conf });
  assert.equal(viejo.estado, 'stale');
  assert.ok(viejo.edadMs > conf.staleMs, 'stale conserva la edad para mostrarla');

  // Nada configurado y nada registrado: la sección sencillamente no se pinta.
  const antes = process.env.SERVERS_JSON;
  delete process.env.SERVERS_JSON;
  assert.equal(modeloPresencia(FLOTA, { ahora: t0 - 40 * 3_600_000, conf }).estado, 'sin-config');
  process.env.SERVERS_JSON = antes;

  assert.deepEqual(conf.niveles, [1, 3, 6]);
  assert.equal(nivelDe(0, conf), 'vacio');
  assert.equal(nivelDe(1, conf), 'tranquilo');
  assert.equal(nivelDe(3, conf), 'movido');
  assert.equal(nivelDe(6, conf), 'lleno');
  assert.equal(nivelDe(null, conf), null);
}

// --- curva: hueco != cero --------------------------------------------------
{
  const ahora = Date.UTC(2026, 10, 30, 7, 0);
  const clave = claveHora(ahora, conf.zona);
  guardarHoraPresencia({ unidad: 's4', hora: clave, media: 3, pico: 5, traficoMinutos: 55, muestras: 60, alcanzables: 60, coverage: 1 });
  guardarHoraPresencia({
    unidad: 's4',
    hora: `${clave.slice(0, 10)}01`,
    media: 0,
    pico: 0,
    traficoMinutos: 0,
    muestras: 2,
    alcanzables: 2,
    coverage: 0.03,
  });
  registrarMuestraPresencia({ unidad: 's4', ts: ahora, online: 3, max: 20, reachable: true });
  const m = modeloPresencia('s4', { ahora, conf });
  const flojo = m.curva.find((p) => p.coverage < conf.coverageMin);
  assert.ok(flojo, 'hay un punto con cobertura baja');
  assert.equal(flojo.media, null, 'un punto mal medido no se pinta en cero');
  assert.equal(m.curva.find((p) => p.coverage === 1).media, 3);
}

// --- 1.6 gate del escritor: cerrado = no-op --------------------------------
{
  delete process.env.PRESENCIA_WRITER;
  assert.equal(ensurePresencia(), false, 'sin gate no arranca nada');
  assert.equal(iniciarPoller(conf), false);
  assert.equal(escritorActivo(), false, 'y no hay bucle corriendo');

  process.env.PRESENCIA_WRITER = '1';
  const antes = process.env.SERVERS_JSON;
  delete process.env.SERVERS_JSON;
  assert.equal(iniciarPoller(conf), false, 'nada que sondear: tampoco arranca');
  process.env.SERVERS_JSON = antes;
  delete process.env.PRESENCIA_WRITER;
}

// --- 2.1b baseline por mapa de unidades -----------------------------------
{
  const perfil = [[1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 6, 5, 4, 3, 2, 1, 1, 2, 3, 4, 5, 6]];
  assert.equal(sembrarBaselines(JSON.stringify({ u7: perfil, u8: perfil }), 'u9'), 48);
  assert.equal(puntosTipicos('u7').length, 24, 'cada unidad siembra la suya');
  assert.equal(puntosTipicos('u9').length, 0, 'la porDefecto no se toca si hay mapa');
  assert.equal(sembrarBaselines(JSON.stringify(perfil)), 24, 'perfil suelto va a la flota');
  assert.equal(sembrarBaselines('no-json'), 0);
}

// --- 4.2 la tarjeta sale de la muestra, con sus cuatro comportamientos -----
{
  const { aplicarMuestras } = await import('../src/lib/presencia.ts');
  const servidores = loadServidores(
    JSON.stringify([
      { name: 'Supervivencia Java', host: 'j.example', port: 25565, backend: 'surv' },
      { name: 'Supervivencia Bedrock', host: 'b.example', port: 19132, edition: 'bedrock', backend: 'surv' },
      { name: 'Caido Java', host: 'caido.example', port: 25565, backend: 'caido' },
      { name: 'NetherNet Bedrock', host: 'nn.example', port: 19132, edition: 'bedrock', backend: 'nn' },
      { name: 'Nuevo Java', host: 'nuevo.example', port: 25565, backend: 'nuevo' },
    ]),
  );
  registrarMuestraPresencia({ unidad: 'surv', ts: t0, online: 3, max: 20, reachable: true });
  registrarMuestraPresencia({ unidad: 'caido', ts: t0, online: null, max: null, reachable: false });
  registrarMuestraPresencia({ unidad: 'nn', ts: t0, online: null, max: null, reachable: true });
  aplicarMuestras(servidores, { ahora: t0, conf });
  const por = Object.fromEntries(servidores.map((s) => [s.nombre, s.live]));
  assert.deepEqual(por['Supervivencia Java'], { online: true, reachable: true, players: 3, max: 20 });
  assert.deepEqual(
    por['Supervivencia Bedrock'],
    { online: true, reachable: true, players: 3, max: 20 },
    'Bedrock hereda el conteo del mismo backend desde la misma muestra',
  );
  assert.deepEqual(por['Caido Java'], { online: false, reachable: false }, 'chip "Sin respuesta"');
  assert.deepEqual(por['NetherNet Bedrock'], { online: true, reachable: true, players: undefined, max: undefined }, 'En línea sin conteo');
  assert.deepEqual(por['Nuevo Java'], { online: false, reachable: false }, 'nunca sondeado: sin respuesta, no cero');

  registrarMuestraPresencia({ unidad: 'vacio', ts: t0, online: 0, max: 20, reachable: true });
  const conCeros = loadServidores(JSON.stringify([{ name: 'Vacio', host: 'v.example', backend: 'vacio' }]));
  aplicarMuestras(conCeros, { ahora: t0, conf });
  assert.equal(conCeros[0].live.online, true, '0 adentro sigue siendo "En línea"');
  assert.equal(conCeros[0].live.players, 0);
}

// --- 2.2 el bucle no se encima y parar deja el guard limpio -----------------
// Host con puerto cerrado: el rechazo es inmediato (sin esperar timeouts),
// así el tick real corre en ms y el test no depende de red.
{
  const antesJson = process.env.SERVERS_JSON;
  process.env.SERVERS_JSON = JSON.stringify([
    { name: 'Local Java', host: '127.0.0.1', port: 1, backend: 'local' },
  ]);
  process.env.PRESENCIA_WRITER = '1';
  const confRapida = configPresencia({ PRESENCIA_INTERVALO_MS: '50', PRESENCIA_TZ: 'America/Tijuana' });
  assert.equal(iniciarPoller(confRapida), true, 'arranca con mundos configurados');
  assert.equal(iniciarPoller(confRapida), true, 're-llamar es idempotente (un solo bucle)');
  assert.equal(escritorActivo(), true, 'el bucle queda activo');
  await new Promise((r) => setTimeout(r, 300));
  detenerPoller();
  assert.equal(escritorActivo(), false, 'parar detiene el bucle');
  // Parar a media vuelo no atora el guard: se puede rearrancar de inmediato.
  assert.equal(iniciarPoller(confRapida), true, 'rearranca limpio tras parar');
  detenerPoller();
  assert.equal(escritorActivo(), false);
  delete process.env.PRESENCIA_WRITER;
  process.env.SERVERS_JSON = antesJson;
}

// --- 1.3 el sondeo corre cada tick y el rollup respeta su cadencia ---------
// (sin relojes frágiles: el intervalo mínimo real es 5s, así que en 400ms
// solo corre el tick inicial; basta para probar que el sondeo escribe y el
// rollup espera su N).--
{
  const antesJson = process.env.SERVERS_JSON;
  process.env.SERVERS_JSON = JSON.stringify([
    { name: 'Local Java', host: '127.0.0.1', port: 1, backend: 'local2' },
  ]);
  process.env.PRESENCIA_WRITER = '1';
  process.env.PRESENCIA_ROLLUP_CADA = '2';
  const confLenta = configPresencia({ PRESENCIA_TZ: 'America/Tijuana' });
  assert.equal(iniciarPoller(confLenta), true);
  await new Promise((r) => setTimeout(r, 400));
  detenerPoller();
  const deLocal = muestrasPresencia(0, Date.now()).filter((m) => m.unidad === 'local2');
  assert.ok(deLocal.length >= 1, 'el sondeo corre en cada tick');
  const horas = horasPresenciaEntre('local2', '2000-0100', '2100-1299');
  assert.equal(horas.length, 0, 'con 1 tick el rollup (cada 2) aún no corre');
  delete process.env.PRESENCIA_WRITER;
  delete process.env.PRESENCIA_ROLLUP_CADA;
  process.env.SERVERS_JSON = antesJson;
}

closeDb();
fs.rmSync(tmp, { recursive: true, force: true });
console.log('presencia.test.mjs: OK (muestreo, huecos, rollup, zona, baseline, estados)');
