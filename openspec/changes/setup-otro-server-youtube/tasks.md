# Tasks

## 1. Estructura y almacenamiento externo

- [x] 1.1 Crear dir externo `/mnt/Persist/0_Projects/3_iTube/otro-server/{raw,projects,exports}` con README y verificar con `ls -la /mnt/Persist/0_Projects/3_iTube/otro-server/`
- [x] 1.2 Crear esqueleto `channel/{brand/profile,brand/banner,brand/thumbnails,copy,checklists}/` con `channel/README.md` y verificar que `ls channel/` muestra layout esperado
- [x] 1.3 Crear symlink `channel/videos -> /mnt/Persist/0_Projects/3_iTube/otro-server` y gitignore (`channel/videos/` + `*.mp4 *.mov *.braw` bajo `channel/`) y verificar con `readlink channel/videos && git status --porcelain` sin video trackeado

## 2. Identidad visual lista para subir

- [x] 2.1 Generar profile `channel/brand/profile/profile-800.png` 800x800 PNG legible a 98px + fuente editable y verificar con `file`/`identify` medidas y revisión visual circular
- [x] 2.2 Generar banner `channel/brand/banner/banner-2560x1440.(png|jpg)` ≤6MB con zona segura 1235x338 centrada + guía de recorte y verificar medidas, peso y que texto/logo no se cortan en recortes TV/desktop/móvil
- [x] 2.3 Generar plantillas thumbnails 1280x720 para `recopilacion`, `gameplay`, `tutorial` + 1 export ejemplo <2MB y verificar medidas, peso y legibilidad al 10% de escala
- [x] 2.4 Documentar producción en cada `brand/*/README.md` (fuente, tipografía Silkscreen/Inter, colores, prompt/comando de exportación) y verificar que un tercero puede regenerar siguiendo el README

## 3. Copy y checklists operativos

- [x] 3.1 Escribir `channel/copy/channel-info.md` (nombre, handle propuesto + 2 alternos), `about-es.md` (≤1000 caracteres, tono Tijuana casual), `links.md`, `keywords.txt` y verificar conteo de caracteres y que links apuntan a web/Discord/Twitch reales
- [x] 3.2 Escribir `channel/copy/upload-defaults.md` (plantilla título/descripción/tags, idioma es-MX, audiencia no-infantil, visibilidad) y verificar que la descripción base contiene links y no promete monetización ni plazos
- [x] 3.3 Escribir `channel/checklists/alta-canal.md` (crear → verificar teléfono → subir identidad → About/links → video privado de prueba) y `naming.md` (`YYYY-MM-DD_serie_titulo` + series) y verificar que el checklist es seguible sin redactar nada nuevo

## 4. Integración y validación final

- [x] 4.1 Verificar presupuesto commiteado `channel/brand/` ≤15MB con `du -sh channel/brand/` y que ningún `.mp4/.mov` quedó bajo `channel/` salvo demos documentadas
- [x] 4.2 Validar specs contra archivos (layout, symlink, medidas profile/banner/thumbnails, copy completo, checklists) y verificar cada Scenario de `specs/youtube-channel/spec.md` manualmente
- [x] 4.3 Correr `openspec validate --strict` para el change y verificar que pasa sin errores de formato (scenarios `####`, requirements con WHEN/THEN)
