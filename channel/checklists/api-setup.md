# Setup de YouTube Data API (una vez, humano en browser)

Sin esto, nada de `channel:pick`/`upload`/`manage` funciona. El código ya está en el repo; aquí solo se consiguen las credenciales.

## 1. Crear proyecto en Google Cloud

1. Entra a https://console.cloud.google.com/ con la cuenta dueña del canal `@OtroServerMC`.
2. Crea un proyecto nuevo, p. ej. `otro-server-yt`.
3. Ve a **APIs y servicios → Biblioteca**, busca **YouTube Data API v3** y dale **Habilitar**.

## 2. Pantalla de consentimiento OAuth

1. **APIs y servicios → Pantalla de consentimiento de OAuth**.
2. Tipo de usuario: **Externo**.
3. Nombre de la app: `Otro Server Uploader`, correo de asistencia: el tuyo.
4. Scopes: agrega `https://www.googleapis.com/auth/youtube` (alcance completo: subir + gestionar; se pide una sola vez a propósito).
5. Usuarios de prueba: agrega tu correo (mientras la app esté en modo Testing, solo usuarios de prueba pueden loguearse).

## 3. Crear OAuth client Desktop

1. **APIs y servicios → Credenciales → Crear credenciales → ID de cliente OAuth**.
2. Tipo de aplicación: **Aplicación de escritorio** (Desktop).
3. Descarga el JSON y guárdalo como `channel/.secrets/client_secrets.json` (en esta máquina, nunca se commitea).

## 4. Login

```bash
mise run channel:auth
```

Abre el browser, acepta, y el token queda en `channel/.secrets/token.json` (host-only, tampoco se commitea). Las siguientes corridas reusan el token sin browser.

## 5. Verificar

```bash
git status --porcelain   # no debe listar nada de channel/.secrets/
```

## Notas

- Cuota default: 10.000 unidades/día. Subir cuesta ~1600 u; listar 1 u; update/delete/thumbnail 50 u. Sobra para uso humano.
- Si Google cambia este flujo, actualiza este archivo (el diseño no cambia).
- Revocar: https://myaccount.google.com/permissions + borrar el client en Cloud Console.
