# Lecture seule des assignations de taches de l'espace equipe.
# N'affiche ni cle, ni courriel, ni mot de passe.
import json
import pathlib
import re
import urllib.error
import urllib.request

cfg = pathlib.Path(__file__).resolve().parents[1].joinpath("config.js").read_text(encoding="utf-8")
url = re.search(r'supabaseUrl:\s*"([^"]+)"', cfg).group(1)
anon = re.search(r'supabaseCleAnon:\s*"([^"]+)"', cfg).group(1)
headers = {
    "apikey": anon,
    "Authorization": "Bearer " + anon,
    "Accept": "application/json",
    "Content-Type": "application/json",
}


def call(method, path, body=None):
    data = None if body is None else json.dumps(body).encode("utf-8")
    req = urllib.request.Request(url + path, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            raw = resp.read().decode("utf-8", "replace")
            return resp.status, raw
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", "replace")
    except Exception as e:
        return 0, type(e).__name__ + ": " + str(e)


def initiale(nom):
    texte = str(nom or "").strip()
    return texte[:1].upper() if texte else "?"


print("=== collaborateurs ===")
st, raw = call("GET", "/rest/v1/collaborateurs?select=id,nom,role,actif")
print("STATUS", st)
collabs = []
if st == 200:
    try:
        collabs = json.loads(raw)
    except json.JSONDecodeError:
        print("JSON_INVALIDE")
        collabs = []
    print("NB", len(collabs))
    for c in collabs:
        print("PERSONNE", initiale(c.get("nom")), "|", c.get("nom") or "?", "| role=", c.get("role"), "| actif=", c.get("actif"))
else:
    print("LECTURE_REFUSEE")
    print(raw[:240])

print("=== collaborateur_taches ===")
st, raw = call(
    "GET",
    "/rest/v1/collaborateur_taches?select=id,titre,statut,priorite,points,collaborateur_id,ordre&order=ordre.asc",
)
print("STATUS", st)
if st == 200:
    try:
        taches = json.loads(raw)
    except json.JSONDecodeError:
        print("JSON_INVALIDE")
        taches = []
    noms = {c.get("id"): c.get("nom") for c in collabs}
    print("NB", len(taches))
    for t in taches:
        nom = noms.get(t.get("collaborateur_id")) or "?"
        print(
            "TACHE",
            initiale(nom),
            "|",
            nom,
            "|",
            t.get("statut"),
            "| points=",
            t.get("points"),
            "|",
            t.get("titre") or "?",
        )
else:
    print("LECTURE_REFUSEE")
    print(raw[:240])

print("=== fonction collaborateurs admin_lister sans session ===")
st, raw = call("POST", "/functions/v1/collaborateurs", {"action": "admin_lister"})
print("STATUS", st)
print(raw[:240])
