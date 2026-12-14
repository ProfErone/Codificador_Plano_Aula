import asyncio, json, os, pathlib, sys
from playwright.async_api import async_playwright
RAIZ = pathlib.Path(__file__).resolve().parent.parent
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
URL = RAIZ.joinpath("dist", "index.html").as_uri()
FOT = RAIZ / "fotos"; FOT.mkdir(exist_ok=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME if os.path.exists(CHROME) else None)
        ctx = await b.new_context(viewport={"width": 1440, "height": 900})
        pg = await ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)))
        pg.on("console", lambda m: errs.append("CONSOLE " + m.text) if m.type == "error" else None)
        await pg.goto(URL); await pg.wait_for_timeout(1500)
        r = await pg.evaluate("""()=>{ const p=atual(); const r=resumoDoPlano(p);
          return {modo:store.modo, cod:codigoDe(p), n:p.trechos.length, freq:r.freq, ur:r.totUR, conc:r.conc, pp:Object.fromEntries(r.reg.map(c=>[c,r.porPratica[c].conc])), artic:r.artic, conhec:r.conhec, v:r.vPlano, cad:r.cad, rel:r.rel,
            ancoras:p.trechos.every(e=>p.texto_plano.slice(e.inicio,e.fim)===e.literal), conf:conferencia(p).map(c=>c.t+':'+c.ok), pend:pendenciasDe(p), pendP:pendenciasDoPlano(p), habs:r.habs} }""")
        print(json.dumps(r, ensure_ascii=False, indent=1))
        await pg.screenshot(path=str(FOT / "cod.png"))
        for v in ["doc", "pla", "fec"]:
            await pg.click(f'button.passo[data-v="{v}"]'); await pg.wait_for_timeout(250)
            await pg.screenshot(path=str(FOT / f"{v}.png"))
        await pg.click('button.passo[data-v="fec"]'); await pg.click('#b-finalizar'); await pg.wait_for_timeout(200); await pg.click('[data-act="finalizar-ok"]'); await pg.wait_for_timeout(800)
        r2 = await pg.evaluate("""async ()=>{ const p=atual(); return {st:p.status, id:p.id_registro, ok: await integro(p.registro), q6:p.registro.calculado.quadro6} }""")
        print(json.dumps(r2, ensure_ascii=False))
        await pg.click('[data-act="fechar"]')
        for h in ["painel", "referencia", "metodo"]:
            await pg.click(f'.vistas a[href="#{h}"]'); await pg.wait_for_timeout(300)
            await pg.screenshot(path=str(FOT / f"{h}.png"))
        print("ERRS", errs)
        await b.close()
asyncio.run(main())
