import sys, json, re
import openpyxl

src = sys.argv[1]
out = sys.argv[2]
wb = openpyxl.load_workbook(src, data_only=True)

def norm(v):
    if v is None:
        return ""
    if isinstance(v, float) and v.is_integer():
        v = int(v)
    return str(v).strip()

# ---------- Entraînement ----------
def load_grid(ws):
    g = [list(r) for r in ws.iter_rows(values_only=True)]
    # drop leading fully-empty rows (sheets start at row 2)
    while g and all(c is None for c in g[0]):
        g.pop(0)
    w = max(len(r) for r in g)
    for r in g:
        r += [None] * (w - len(r))
    return g

ws = wb["Entraînement"]
grid = load_grid(ws)

BLOCK = 12  # columns per week
NWEEKS = 10

# row 0 = Semaine headers, row 1 = progression notes, row 2 = Upper 1 ...
semaines = []
for w in range(NWEEKS):
    c = w * BLOCK
    titre = norm(grid[0][c])
    note = norm(grid[1][c])
    semaines.append({"numero": w + 1, "titre": titre or f"Semaine {w+1}", "note": note})

SESSION_HEADERS = {
    "Upper 1": "Upper 1",
    "Lower": "Lower",
    "Upper 2": "Upper 2",
    "Complémentaire": "Complémentaire",
}
STOP_HEADERS = ("Marche & genou", "Volume hebdomadaire")

def session_key(cell):
    if cell.startswith("Upper 1"):
        return "Upper 1", "Upper 1"
    if cell.startswith("Lower"):
        return "Lower", cell  # keep full title (adapté genou...)
    if cell.startswith("Upper 2"):
        return "Upper 2", "Upper 2"
    if cell.startswith("Complémentaire"):
        return "Complémentaire", cell
    return None, None

def parse_alt(remarque):
    if not remarque:
        return None
    low = remarque.lower()
    if low.startswith("alt.") or low.startswith("alt "):
        return re.sub(r"^alt\.?\s*:?\s*", "", remarque, flags=re.I).strip()
    if low.startswith("ou "):
        return remarque[3:].strip()
    if " / " in remarque:
        return remarque
    return None

sessions = []
r = 2
n = len(grid)
cur = None
ex_counter = 0
seen_exercice = False
while r < n:
    c0 = norm(grid[r][0])
    if any(c0.startswith(h) for h in STOP_HEADERS):
        break
    key, title = session_key(c0)
    if key:
        if cur:
            sessions.append(cur)
        cur = {"id": key.lower().replace(" ", "").replace("1", "1").replace("2", "2"),
               "cle": key, "titre": title,
               "echauffement": [], "exercices": []}
        seen_exercice = False
        ex_counter = 0
        r += 1
        # next row is the header row -> skip
        if r < n and norm(grid[r][1]).lower() == "mouvement":
            r += 1
        continue
    if cur is None:
        r += 1
        continue
    # this is a data row within a session
    label = norm(grid[r][0])
    mouvement = norm(grid[r][1])
    serie = norm(grid[r][2])
    reps = norm(grid[r][3])
    rir = norm(grid[r][4])
    charge = norm(grid[r][5])
    remarque = norm(grid[r][6])
    repos = norm(grid[r][7])
    if not mouvement and not label:
        r += 1
        continue
    is_warm = label.lower().startswith("échauffement") or (not seen_exercice and not label.startswith("Exercice"))
    if label.startswith("Exercice"):
        seen_exercice = True
        is_warm = False
    if is_warm:
        cur["echauffement"].append({
            "nom": mouvement or label,
            "series": serie, "reps": reps, "charge": charge,
            "remarque": remarque,
        })
    else:
        continuation = (label == "")
        if label.startswith("Exercice"):
            ex_counter += 1
        item = {
            "num": ex_counter,
            "position": label,                # "Exercice 1" or ""
            "nom": mouvement,                 # movement name
            "mouvement": mouvement,
            "series": serie,
            "reps": reps,
            "rir": rir,
            "chargeDepart": "" if charge.lower() in ("à noter", "x", "") else charge,
            "repos": repos,
            "consignes": remarque,
            "alternative": parse_alt(remarque),
            "superset": continuation,
        }
        cur["exercices"].append(item)
    r += 1
if cur:
    sessions.append(cur)

# ---------- Volume hebdomadaire + légende genou ----------
volume = {}
legende_genou = ""
for i, row in enumerate(grid):
    c0 = norm(row[0])
    if c0.startswith("Volume hebdomadaire"):
        heads = [norm(grid[i+1][k]) for k in range(10)]
        vals = [norm(grid[i+2][k]) for k in range(10)]
        volume = {h: v for h, v in zip(heads, vals) if h}
    if c0.startswith("0-2 ="):
        legende_genou = c0

# ---------- Plan Alimentaire ----------
ws2 = wb["Plan Alimentaire"]
g2 = load_grid(ws2)

phase = ""
for row in g2:
    c0 = norm(row[0])
    if c0.lower().startswith("phase"):
        phase = c0
        break
objectifs = {}
suivi_cols = []
suivi_rows = []
mode = None
for row in g2:
    c0 = norm(row[0])
    if c0 == "Objectifs":
        mode = "obj"; continue
    if c0 == "Suivi hebdomadaire":
        mode = "suivi_head"; continue
    if mode == "obj":
        key = norm(row[0])
        # value is in col C (index 2) per dump
        val = norm(row[2]) or norm(row[1])
        if key:
            objectifs[key] = val
    elif mode == "suivi_head":
        suivi_cols = [norm(x) for x in row if norm(x)]
        mode = "suivi_rows"
    elif mode == "suivi_rows":
        if c0.startswith("Semaine"):
            suivi_rows.append(c0)

data = {
    "meta": {
        "source": "Programme_musculation_Yacine.xlsx",
        "titre": "Programme musculation Yacine",
        "nbSemaines": NWEEKS,
        "seuilDouleurGenou": 3,
        "legendeGenou": legende_genou,
        "couleurs": {"semaine": "#E8821E", "entete": "#2F5496"},
    },
    "semaines": semaines,
    "seances": sessions,
    "volumeHebdomadaire": volume,
    "planAlimentaire": {
        "phase": phase,
        "objectifs": objectifs,
        "suiviColonnes": suivi_cols,
        "suiviSemaines": suivi_rows,
    },
}

with open(out, "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=2)
print("WROTE", out)
print("sessions:", [(s["cle"], len(s["echauffement"]), len(s["exercices"])) for s in sessions])
print("objectifs keys:", list(objectifs.keys()))
print("volume:", volume)
