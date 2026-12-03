import type { APIRoute } from 'astro';
import { getDb } from '../lib/db.ts';

// Salud ligera del contenedor (cambio www-preact-lazy): lo único que necesita
// el healthcheck de Docker. Un `SELECT 1`, sin render y sin rollups: con la
// DB ausente la crea vacía (igual que cualquier request) y responde 200;
// con la DB bloqueada responde 500 para que el orquestador lo vea.
// NOTA: process.env a propósito (no astro:env): los tests de node puro
// importan este endpoint directo.
export const prerender = false;

export const GET: APIRoute = () => {
  try {
    getDb().prepare('SELECT 1 AS ok').get();
    return new Response(JSON.stringify({ ok: true }), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return new Response(JSON.stringify({ ok: false }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }
};
