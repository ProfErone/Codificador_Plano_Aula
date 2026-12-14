import asyncio, json, os, pathlib
from playwright.async_api import async_playwright
RAIZ = pathlib.Path(__file__).resolve().parent.parent; URL = RAIZ.joinpath("dist", "index.html").as_uri(); FOT = RAIZ / "fotos"; FOT.mkdir(exist_ok=True)
TXT = """Habilidade(s): (EF89LP04) Identificar e avaliar teses.
Objeto(s) de conhecimento em estudo/conteúdos: Apreciação e réplica; Exposição de ideias.
Caminho:
1. Leitura do artigo e debate.
2. Organização da sala."""
async def sel(pg, frase, tipo):
    await pg.evaluate("""([f])=>{ const box=document.querySelector('#texto'); const p=atual(); const i=p.texto_plano.indexOf(f);
      const w=document.createTreeWalker(box,NodeFilter.SHOW_TEXT); let n,pos=0,sN,sO,eN,eO; while((n=w.nextNode())){ const L=n.textContent.length;
      if(sN===undefined && i<pos+L){sN=n;sO=i-pos} if(i+f.length<=pos+L){eN=n;eO=i+f.length-pos;break} pos+=L }
      const r=document.createRange(); r.setStart(sN,sO); r.setEnd(eN,eO); const s=getSelection(); s.removeAllRanges(); s.addRange(r); }""", [frase])
    await pg.wait_for_timeout(120)
    await pg.click(f'#botoesSel [data-act="novo-trecho"][data-v="{tipo}"]'); await pg.wait_for_timeout(150)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("CHROME", "/usr/bin/google-chrome")); pg = await (await b.new_context(viewport={"width": 1440, "height": 900})).new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(1200)
        await pg.click('[data-act="novo"]'); await pg.fill('#ncod', 'CAL01'); await pg.click('#b-criar'); await pg.wait_for_timeout(300)
        await pg.click('[data-act="ident"][data-v="9"]'); await pg.fill('#dini', '2026-04-01'); await pg.fill('#dfim', '2026-04-30'); await pg.fill('#naulas', '16')
        await pg.fill('#txt', TXT); await pg.check('#anon'); await pg.click('#b-continuar'); await pg.wait_for_timeout(300)
        await sel(pg, "(EF89LP04) Identificar e avaliar teses.", "H")
        await pg.screenshot(path=str(FOT / "fluxo_h.png"))
        await pg.click('[data-act="hcampo"][data-v="plano"]'); await pg.select_option('#hcod', 'EF89LP04')
        for v in ["LE", "JOR", "sim"]: await pg.click(f'[data-act="hcampo"][data-v="{v}"]')
        await sel(pg, "Apreciação e réplica", "O"); await sel(pg, "Exposição de ideias", "C")
        await sel(pg, "Leitura do artigo e debate.", "S")
        await pg.click('[data-act="pratica"][data-v="LE"]'); await pg.click('[data-act="pratica"][data-v="OR"]')
        await pg.click('[data-act="conc"][data-f="LE"][data-v="ED"]'); await pg.click('[data-act="conc"][data-f="OR"][data-v="ED"]')
        await sel(pg, "Organização da sala.", "S"); await pg.click('[data-act="sem-pratica"]')
        await pg.screenshot(path=str(FOT / "fluxo_s.png"))
        await pg.click('button.passo[data-v="pla"]'); await pg.click('[data-act="texto-novo"]'); await pg.fill('[data-texto]', 'Artigo de opinião'); await pg.click('[data-act="texto-campo"][data-v="JOR"]')
        await pg.click('[data-act="plano"][data-v="I"]')
        for c in ["v1", "v2", "v3"]: await pg.click(f'[data-act="vinculo"][data-f$="|{c}"][data-v="V"]')
        await pg.click('button.passo[data-v="fec"]'); await pg.fill('#descLE', 'artigo'); await pg.fill('#descOR', 'debate')
        await pg.select_option('#rep', index=1); await pg.fill('#sint', 'Teste.')
        r = await pg.evaluate("()=>{const p=atual(),r=resumoDoPlano(p);return {conf:conferencia(p).filter(c=>!c.ok).map(c=>c.t),q:registroDe(p).calculado.quadro6}}"); print(json.dumps(r, ensure_ascii=False))
        await pg.click('#b-finalizar'); await pg.click('[data-act="finalizar-ok"]'); await pg.wait_for_timeout(600)
        r = await pg.evaluate("async()=>{const p=atual();return {id:p.id_registro,ok:await integro(p.registro),cal:p.registro.calibracao,n:finalizadosCorpus().length}}"); print(r)
        await pg.click('[data-act="fechar"]'); await pg.click('[data-act="corrigir"]'); await pg.wait_for_timeout(300)
        r = await pg.evaluate("()=>({v:atual().versao,sub:atual().substitui,n:atual().trechos.length,vinc:Object.keys(atual().plano.vinculos).length})"); print(r)
        await pg.reload(); await pg.wait_for_timeout(1200)
        r = await pg.evaluate("()=>todos().map(p=>[codigoDe(p),p.status,p.id_registro,p.trechos.length])"); print(r)
        print("ERRS", errs); await b.close()
asyncio.run(main())
