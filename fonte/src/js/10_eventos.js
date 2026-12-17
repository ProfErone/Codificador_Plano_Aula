/* ---------- ações ---------- */
function intervaloSelecionado() {
  const box = $("#texto"), p = atual(); if (!box || !p) return null;
  const s = window.getSelection(); if (!s || !s.rangeCount || s.isCollapsed) return null;
  const r = s.getRangeAt(0); if (!box.contains(r.startContainer) || !box.contains(r.endContainer)) return null;
  const pre = document.createRange(); pre.selectNodeContents(box); pre.setEnd(r.startContainer, r.startOffset);
  const t = p.texto_plano; let i = pre.toString().length, f = i + r.toString().length;
  while (i < f && /\s/.test(t[i])) i++;
  while (f > i && /\s/.test(t[f - 1])) f--;
  if (f <= i) return null;
  while (i > 0 && ehLetra(t[i - 1]) && ehLetra(t[i])) i--;               // completa a palavra à esquerda
  while (f < t.length && ehLetra(t[f]) && ehLetra(t[f - 1])) f++;         // e à direita
  return { inicio: i, fim: f };
}
const limparSelecao = () => { try { window.getSelection().removeAllRanges(); } catch (e) { /* sem seleção */ } };
const selecaoRecente = () => S.selPend || (S.selUlt && Date.now() - S.selUlt.t < 1500 ? S.selUlt.r : null);

/* Depois de mudar um trecho: guarda e redesenha só o necessário */
function mudouTrecho(p) {
  store.guardar(p);
  comFoco(() => { pintarTexto(); pintarTira(); pintarEditor(); });
  pintarCab(); desenharLista();
}
function mudouPlano(p) { store.guardar(p); comFoco(pintarArea); pintarCab(); desenharLista(); }
function abrirPlano(chave, passo) {
  S.sel = chave; S.editTexto = false; S.selPend = null;
  const p = atual();
  S.ex = p && p.trechos.length ? ordenados(p)[0].k : null;
  S.passo = passo || (p && p.texto_plano ? "cod" : "doc");
  if (S.vista !== "planos") { S.vista = "planos"; try { if (location.hash && location.hash !== "#planos") location.hash = "#planos"; } catch (e) { /* sem rota */ } desenhar(); } else { desenharLista(); desenharFolha(); }
  aoTopoDaFolha();
}
function validaCodigo(v) {
  const c = String(v).trim().toUpperCase();
  if (!c) return { ok: false, msg: "Corpus: P01-2026/1 a P06-2026/2. Calibração: CAL01, CAL02…" };
  if (!RE_CORPUS.test(c) && !RE_CALIB.test(c)) return { ok: false, erro: true, msg: "Use P0n-2026/s (n de 1 a 6; s = 1 ou 2), como P03-2026/1, ou CAL e dois dígitos, como CAL01." };
  const ja = codigoEmUso(c);
  if (ja) return { ok: false, erro: true, msg: `${c} já existe (${ja.status === "finalizado" ? "finalizado como " + ja.id_registro : "em rascunho"}). Para corrigir um plano finalizado, abra-o e escolha Corrigir em nova versão.` };
  const d = dadosDoCodigo(c);
  return { ok: true, c, msg: d.calibracao ? "Plano de calibração: não entra nas tabelas do corpus." : `${d.escola}, ${d.ano}º ano, ${d.semestre}.` };
}

