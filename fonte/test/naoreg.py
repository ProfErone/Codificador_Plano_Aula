import asyncio, json, os, pathlib
from playwright.async_api import async_playwright
RAIZ = pathlib.Path(__file__).resolve().parent.parent
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
URL = RAIZ.joinpath("dist", "index.html").as_uri()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME if os.path.exists(CHROME) else None)
        pg = await (await b.new_context(viewport={"width": 1440, "height": 900})).new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(1500)
        # unidade: cadeia
        r = await pg.evaluate("""()=>[cadeiaDe({v1:'V',v2:'NVER',v3:'V'}), cadeiaDe({v1:'NVER',v2:'NVER',v3:'V'}), cadeiaDe({v1:'NVER',v2:'NVER',v3:'NVER'}), cadeiaDe({v1:'NV',v2:'NVER',v3:'NV'}), relacaoDe('ED','NVER'), relacaoDe('NI-EP','NVER')]""")
        print("cadeia", r)
        # plano de exemplo: tira objetos e conteúdos e marca como não registrados
        res = {}
        for caso in [["O"], ["C"], ["O", "C"]]:
            await pg.evaluate("""(caso)=>{ const n=novaVersao ? null : null; const p=S.P[Object.keys(S.P).find(k=>S.P[k].demo)]; const c=copia(p); c.key='T'+caso.join(''); c.trechos=c.trechos.filter(t=>!caso.includes(t.tipo)); c.plano.nao_registrado={O:caso.includes('O'),C:caso.includes('C')}; c.demo=false; c.status='rascunho'; S.P[c.key]=c; S.sel=c.key; }""", caso)
            out = await pg.evaluate("""()=>{ const p=atual(), r=resumoDoPlano(p); return {v:r.vPlano, cad:r.cad, rel:r.rel, conf:conferencia(p).filter(c=>!c.ok).map(c=>c.t), info:alertasDoPlano(p).filter(a=>a[0]==='i').map(a=>a[1]), reg:registroDe(p).respostas_do_plano.nao_registrado_no_plano, v0:registroDe(p).respostas_do_plano.vinculos[0]} }""")
            res["".join(caso)] = out
        print(json.dumps(res, ensure_ascii=False, indent=1))
        # interface: grupo vazio mostra a marca, clicar marca e desmarca
        await pg.evaluate("""()=>{ S.sel='TOC'; S.passo='cod'; desenhar(); }"""); await pg.wait_for_timeout(300)
        n = await pg.locator('[data-act="naoreg"]').count()
        await pg.screenshot(path=str(RAIZ / "fotos" / "naoreg_cod.png"))
        await pg.locator('[data-act="naoreg"][data-v="C"]').click(); await pg.wait_for_timeout(200)
        st = await pg.evaluate("()=>atual().plano.nao_registrado")
        await pg.locator('[data-act="naoreg"][data-v="C"]').click(); await pg.wait_for_timeout(200)
        await pg.click('button.passo[data-v="pla"]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path=str(RAIZ / "fotos" / "naoreg_pla.png"), full_page=True)
        print("chips", n, st)
        # ida e volta pelo registro
        rt = await pg.evaluate("""()=>{ const o=registroDe(atual()); const d=desmontar(o); return d.plano.nao_registrado }""")
        print("roundtrip", rt, "ERRS", errs)
        await b.close()
asyncio.run(main())
