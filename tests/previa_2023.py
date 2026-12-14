"""Prévia privada dos capítulos preparados, com as APIs de leitura em loopback."""
import argparse
import base64
from collections import deque
from getpass import getpass
import hashlib
import hmac
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
import secrets
import subprocess
import threading
import tempfile
import time
from urllib.parse import parse_qs, unquote, urlparse
import uuid

ROOT = Path(__file__).resolve().parents[1]
PACKAGES = ROOT / ".album-local"
ACCOUNT = Path(os.environ.get("LOCALAPPDATA") or Path.home() / ".local/share") / "NossoPequenoUniverso" / "previa-2023.json"


def password_digest(password, salt):
    return hashlib.scrypt(password.encode("utf8"), salt=salt, n=65536, r=8, p=1, maxmem=128*1024*1024, dklen=32)


def configure_account(username, password):
    username = username.strip().lower()
    if not re.fullmatch(r"[a-z0-9][a-z0-9._-]{0,63}", username) or not 0 < len(password) <= 4096:
        raise ValueError("Confira o usuário e a senha.")
    salt = secrets.token_bytes(16)
    record = dict(username=username, salt=salt.hex(), digest=password_digest(password, salt).hex())
    ACCOUNT.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf8", dir=ACCOUNT.parent, delete=False) as f:
        json.dump(record, f)
    Path(f.name).replace(ACCOUNT)


class Backend:
    def __init__(self):
        self.rows = []
        self.objects = {}
        sections = ["prologo", "2023", "2024", "2025", "2026", "detalhes", "trilha-sonora", "sonhos"]
        if (PACKAGES / "carta/entradas.json").is_file():
            sections.append("carta")
        for section in sections:
            package = PACKAGES / section
            rows = json.loads((package / "entradas.json").read_text(encoding="utf8"))
            self.rows.extend(rows)
            for row in rows:
                for key in ("photo_path", "preview_path"):
                    if name := row[key]:
                        self.objects[name] = package / "objetos" / name
        account = json.loads(ACCOUNT.read_text(encoding="utf8"))
        self.email = account["username"] + "@album.invalid"
        self.salt = bytes.fromhex(account["salt"])
        self.digest = bytes.fromhex(account["digest"])
        self.member = str(uuid.uuid4())
        self.key = secrets.token_bytes(32)
        self.sessions = {}
        self.attempts = deque()
        self.lock = threading.Lock()

    def token(self):
        now = int(time.time())
        claims = dict(sub=self.member, aud="authenticated", role="authenticated", iat=now, exp=now+3600, session_id=str(uuid.uuid4()))
        def encode(data):
            return base64.urlsafe_b64encode(data).rstrip(b"=")
        unsigned = b".".join(encode(json.dumps(x).encode()) for x in ({"alg":"HS256","typ":"JWT"}, claims))
        jwt = (unsigned + b"." + encode(hmac.digest(self.key, unsigned, hashlib.sha256))).decode()
        self.sessions[jwt] = claims["exp"]
        return jwt

    def user(self):
        return dict(id=self.member, aud="authenticated", role="authenticated", email=self.email, app_metadata={}, user_metadata={}, created_at="2020-01-01T00:00:00Z", identities=[])


def handler(backend):
    class Service(BaseHTTPRequestHandler):
        def log_message(self, format, *args):
            pass

        def respond(self, status, data, mime="application/json"):
            if os.environ.get("ALBUM_TEST_LOG"):
                endpoint = urlparse(self.path).path.split("/")[-1]
                print(self.command, endpoint if endpoint in ("token","album_members","album_entries","user","logout") else "media", status, flush=True)
            body = data if isinstance(data, bytes) else json.dumps(data).encode()
            self.send_response(status)
            self.send_header("Content-Type", mime)
            self.send_header("Cache-Control", "private, no-store")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def session(self):
            return self.headers.get("Authorization", "").removeprefix("Bearer ")

        def do_POST(self):
            path = urlparse(self.path).path
            if path == "/auth/v1/logout":
                with backend.lock:
                    backend.sessions.pop(self.session(), None)
                return self.respond(204, b"")
            if path != "/auth/v1/token":
                return self.respond(404, {})
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 8192:
                return self.respond(400, {})
            try:
                body = json.loads(self.rfile.read(length))
            except ValueError:
                return self.respond(400, {})
            with backend.lock:
                now = time.monotonic()
                while backend.attempts and backend.attempts[0] < now-300:
                    backend.attempts.popleft()
                if len(backend.attempts) >= 10:
                    return self.respond(429, {"message":"Too many attempts"})
                backend.attempts.append(now)
                valid_password = secrets.compare_digest(password_digest(str(body.get("password", "")), backend.salt), backend.digest)
                if body.get("email") != backend.email or not valid_password:
                    return self.respond(400, {"error":"invalid_grant","message":"Invalid credentials"})
                token = backend.token()
            return self.respond(200, dict(access_token=token, refresh_token=secrets.token_urlsafe(32),
                                         token_type="bearer", expires_in=3600, expires_at=int(time.time())+3600, user=backend.user()))

        def do_GET(self):
            if backend.sessions.get(self.session(), 0) <= time.time():
                return self.respond(401, {"message":"No active session"})
            parsed = urlparse(self.path)
            path = unquote(parsed.path)
            query = parse_qs(parsed.query)
            if path == "/auth/v1/user":
                return self.respond(200, backend.user())
            if path == "/rest/v1/album_members":
                rows = [{"user_id":backend.member}] if query.get("user_id") == ["eq."+backend.member] else []
            elif path == "/rest/v1/album_entries":
                rows = backend.rows
                for field in ("section", "id"):
                    if field in query:
                        rows = [r for r in rows if "eq."+r[field] == query[field][0]]
            elif path.startswith("/storage/v1/object/"):
                name = path.partition("/album-privado/")[2]
                if name in backend.objects:
                    return self.respond(200, backend.objects[name].read_bytes(), "image/webp")
                return self.respond(404, {})
            else:
                return self.respond(404, {})
            if "vnd.pgrst.object" in self.headers.get("Accept",""):
                return self.respond(200, rows[0]) if len(rows) == 1 else self.respond(406, {})
            return self.respond(200, rows)
    return Service


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=3213)
    parser.add_argument("--configurar-acesso", action="store_true", help="Definir o usuário e a senha da prévia local")
    args = parser.parse_args()
    if args.configurar_acesso:
        configure_account(input("Usuário: "), getpass("Senha: "))
        return
    if not ACCOUNT.exists():
        parser.exit(1, "Configure primeiro o acesso com --configurar-acesso.\n")
    port = args.port
    backend = Backend()
    with ThreadingHTTPServer(("127.0.0.1",0), handler(backend)) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        env = dict(os.environ, SUPABASE_URL=f"http://127.0.0.1:{server.server_port}",
                   SUPABASE_PUBLISHABLE_KEY=secrets.token_urlsafe(32), NEXT_TELEMETRY_DISABLED="1")
        try:
            # Evita encerramentos 0xC0000409 observados no Node da prévia no Windows.
            runtime = ["node", "--no-maglev"] if os.name == "nt" else ["node"]
            subprocess.run([*runtime, str(ROOT/"node_modules/next/dist/bin/next"),"start","-H","127.0.0.1","-p",str(port)],
                           cwd=ROOT, env=env,check=True)
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()