/* O que a importação fez, em frases: o que entrou, o que já estava, o que mudou de número e o que ficou de fora */
function relatoImportacao(r) {
  const f = [`${pl(r.novos, "plano importado", "planos importados")}${r.historico ? `, com ${pl(r.historico, "versão anterior no histórico", "versões anteriores no histórico")}` : ""}.`];
  if (r.repetidos) f.push(`${pl(r.repetidos, "item já estava aqui e ficou como estava", "itens já estavam aqui e ficaram como estavam")}: nada é gravado por cima.`);
  if (r.renumerados.length) {
    const t = r.renumerados, mostra = t.slice(0, 8).map(x => `${esc(x.codigo)}, de ${esc(x.de)} para ${esc(x.para)}`).join("; ");
    f.push(`${pl(t.length, "registro recebeu novo número, porque o número de origem já estava em uso aqui", "registros receberam novo número, porque o número de origem já estava em uso aqui")}: ${mostra}${t.length > 8 ? `; e mais ${t.length - 8}` : ""}. O número de origem fica guardado no registro.`);
  }
  if (r.conflitos.length) f.push(`<span class="nao">Não importado: ${r.conflitos.map(esc).join(", ")}.</span> ${r.conflitos.length > 1 ? "Esses códigos já têm plano aqui" : "Esse código já tem plano aqui"}, e o Codificador não escolhe entre duas codificações. Para trocar a de um plano finalizado, use Corrigir em nova versão.`);
  if (r.alterados) f.push(`<span class="nao">${pl(r.alterados, "registro recusado", "registros recusados")}: o conteúdo foi alterado depois de gerado.</span>`);
  if (r.exemplos) f.push("O plano de exemplo não é importado.");
  if (r.estranhos) f.push(`${pl(r.estranhos, "arquivo não reconhecido", "arquivos não reconhecidos")}.`);
  return f.map(x => `<p>${x}</p>`).join("");
}

