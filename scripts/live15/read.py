"""Read the existing Base minute tables without changing any Supabase objects."""
import os
import re
import subprocess
from urllib.parse import unquote, urlsplit

url = urlsplit(os.environ.pop("DB").strip())
project = "nlhikxosqzgtypfqlsbd"
host = url.hostname or ""
user = unquote(url.username or "")
pooler = re.fullmatch(r"[a-z0-9-]+\.pooler\.supabase\.com", host) and user == "postgres."+project
direct = host == "db."+project+".supabase.co" and user in ("postgres", "postgres."+project)
if not (pooler or direct) or not url.password or url.scheme not in ("postgres","postgresql"):
    raise SystemExit(1)
env = {
    "PATH": os.environ["PATH"], "PGHOST": host, "PGPORT": str(url.port or 5432),
    "PGUSER": user, "PGPASSWORD": unquote(url.password),
    "PGDATABASE": "postgres", "PGSSLMODE":"require", "PGCONNECT_TIMEOUT":"12",
}
# Explicit transaction for transaction poolers. No DDL, no RPC writes, no personal data.
with open("scripts/live15/radar.sql", encoding="utf8") as f:
    query = "BEGIN READ ONLY;\nSET LOCAL statement_timeout = '10s';\n"+f.read()+"\nROLLBACK;\n"
data = subprocess.run(["psql","-X","-w","-qAt","-v","ON_ERROR_STOP=1"],input=query,
    capture_output=True, text=True, env=env,timeout=28)
if data.returncode:
    raise SystemExit(1)
print(data.stdout.strip())
