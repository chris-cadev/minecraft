import type { APIRoute } from 'astro';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { createRequest } from '../../lib/db';
import SolicitudPagina from '../../components/SolicitudPagina.astro';

const NICK_RE = /^[A-Za-z0-9_]{3,16}$/;

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const form = await request.formData();
  const nombre = (form.get('nombre') ?? '').toString().trim();
  const contacto = (form.get('contacto') ?? '').toString().trim();
  const motivo = (form.get('motivo') ?? '').toString().trim();

  const errores: Record<string, string> = {};
  if (!NICK_RE.test(nombre)) {
    errores.nombre =
      'Escribe tu nick exacto (3–16 caracteres, solo letras, números y _). Revisa mayúsculas.';
  }
  if (contacto.length < 3) {
    errores.contacto = 'Dinos cómo contactarte (tu Discord, teléfono o correo).';
  }

  if (Object.keys(errores).length > 0) {
    const container = await AstroContainer.create();
    const html = await container.renderToString(SolicitudPagina, {
      props: {
        errores,
        valores: { nombre, contacto, motivo },
      },
    });
    return new Response(html, {
      status: 400,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }

  createRequest({
    nick: nombre,
    contacto,
    motivo,
    ip: clientAddress ?? null,
  });
  // Location relativa (los navegadores la resuelven contra la URL actual):
  // Response.redirect exige URL absoluta y el host público es dinámico.
  return new Response(null, {
    status: 303,
    headers: { Location: '/#confirmacion' },
  });
};