const trechoAberto = p => p && p.trechos.find(x => x.k === S.ex);
const ACOES = {
  fechar() { fecharModal(); },
  "fechar-fundo"(el, ev) { if (ev.target === el) fecharModal(); },
  async "copiar-modal"() { const t = $("#copiaTxt"); if (!t) return; if (!(await copiarTexto(t.value))) { t.focus(); t.select(); avisar("Selecionei o texto: use Ctrl+C para copiar."); } },

  /* ----- planos ----- */
  novo() {
    abrirModal(`<h2 id="mTit">Novo plano</h2>
      <div class="campo"><label for="ncod">Código do plano</label><input id="ncod" class="inp" autocomplete="off" maxlength="10" placeholder="P03-2026/1" style="font-weight:700;max-width:200px">
      <span class="dica" id="nmsg" aria-live="polite">Corpus: P01-2026/1 a P06-2026/2. Calibração: CAL01, CAL02…</span></div>
      <div class="acoes"><button class="btn" data-act="fechar">Cancelar</button><button class="btn pri" data-act="criar" id="b-criar" disabled>Criar plano</button></div>`);
  },
  async criar() {
    const r = validaCodigo($("#ncod").value); if (!r.ok) return;
    const p = novoPlano(r.c); S.P[p.key] = p; fecharModal(); await store.gravarJa(p); desenharTopo(); abrirPlano(p.key, "doc");
  },
  abrir(el) { abrirPlano(el.dataset.k); },
  exemplo() { carregarExemplo(); },
  async "exemplo-refazer"() { for (const d of todos().filter(x => x.demo)) await excluir(d); carregarExemplo(); avisar("Exemplo restaurado."); },
  async "exemplo-remover"() { for (const d of todos().filter(x => x.demo)) await excluir(d); S.sel = null; S.ex = null; desenhar(); avisar("Exemplo removido. Para abri-lo de novo, vá em Método."); },
  "excluir-plano"() {
    const p = atual(); if (!p || !editavel(p) || p.demo) return;
    abrirModal(`<h2 id="mTit">Excluir o rascunho ${esc(codigoDe(p))}?</h2>
      <p>${p.trechos.length ? `${pl(p.trechos.length, "trecho codificado será apagado", "trechos codificados serão apagados")}. ` : ""}Esta ação não pode ser desfeita.${p.substitui ? ` A versão finalizada ${esc(p.substitui)} continua valendo.` : ""}</p>
      <div class="acoes"><button class="btn pri" data-act="fechar">Manter o rascunho</button><button class="btn perigo" data-act="excluir-plano-ok">Excluir rascunho</button></div>`);
  },
  async "excluir-plano-ok"() { const p = atual(); fecharModal(); if (!p || !editavel(p)) return; await excluir(p); S.sel = null; S.ex = null; desenhar(); avisar("Rascunho excluído."); },
  passo(el) {
    const p = atual();
    if (editavel(p) && !p.trechos.length && p.texto_plano !== p.texto_plano.trim()) { p.texto_plano = p.texto_plano.trim(); store.guardar(p); }
    S.passo = el.dataset.v; S.editTexto = false; S.textoPendente = null; S.selPend = null; desenharFolha(); aoTopoDaFolha();
  },

  /* ----- etapa 1 ----- */
  ident(el) {
    const p = atual(); if (!editavel(p)) return; const f = el.dataset.f, v = el.dataset.v;
    p.identificacao[f] = p.identificacao[f] === v ? "" : v; store.guardar(p);
    el.closest(".chips").querySelectorAll(".chip").forEach(c => c.setAttribute("aria-pressed", String(p.identificacao[f] === c.dataset.v)));
    pintarCab(); desenharLista();
  },
  "usar-texto"() {
    const p = atual(), t = $("#txt"); if (!editavel(p) || !t) return;
    const v = t.value.replace(/\r\n?/g, "\n").trim(); if (!v) { avisar("Cole o texto do plano."); return; }
    p.texto_plano = v; relocalizar(p); S.editTexto = false; S.textoPendente = null; store.guardar(p); desenharLista(); desenharFolha();
    const perdidos = p.trechos.filter(e => !e.ancora_ok).length; if (perdidos) avisar(`${pl(perdidos, "trecho não foi localizado", "trechos não foram localizados")} no novo texto. Veja as pendências na etapa 2.`, 6000);
  },
  "editar-texto"() { S.editTexto = true; S.textoPendente = null; pintarArea(); const t = $("#txt"); if (t) t.focus(); },
  "cancelar-texto"() { S.editTexto = false; S.textoPendente = null; pintarArea(); },

  /* ----- etapa 2 ----- */
  escolher(el) {
    const p = atual(); if (!p || !el.dataset.v) return;
    if (el.tagName === "MARK" && intervaloSelecionado()) return;
    S.ex = el.dataset.v; S.buscaCBTC = ""; comFoco(pintarCod);
    if (window.innerWidth < 1040 && el.tagName !== "BUTTON") { const ed = $("#editor"); if (ed) ed.scrollIntoView({ block: "start" }); }
  },
  "novo-trecho"(el) {
    const p = atual(), r = selecaoRecente(); if (!editavel(p) || !r) return;
    const rival = p.trechos.find(e => e.ancora_ok && r.inicio < e.fim && r.fim > e.inicio);
    if (rival) { S.ex = rival.k; pintarCod(); avisar(`Esse trecho se sobrepõe a ${rotuloDe(p, rival)}. Cada pedaço do texto pertence a um só trecho: ajuste a seleção, ou abra o trecho e use Ajustar.`, 6500); return; }
    const e = novoTrecho(el.dataset.v, r.inicio, r.fim, p.texto_plano.slice(r.inicio, r.fim));
    p.trechos.push(e); S.ex = e.k; S.selPend = null; S.selUlt = null; S.buscaCBTC = ""; limparSelecao();
    mudouTrecho(p);
  },
  ajustar() {
    const p = atual(), r = selecaoRecente(), e = trechoAberto(p); if (!editavel(p) || !r || !e) return;
    const rival = p.trechos.find(x => x !== e && x.ancora_ok && r.inicio < x.fim && r.fim > x.inicio);
    if (rival) { avisar(`A nova seleção se sobrepõe a ${rotuloDe(p, rival)}.`, 5000); return; }
    e.inicio = r.inicio; e.fim = r.fim; e.literal = p.texto_plano.slice(r.inicio, r.fim); e.ancora_ok = true;
    S.selPend = null; S.selUlt = null; limparSelecao(); mudouTrecho(p); avisar("Trecho ajustado para a nova seleção.");
  },
  "excluir-trecho"(el) {
    const p = atual(), e = trechoAberto(p); if (!editavel(p) || !e) return;
    if (el.dataset.certo !== "1") { el.dataset.certo = "1"; el.textContent = "Confirmar exclusão"; setTimeout(() => { if (el.isConnected) { el.dataset.certo = ""; el.textContent = "Excluir trecho"; } }, 3500); return; }
    const ex = ordenados(p), i = ex.indexOf(e), viz = ex[i + 1] || ex[i - 1];
    p.trechos = p.trechos.filter(x => x !== e);
    if (p.fechamento.ur_representativa === e.k) p.fechamento.ur_representativa = "";
    delete p.plano.vinculos[e.k];
    S.ex = viz ? viz.k : null; mudouTrecho(p);
  },
  tipo(el) { const p = atual(), e = trechoAberto(p); if (!editavel(p) || !e) return; e.tipo = el.dataset.v; mudouTrecho(p); },
  hcampo(el) {
    const p = atual(), e = trechoAberto(p); if (!editavel(p) || !e) return; const f = el.dataset.f, v = el.dataset.v;
    e[f] = e[f] === v ? "" : v;
    if (f === "origem_codigo" && e.origem_codigo === "sem") e.codigo_bncc = "";
    mudouTrecho(p);
  },
  "usar-codigo"(el) { const p = atual(), e = trechoAberto(p); if (!editavel(p) || !e) return; e.codigo_bncc = el.dataset.v; mudouTrecho(p); },
  pratica(el) {
    const p = atual(), e = trechoAberto(p); if (!editavel(p) || !e) return; const v = el.dataset.v, i = e.praticas.indexOf(v);
    if (i >= 0) { e.praticas.splice(i, 1); delete e.concepcao[v]; if (v === "AL") e.conhec = ""; e.indicios = e.indicios.filter(x => e.praticas.some(c => [...INDICIOS[c].ED, ...INDICIOS[c].NI].includes(x))); }
    else e.praticas.push(v);
    if (!e.praticas.length) e.retomada = false;
    mudouTrecho(p);
  },
  "sem-pratica"() {
    const p = atual(), e = trechoAberto(p); if (!editavel(p) || !e) return;
    e.sem_pratica = !e.sem_pratica; if (e.sem_pratica) { e.praticas = []; e.concepcao = {}; e.conhec = ""; e.indicios = []; e.retomada = false; }
    mudouTrecho(p);
  },
  conc(el) { const p = atual(), e = trechoAberto(p); if (!editavel(p) || !e) return; const f = el.dataset.f, v = el.dataset.v; e.concepcao[f] = e.concepcao[f] === v ? "" : v; mudouTrecho(p); },
  indicio(el) { const p = atual(), e = trechoAberto(p); if (!editavel(p) || !e) return; const v = el.dataset.v, i = e.indicios.indexOf(v); if (i >= 0) e.indicios.splice(i, 1); else e.indicios.push(v); mudouTrecho(p); },
  conhec(el) { const p = atual(), e = trechoAberto(p); if (!editavel(p) || !e) return; const v = el.dataset.v; e.conhec = e.conhec === v ? "" : v; mudouTrecho(p); },

  /* ----- etapa 3 ----- */
  "texto-novo"() { const p = atual(); if (!editavel(p)) return; p.plano.textos.push(novoTexto()); mudouPlano(p); const l = document.querySelectorAll("[data-texto]"); if (l.length) l[l.length - 1].focus(); },
  "texto-remover"(el) { const p = atual(); if (!editavel(p)) return; p.plano.textos = p.plano.textos.filter(t => t.k !== el.dataset.v); mudouPlano(p); },
  "texto-campo"(el) { const p = atual(); if (!editavel(p)) return; const t = p.plano.textos.find(x => x.k === el.dataset.f); if (!t) return; t.campo = t.campo === el.dataset.v ? "" : el.dataset.v; mudouPlano(p); },
  naoreg(el) { const p = atual(); if (!editavel(p)) return; const c = el.dataset.v; p.plano.nao_registrado = { O: false, C: false, ...(p.plano.nao_registrado || {}) }; p.plano.nao_registrado[c] = !p.plano.nao_registrado[c]; mudouPlano(p); },
  plano(el) { const p = atual(); if (!editavel(p)) return; const f = el.dataset.f, v = el.dataset.v; p.plano[f] = p.plano[f] === v ? "" : v; mudouPlano(p); },
  vinculo(el) {
    const p = atual(); if (!editavel(p)) return; const [k, c] = el.dataset.f.split("|"), v = el.dataset.v;
    const x = p.plano.vinculos[k] = p.plano.vinculos[k] || {}; x[c] = x[c] === v ? "" : v; mudouPlano(p);
  },

  /* ----- etapa 4 e registro ----- */
  finalizar() {
    const p = atual(); if (!editavel(p) || !conferencia(p).every(c => c.ok)) return;
    const al = p.trechos.reduce((a, e) => a + alertasDe(p, e).filter(x => x[0] === "w").length, 0) + alertasDoPlano(p).filter(x => x[0] === "w").length, duv = p.trechos.filter(e => e.duvida).length;
    abrirModal(`<h2 id="mTit">Finalizar ${esc(codigoDe(p))}?</h2>
      <p>${p.demo ? "O exemplo fica travado, como ficará cada plano real." : "O plano recebe o próximo número de registro e fica travado."} Para corrigir depois, você cria uma nova versão, com outro número. Esta não é apagada.</p>
      ${al || duv ? `<p class="dica">${[al ? pl(al, "aviso de atenção", "avisos de atenção") : "", duv ? pl(duv, "trecho marcado", "trechos marcados") + " como dúvida" : ""].filter(Boolean).join(" e ")}. Isso não impede a finalização e fica registrado no JSON.</p>` : ""}
      <div class="acoes"><button class="btn" data-act="fechar">Voltar</button><button class="btn pri" data-act="finalizar-ok">Finalizar plano</button></div>`);
  },
  async "finalizar-ok"() {
    const p = atual(); fecharModal(); if (!editavel(p) || !conferencia(p).every(c => c.ok)) return;
    const outro = outroAtivoComCodigo(p);
    if (outro) { avisar(`Há outro plano com o código ${codigoDe(p)} (${outro.status === "finalizado" ? outro.id_registro : "em rascunho"}). Um código, um plano: exclua um dos rascunhos antes de finalizar.`, 9000); return; }
    await finalizar(p); desenhar();
    abrirModal(`<h2 id="mTit">${esc(codigoDe(p))} finalizado como ${esc(p.id_registro)}</h2>
      <p>${p.demo ? "O exemplo ficou travado, como ficará cada plano real. O JSON mostra o formato do registro." : "O registro está travado. " + (store.modo === "conta" ? "Baixe o JSON agora ou depois: todos entram no ZIP final." : "Baixe o JSON agora: neste navegador, o arquivo é a cópia segura do plano.")}</p>
      <div class="acoes"><button class="btn" data-act="fechar">Fechar</button>${!p.demo && store.modo !== "conta" ? `<button class="btn" data-act="backup">Fazer backup</button>` : ""}<button class="btn pri" data-act="baixar-json-modal">Baixar JSON</button></div>`);
  },
  async "baixar-json-modal"() { const p = atual(); fecharModal(); if (p) { await baixarJson(p); pintarCab(); } },
  async "baixar-json"() { const p = atual(); if (p) { await baixarJson(p); pintarCab(); } },
  corrigir() { const p = atual(); if (!p || p.status !== "finalizado" || p.demo) return; const n = novaVersao(p); desenharTopo(); abrirPlano(n.key, "cod"); avisar(`Versão ${n.versao} criada em rascunho. O registro ${p.id_registro} continua valendo até você finalizar esta.`, 6000); },

  /* ----- arquivos ----- */
  zip() {
    const f = finalizadosCorpus().length, c = finalizados().length - f, r = reais().filter(p => p.status === "rascunho").length;
    if (!f && !c) { avisar("Ainda não há plano finalizado para o ZIP."); return; }
    abrirModal(`<h2 id="mTit">Gerar o ZIP final</h2>
      <p><b>${f}</b> de ${APP.total} planos do corpus finalizados entram no arquivo${c ? `, mais ${pl(c, "plano", "planos")} de calibração, em pasta própria` : ""}.${r ? ` ${pl(r, "rascunho fica", "rascunhos ficam")} de fora.` : ""}</p>
      <p class="dica">O ZIP traz um JSON por plano, as versões substituídas, o manifesto com os números de registro, as tabelas CSV (Quadro 6, Quadro 7, segmentos, habilidades, cadeia, vínculos, textos) e uma ficha de leitura por plano.</p>
      <div class="acoes"><button class="btn" data-act="fechar">Cancelar</button><button class="btn pri" data-act="zip-ok">Gerar e baixar o ZIP</button></div>`);
  },
  async "zip-ok"() { fecharModal(); await gerarZip(); },
  async backup() { if (!todos().some(p => !p.demo)) { avisar("Ainda não há planos para o backup."); return; } await fazerBackup(); },
  importar() { const i = $("#arqImportar"); if (i) i.click(); },

  /* ----- painel e referência ----- */
  q7(el) { S.q7 = el.dataset.v; desenhar(); },
  "ref-aba"(el) { S.ref.aba = el.dataset.v; desenhar(); }
};

