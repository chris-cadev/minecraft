# Spec Delta

## MODIFIED Requirements

### Requirement: Importe de capítulos existentes

El sistema SHALL aceptar `--from-txt ARCHIVO` con capítulos `MM:SS título` (p. ej. salida de yt-chapters) y `--chapters ARCHIVO.edl|.csv` de Resolve (vía conversor a `HH:MM:SS Título`), y usarlos en vez de detectarlos.

#### Scenario: Importar resumido de yt-chapters

- **WHEN** el usuario pasa `--from-txt youtube_chapters_resumido.txt`
- **THEN** esos capítulos y títulos se usan tal cual, normalizados a `MM:SS`/`H:MM:SS`.

#### Scenario: Importar export de Resolve sin detectar

- **WHEN** `prefill.py` recibe `--chapters markers.edl` o `--chapters edit-index.csv` con `--title "Mi video"`
- **THEN** no corre detección ni VLM y usa la lista convertida (`00:00:00 Mi video`, hora 2 dígitos, offset auto-detectado); `.txt` y autodetección quedan intactas.
