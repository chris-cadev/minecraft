// Módulo SQLite compartido (público www + panel admin).
// Sin dependencias nativas: usa node:sqlite (Node 22.5+).
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

export type Estado = 'pending' | 'approved' | 'rejected';

export interface Solicitud {
  id: number;
  nick: string;
  contacto: string;
  motivo: string;
  nombres: string | null;
  email: string | null;
  phone: string | null;
  region: string | null;
  origin: string | null;
  ip: string | null;
  status: Estado;
  note: string | null;
  apply_state: string;
  apply_target: string | null;
  applied_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface NuevaSolicitud {
  nick: string;
  contacto: string;
  motivo?: string;
  nombres?: string | null;
  email?: string | null;
  phone?: string | null;
  region?: string | null;
  origin?: string | null;
  ip?: string | null;
}

// NOTA: process.env a propósito (no astro:env). Los tests de node puro
// (test/*.test.mjs) importan este módulo directo y el módulo virtual
// astro:env/server no resuelve fuera del runtime Astro.
export function dbPath(): string {
  return process.env.DB_PATH || '/data/whitelist.db';
}

let db: DatabaseSync | null = null;

export function getDb(ruta?: string): DatabaseSync {
  if (db) return db;
  const file = ruta ?? dbPath();
  if (file !== ':memory:') {
    fs.mkdirSync(path.dirname(file), { recursive: true });
  }
  db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec(`
    CREATE TABLE IF NOT EXISTS requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nick TEXT NOT NULL,
      contacto TEXT NOT NULL,
      motivo TEXT NOT NULL DEFAULT '',
      nombres TEXT,
      email TEXT,
      phone TEXT,
      region TEXT,
      origin TEXT,
      ip TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      note TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_requests_status ON requests(status, id);
  `);
  // Migración ligera: columnas de apply (el panel aprueba y aplica).
  const cols = new Set(
    (db.prepare('PRAGMA table_info(requests)').all() as { name: string }[]).map(
      (c) => c.name,
    ),
  );
  if (!cols.has('apply_state')) {
    db.exec(`ALTER TABLE requests ADD COLUMN apply_state TEXT NOT NULL DEFAULT 'pending'`);
  }
  if (!cols.has('apply_target')) {
    db.exec('ALTER TABLE requests ADD COLUMN apply_target TEXT');
  }
  if (!cols.has('applied_at')) {
    db.exec('ALTER TABLE requests ADD COLUMN applied_at TEXT');
  }
  return db;
}

/** Solo para tests: cierra y olvida la conexión compartida. */
export function closeDb(): void {
  if (db) {
    db.close();
    db = null;
  }
}

export function createRequest(input: NuevaSolicitud, ruta?: string): Solicitud {
  const d = getDb(ruta);
  const r = d
    .prepare(
      `INSERT INTO requests
        (nick, contacto, motivo, nombres, email, phone, region, origin, ip, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
       RETURNING *`,
    )
    .get(
      input.nick,
      input.contacto,
      input.motivo ?? '',
      input.nombres ?? null,
      input.email ?? null,
      input.phone ?? null,
      input.region ?? null,
      input.origin ?? null,
      input.ip ?? null,
    ) as Solicitud;
  return r;
}

export function listRequests(status: Estado, ruta?: string): Solicitud[] {
  const d = getDb(ruta);
  return d
    .prepare('SELECT * FROM requests WHERE status = ? ORDER BY id DESC')
    .all(status) as Solicitud[];
}

export function decideRequest(
  id: number,
  decision: 'approved' | 'rejected',
  note?: string,
  ruta?: string,
): Solicitud | undefined {
  const d = getDb(ruta);
  return d
    .prepare(
      `UPDATE requests
       SET status = ?, note = ?, updated_at = datetime('now')
       WHERE id = ? AND status = 'pending'
       RETURNING *`,
    )
    .get(decision, note ?? null, id) as Solicitud | undefined;
}

export function getRequest(id: number, ruta?: string): Solicitud | undefined {
  const d = getDb(ruta);
  return d.prepare('SELECT * FROM requests WHERE id = ?').get(id) as
    | Solicitud
    | undefined;
}

export type ApplyState = 'applied' | 'apply-error' | 'instance-down';

export function setApplyOutcome(
  id: number,
  state: ApplyState | 'pending',
  targetJson: string | null,
  ruta?: string,
): void {
  const d = getDb(ruta);
  d.prepare(
    `UPDATE requests
     SET apply_state = ?, apply_target = COALESCE(?, apply_target),
         applied_at = CASE WHEN ? = 'applied' THEN datetime('now') ELSE applied_at END,
         updated_at = datetime('now')
     WHERE id = ?`,
  ).run(state, targetJson, state, id);
}

export function setNote(id: number, note: string | null, ruta?: string): void {
  const d = getDb(ruta);
  d.prepare(
    `UPDATE requests SET note = ?, updated_at = datetime('now') WHERE id = ?`,
  ).run(note, id);
}

/** Reabre una solicitud decidida: vuelve a pendiente y limpia decisión + apply. */
export function reopenRequest(id: number, ruta?: string): Solicitud | undefined {
  const d = getDb(ruta);
  return d
    .prepare(
      `UPDATE requests
       SET status = 'pending', note = NULL, apply_state = 'pending',
           apply_target = NULL, applied_at = NULL, updated_at = datetime('now')
       WHERE id = ? AND status != 'pending'
       RETURNING *`,
    )
    .get(id) as Solicitud | undefined;
}
