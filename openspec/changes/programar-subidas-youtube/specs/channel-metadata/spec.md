# Spec Delta

## MODIFIED Requirements

### Requirement: Sidecar TOML por video

El sistema SHALL guardar la metadata de cada video en `exports/<nombre>.meta.toml` junto al mp4, con campos title, description, tags, privacy y category bajo `[video]`, más `publish_at` y `timezone` en esa misma sección; `timezone` se genera con valor `America/Tijuana` y `publish_at` queda vacío hasta que el operador programe una fecha.

#### Scenario: Generar sidecar nuevo

- **WHEN** el usuario genera metadata para un mp4 sin `.meta.toml`
- **THEN** el sistema crea `<nombre>.meta.toml` renderizado desde el template de su serie sin redes por defecto.

#### Scenario: No pisar sidecar existente

- **WHEN** ya existe `<nombre>.meta.toml`
- **THEN** el sistema no lo sobrescribe y avisa, salvo flag `--force` explícito.

#### Scenario: Campos de programación escritos por defecto

- **WHEN** se genera un sidecar nuevo
- **THEN** contiene `publish_at = ""` y `timezone = "America/Tijuana"` dentro de `[video]`, junto a title, tags, privacy y category

#### Scenario: Sidecar anterior sin campos nuevos

- **WHEN** se lee un `.meta.toml` generado antes de este cambio
- **THEN** se interpreta sin `publish_at` como no programado y sin `timezone` como `America/Tijuana`, sin errores ni migración manual

#### Scenario: Subir sin fecha programada

- **WHEN** el operador sube con `--from-file` un sidecar cuyo `publish_at` está vacío
- **THEN** `upload.py` y `manage.py metadata` conservan exactamente su comportamiento anterior e ignoran ambos campos nuevos
