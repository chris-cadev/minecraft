import type { APIRoute } from 'astro';
import { loadDonaciones, resumenMesDonaciones } from '../../../lib/donaciones.ts';

// NOTA: process.env a propósito (no astro:env). Los tests de node puro
// importan este endpoint directo y el módulo virtual astro:env/server no
// resuelve fuera del runtime Astro (igual que lib/donaciones.ts).

// Resumen público de la cooperacha (cambio www-preact-lazy): los mismos
// números que pintaba el SSR de la barra, para que la isla los hidrate sin
// tocar la DB en el request de `/`. Solo `paid`: lo pendiente nunca suma ni
// lista, lo oculto suma pero no lista. Sin nicks sensibles: solo nick, monto
// (o null), mensaje y fecha, igual que el HTML público de siempre.
export const prerender = false;

export const GET: APIRoute = () => {
  const donar = loadDonaciones({
    url: process.env.STRIPE_DONATE_URL,
    meta: process.env.DONACIONES_META,
    mes: process.env.DONACIONES_MES,
  });
  const barra = resumenMesDonaciones(donar.mes, donar.meta);
  return new Response(
    JSON.stringify({
      visible: donar.visible,
      meta: donar.meta,
      mes: donar.mes,
      recaudado: barra.recaudado,
      estado: barra.estado,
      donadores: barra.donadores.map((d) => ({
        nick: d.nick,
        monto: d.monto_visible ? d.monto_pagado : null,
        mensaje: d.mensaje,
        fecha: (d.paid_at ?? d.created_at).slice(0, 10),
      })),
    }),
    {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=60',
      },
    },
  );
};
