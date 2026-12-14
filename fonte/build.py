"""Junta configuração, dados de referência, estilos e módulos numa página única (dist/index.html)."""
import csv, glob, json, pathlib, subprocess, sys

root = pathlib.Path(__file__).parent
CAMPO = {"Jornalístico-midiático": "JOR", "Atuação na vida pública": "VP", "Práticas de estudo e pesquisa": "EST", "Artístico-literário": "ART", "Todos os campos": "TODOS"}
PRATICA = {"Leitura": "LE", "Produção de textos": "PT", "Oralidade": "OR", "Análise linguística/semiótica": "AL"}

def ler(nome):
    with open(root / "dados" / nome, encoding="utf-8") as f:
        return [r for r in csv.reader(f, delimiter=";") if r][1:]

bncc = []
for c, campo, pratica, objeto, anos, quadro, linha in ler("bncc.csv"):
    cb = ""
    if quadro.startswith("Quadro 3"): cb = f"LP67-{int(linha):02d}"
    elif quadro.startswith("Quadro 4"): cb = f"LP89-{int(linha):02d}"
    bncc.append({"c": c, "campo": CAMPO[campo], "pratica": PRATICA[pratica], "objeto": objeto, "anos": anos, "cbtc": cb})
cbtc = [{"id": i, "c": c, "anos": a, "pag": p.lstrip("'"), "obj": o, "hab": h, "cont": ct} for i, c, a, p, o, h, ct in ler("cbtc.csv")]
assert len(bncc) == 185 and len(cbtc) == 72 and sum(1 for x in bncc if x["cbtc"]) == 72
dados = ("/* Tabela de referência: BNCC (185 habilidades de LP, 6º ao 9º) e CBTC (72 habilidades, Quadros 3 e 4, texto integral).\n"
         "   Só para consulta e para o cálculo de \"consta no CBTC\". */\n"
         f"const BNCC = {json.dumps(bncc, ensure_ascii=False)};\nconst CBTC = {json.dumps(cbtc, ensure_ascii=False)};\n")

NOMES = {"01": "configuração e livro de códigos", "02": "utilidades", "03": "modelo, regras de cálculo e registro", "04": "armazenamento",
         "05": "arquivos: ZIP, CSV, fichas, backup, importação", "07": "desenho: base", "08": "desenho: folha do plano", "09": "desenho: painel, referência e método",
         "10": "ações e eventos", "11": "exemplo e início"}
partes = []
for f in sorted(glob.glob(str(root / "src/js/*.js"))):
    n = pathlib.Path(f).name[:2]
    txt = pathlib.Path(f).read_text(encoding="utf-8")
    if n == "01": txt = txt.replace('"use strict";\n', "", 1)
    partes.append(f"\n/* ======================= SEÇÃO {n} · {NOMES[n]} ======================= */\n" + txt)
    if n == "01": partes.append("\n/* ======================= DADOS DE REFERÊNCIA ======================= */\n" + dados)
js = '"use strict";\n' + "\n".join(partes)
assert "</script" not in js.lower(), "script fechado dentro do JS"
css = (root / "src/style.css").read_text(encoding="utf-8")
html = (root / "src/index.tpl.html").read_text(encoding="utf-8").replace("/*__CSS__*/", css).replace("/*__JS__*/", js)
(root / "dist").mkdir(exist_ok=True)
(root / "dist/index.html").write_text(html, encoding="utf-8")
(root / "dist/app.js").write_text(js, encoding="utf-8")
r = subprocess.run(["node", "--check", str(root / "dist/app.js")], capture_output=True, text=True)
print("bytes", len(html.encode()), "| js lines", js.count("\n"), "| syntax", "OK" if r.returncode == 0 else r.stderr)
sys.exit(r.returncode)
