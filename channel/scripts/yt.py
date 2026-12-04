"""Compartido: rutas, auth OAuth y errores amables para los scripts de channel/.

Nada se imprime ni se commitea: el token vive en channel/.secrets/ (gitignored).
"""
import json
import sys
from pathlib import Path

CHANNEL_DIR = Path(__file__).resolve().parent.parent
SECRETS_DIR = CHANNEL_DIR / ".secrets"
CLIENT_SECRETS = SECRETS_DIR / "client_secrets.json"
TOKEN_FILE = SECRETS_DIR / "token.json"

SCOPES = ["https://www.googleapis.com/auth/youtube"]
API_SERVICE = "youtube"
API_VERSION = "v3"

ERR_NO_SECRETS = (
    "Falta channel/.secrets/client_secrets.json. "
    "Sigue channel/checklists/api-setup.md y vuelve a correr mise run channel:auth."
)
ERR_REAUTH = "Auth inválido o expirado. Re-corre: mise run channel:auth."


def die(msg, code=1):
    print(f"channel: {msg}", file=sys.stderr)
    raise SystemExit(code)


def get_service():
    """Construye el cliente de YouTube Data API v3 o muere con mensaje claro."""
    if not CLIENT_SECRETS.exists():
        die(ERR_NO_SECRETS)
    try:
        from google.oauth2.credentials import Credentials
        from google.auth.transport.requests import Request
        from google_auth_oauthlib.flow import InstalledAppFlow
        from googleapiclient.discovery import build
    except ImportError:
        die("Faltan google-api-python-client y google-auth-oauthlib. Instala con: pip install google-api-python-client google-auth-oauthlib")

    creds = None
    if TOKEN_FILE.exists():
        creds = Credentials.from_authorized_user_file(str(TOKEN_FILE), SCOPES)
    if creds and creds.expired and creds.refresh_token:
        try:
            creds.refresh(Request())
        except Exception:
            die(ERR_REAUTH)
    if not creds or not creds.valid:
        flow = InstalledAppFlow.from_client_secrets_file(str(CLIENT_SECRETS), SCOPES)
        creds = flow.run_local_server(port=0)
        SECRETS_DIR.mkdir(parents=True, exist_ok=True)
        TOKEN_FILE.write_text(creds.to_json())
    return build(API_SERVICE, API_VERSION, credentials=creds)


def api_call(fn, *args, **kwargs):
    """Envuelve llamadas a la API con errores legibles."""
    from googleapiclient.errors import HttpError
    try:
        return fn(*args, **kwargs).execute()
    except HttpError as e:
        try:
            detail = json.loads(e.content.decode())["error"]["message"]
        except Exception:
            detail = str(e)
        if e.resp.status in (401, 403):
            die(f"{ERR_REAUTH} ({detail})")
        die(f"YouTube API error {e.resp.status}: {detail}")