/* ---------- escuta ---------- */
document.addEventListener("click", async ev => {
  const nav = ev.target.closest(".vistas a");
  if (nav) { S.vista = nav.dataset.vista; desenhar(); aoTopo(); return; }
  const el = ev.target.closest("[data-act]"); if (!el || el.disabled) return;
  const fn = ACOES[el.dataset.act]; if (!fn) return;
  try { await fn(el, ev); }
  catch (e) { console.error(e); avisar("Algo não funcionou nesta ação. Seus dados estão salvos; recarregue a página se o problema continuar.", 7000); }
});
document.addEventListener("change", async ev => {
  const t = ev.target, p = atual();
  try {
    if (t.id === "arqImportar") {
      const arqs = [...t.files]; t.value = ""; if (!arqs.length) return;
      avisar("Importando. Aguarde um instante.", 120000);
      let r; try { r = await importar(arqs); } finally { clearTimeout(avisar.t); const q = $("#avisoRaiz"); if (q) q.innerHTML = ""; }
      desenhar();
      abrirModal(`<h2 id="mTit">Importação concluída</h2>${relatoImportacao(r)}
        <div class="acoes"><button class="btn pri" data-act="fechar">Fechar</button></div>`);
      return;
    }
    if (!editavel(p)) return;
    if (t.id === "anon") { p.identificacao.anonimizado = t.checked; store.guardar(p); pintarCab(); return; }
    if (t.id === "dini" || t.id === "dfim") { p.identificacao[t.id === "dini" ? "data_inicio" : "data_fim"] = t.value; store.guardar(p); const d = $("#duracao"); if (d) d.innerHTML = htmlDuracao(identCalculada(p)); pintarCab(); return; }
    if (t.id === "duv") { const e = trechoAberto(p); if (e) { e.duvida = t.checked; mudouTrecho(p); } return; }
    if (t.id === "retomada") { const e = trechoAberto(p); if (e) { e.retomada = t.checked; mudouTrecho(p); } return; }
    if (t.id === "hcod") { const e = trechoAberto(p); if (e) { e.codigo_bncc = t.value; mudouTrecho(p); } return; }
    if (t.id === "rep") { p.fechamento.ur_representativa = t.value; store.guardar(p); pintarConf(); pintarCab(); }
  } catch (e) { console.error(e); avisar("Algo não funcionou nesta ação. Recarregue a página se o problema continuar.", 7000); }
});
document.addEventListener("input", ev => {
  const t = ev.target;
  if (t.id === "filtro") { S.filtro = t.value; desenharLista(); return; }
  if (t.id === "refq") { S.ref.q = t.value; clearTimeout(S.refT); S.refT = setTimeout(() => comFoco(desenhar), 250); return; }
  if (t.id === "ncod") { const r = validaCodigo(t.value), m = $("#nmsg"); m.textContent = r.msg; m.className = "dica " + (r.ok ? "sim" : r.erro ? "nao" : ""); $("#b-criar").disabled = !r.ok; return; }
  if (t.id === "buscaCBTC") { S.buscaCBTC = t.value; clearTimeout(S.buscaT); S.buscaT = setTimeout(() => comFoco(pintarEditor), 250); return; }
  const p = atual(); if (!editavel(p)) return;
  if (t.id === "txt") {
    if (t.dataset.vivo && !p.trechos.length) {
      p.texto_plano = t.value.replace(/\r\n?/g, "\n"); store.guardar(p);
      const c = $("#contagem"); if (c) c.textContent = pl(palavras(p.texto_plano), "palavra", "palavras");
      const b = $("#b-continuar"); if (b) b.disabled = !p.texto_plano.trim();
      pintarCab();
    } else S.textoPendente = t.value;
    return;
  }
  if (t.id === "naulas") { p.identificacao.n_aulas = t.value; store.guardar(p); pintarCab(); return; }
  if (t.id === "obs") { const e = p.trechos.find(x => x.k === t.dataset.k); if (e) { e.observacoes = t.value; store.guardar(p); const a = $("#alertas"); if (a) a.innerHTML = htmlAlertas(alertasDe(p, e)); pintarCab(); } return; }
  if (t.dataset.texto) { const x = p.plano.textos.find(y => y.k === t.dataset.texto); if (x) { x.nome = t.value; store.guardar(p); pintarCab(); } return; }
  if (t.dataset.vj) { const [k, c] = t.dataset.vj.split("|"); const x = p.plano.vinculos[k] = p.plano.vinculos[k] || {}; x[c + "j"] = t.value; store.guardar(p); pintarCab(); return; }
  if (t.dataset.desc) { p.fechamento.descricao[t.dataset.desc] = t.value; store.guardar(p); pintarConf(); pintarCab(); return; }
  if (t.dataset.ff) { p.fechamento[t.dataset.ff] = t.value; store.guardar(p); pintarConf(); pintarCab(); }
});
document.addEventListener("keydown", ev => {
  if (ev.key === "Escape" && $("#modalRaiz").innerHTML) { fecharModal(); return; }
  if (ev.key === "Enter" && ev.target.id === "ncod") { ev.preventDefault(); const b = $("#b-criar"); if (b && !b.disabled) b.click(); }
});
/* seleção no texto do plano */
document.addEventListener("mousedown", ev => { if (ev.target.closest("#botoesSel button")) ev.preventDefault(); });
document.addEventListener("selectionchange", () => {
  const info = $("#selinfo"), bs = [...document.querySelectorAll('#botoesSel [data-act="novo-trecho"]')], aj = $("#b-ajustar"), p = atual(); if (!info || !bs.length || !p) return;
  const r = intervaloSelecionado(); S.selPend = r;
  if (r) {
    S.selUlt = { r, t: Date.now() };
    info.textContent = `Seleção: ${pl(palavras(p.texto_plano.slice(r.inicio, r.fim)), "palavra", "palavras")}. É um…`; info.className = "";
    bs.forEach(b => { b.disabled = false; }); if (aj) aj.hidden = !p.trechos.some(e => e.k === S.ex);
  } else {
    clearTimeout(S.selRel);
    S.selRel = setTimeout(() => {
      if (intervaloSelecionado() || !info.isConnected) return;
      info.textContent = "Selecione um trecho do texto e diga o que ele é."; info.className = "muted"; bs.forEach(b => { b.disabled = true; }); if (aj) aj.hidden = true;
    }, 600);
  }
});
/* blocos que abrem e fecham: lembrar o estado e preencher a prévia do JSON só quando aberta */
document.addEventListener("toggle", ev => {
  const d = ev.target; if (!d || !d.dataset || !d.dataset.id) return;
  if (d.open) ABERTOS.add(d.dataset.id); else ABERTOS.delete(d.dataset.id);
  if (d.dataset.id === "json" && d.open) { const p = atual(), pr = $("#previa"); if (p && pr) pr.textContent = JSON.stringify(p.registro || registroDe(p), null, 2); }
}, true);
/* dicas dos gráficos */
document.addEventListener("pointerover", ev => { const el = ev.target.closest && ev.target.closest("[data-dica]"); if (el) mostrarDica(el); });
document.addEventListener("pointerout", ev => { if (ev.target.closest && ev.target.closest("[data-dica]")) esconderDica(); });
document.addEventListener("focusin", ev => { const el = ev.target.closest && ev.target.closest("[data-dica]"); if (el) mostrarDica(el); });
document.addEventListener("focusout", esconderDica);
/* rotas e volta à aba */
const ROTAS = { planos: "planos", painel: "painel", referencia: "ref", metodo: "metodo" };
function lerRota() { const h = (location.hash || "").replace(/^#/, ""); if (ROTAS[h]) { S.vista = ROTAS[h]; return true; } return false; }
window.addEventListener("hashchange", () => { const antes = S.vista; if (lerRota() && S.vista !== antes) { desenhar(); aoTopo(); } });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") store.ressincronizar(); });
window.addEventListener("online", () => store.ressincronizar());
/* outra aba deste navegador gravou algo: acompanha, sem passar por cima do que está em edição aqui */
window.addEventListener("storage", ev => {
  if (!S.pronto || !ev.key || !ev.key.startsWith(PREFIXO_LS) || !ev.newValue) return;
  let v; try { v = JSON.parse(ev.newValue); } catch (e) { return; }
  if (ev.key === PREFIXO_LS + "meta") { S.meta.contador = Math.max(S.meta.contador || 0, v.contador || 0); return; }
  if (!v || !v.key || store.relogios[v.key]) return;
  const l = S.P[v.key];
  if (l && (l.atualizado_em || "") >= (v.atualizado_em || "")) return;
  S.P[v.key] = aoAbrir(v);
  clearTimeout(S.relAba); S.relAba = setTimeout(() => { if (!$("#modalRaiz").innerHTML) desenhar(); }, 250);
});
