#!/usr/bin/env python3
"""Login OAuth una vez. Guarda el token en channel/.secrets/token.json (host-only).

Uso: mise run channel:auth
"""
from yt import CLIENT_SECRETS, TOKEN_FILE, ERR_NO_SECRETS, die, get_service


def main():
    if not CLIENT_SECRETS.exists():
        die(ERR_NO_SECRETS)
    service = get_service()
    from yt import api_call
    me = api_call(service.channels().list, mine=True, part="snippet")
    name = me["items"][0]["snippet"]["title"] if me.get("items") else "?"
    print(f"OK: autenticado como '{name}'. Token en {TOKEN_FILE} (no se commitea).")


if __name__ == "__main__":
    main()
