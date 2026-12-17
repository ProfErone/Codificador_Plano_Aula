/* ---------- desenho: a folha de trabalho de um plano ---------- */
const PASSOS = [["doc", "Plano"], ["cod", "Trechos"], ["pla", "Perguntas do plano"], ["fec", "Fechamento"]];

function desenharFolha() {
  const m = $("#folha"); if (!m) return;
  const p = atual();
  if (!p) {
    m.innerHTML = `<div class="vazio"><h1>Nenhum plano aberto</h1>
      <p>Crie um plano para começar. Ao ser finalizado, cada plano recebe um número de registro, fica travado e gera um arquivo JSON. Um plano nunca é gravado por cima de outro.</p>
      <div class="linha"><button class="btn pri" data-act="novo">Novo plano</button>${todos().some(x => x.demo) ? "" : `<button class="btn" data-act="exemplo">Abrir o plano de exemplo</button>`}</div></div>`;
    return;
  }
  m.innerHTML = `<div id="cab"></div><div class="area" id="area"></div>`;
  pintarCab(); pintarArea();
}
const origemDe = p => { const o = p.registro && p.registro.origem; return o && o.id_registro && o.id_registro !== p.id_registro ? ` Veio de outro navegador ou aparelho, onde era ${esc(o.id_registro)}.` : ""; };
function pintarCab() {
  const el = $("#cab"), p = atual(); if (!el || !p) return;
  const ic = identCalculada(p), pend = pendenciasDe(p), pendP = pendenciasDoPlano(p), ro = !editavel(p), r = resumoDoPlano(p);
  const meta = [ic.escola, ic.ano ? ic.ano + "º ano" : "", ic.semestre, pl(r.totUR, "unidade de registro", "unidades de registro")].filter(Boolean);
  let aviso = "";
  if (p.status === "substituido") aviso = `<div class="aviso hist"><span class="dito">Versão substituída por <b>${esc(p.substituido_por || "outra versão")}</b>. Fica no histórico, somente para leitura.${origemDe(p)}</span><button class="btn p" data-act="baixar-json">Baixar JSON</button></div>`;
  else if (p.status === "finalizado" && p.demo) aviso = `<div class="aviso demo"><span class="dito">Exemplo finalizado: o registro está travado, como ficará cada plano real.</span><button class="btn p" data-act="baixar-json">Baixar JSON</button><button class="btn p" data-act="exemplo-refazer">Restaurar o exemplo</button></div>`;
  else if (p.status === "finalizado") aviso = `<div class="aviso fin"><span class="dito">Finalizado como <b>${esc(p.id_registro)}</b> em ${dataHora(p.finalizado_em)}. O registro está travado.${origemDe(p)}</span><button class="btn p" data-act="baixar-json">Baixar JSON</button><button class="btn p" data-act="corrigir">Corrigir em nova versão</button></div>`
    + (!p.json_baixado && store.modo !== "conta" ? `<div class="aviso alerta"><span class="dito">O JSON deste plano ainda não foi baixado. Neste navegador, o arquivo é a cópia segura.</span></div>` : "");
  else if (p.demo) aviso = `<div class="aviso demo"><span class="dito">Plano de exemplo, fictício e já codificado. Pode mexer à vontade: ele não entra nas contagens nem no ZIP.</span><button class="btn p" data-act="exemplo-refazer">Restaurar o exemplo</button><button class="btn p" data-act="exemplo-remover">Remover da lista</button></div>`;
  else if (p.substitui) aviso = `<div class="aviso demo"><span class="dito">Nova versão de <b>${esc(p.substitui)}</b>. Ao finalizar, recebe outro número, e a versão anterior vai para o histórico.</span></div>`;
  else if (ic.calibracao) aviso = `<div class="aviso cal"><span class="dito">Plano fictício de calibração. Recebe número de registro ao finalizar, mas não entra nas tabelas do corpus.</span></div>`;
  const pendDe = k => k === "cod" ? pend : k === "pla" ? pendP : 0;
  el.innerHTML = `
    <div class="cab"><h1>${esc(codigoDe(p))}</h1>${seloDe(p)}<span class="meta">${esc(meta.join(" · "))}</span>
      ${!ro && !p.demo ? `<button class="btn leve p perigo" data-act="excluir-plano" style="margin-left:auto">Excluir rascunho</button>` : ""}</div>
    ${aviso}
    <ol class="passos" aria-label="Etapas do plano">${PASSOS.map(([k, t], i) => `<li><button class="passo"${S.passo === k ? ' aria-current="step"' : ""} data-act="passo" data-v="${k}">
      <span class="n">${i + 1}</span>${t}${pendDe(k) && !ro ? `<span class="pend" title="Pendências">${pendDe(k)}</span>` : passoPronto(p, k) ? `<span class="ok" title="Completo">✓</span>` : ""}</button></li>`).join("")}</ol>`;
}
function pintarArea() {
  const el = $("#area"), p = atual(); if (!el || !p) return;
  const ro = !editavel(p);
  if (S.passo === "doc") el.innerHTML = htmlDoc(p, ro);
  else if (S.passo === "cod") { el.innerHTML = htmlCod(p, ro); pintarCod(); }
  else if (S.passo === "pla") el.innerHTML = htmlPla(p, ro);
  else el.innerHTML = htmlFec(p, ro);
}

/* ----- etapa 1: o plano ----- */
function htmlDoc(p, ro) {
  const id = p.identificacao, ic = identCalculada(p);
  const vivo = !ro && !p.trechos.length, editando = !ro && p.trechos.length > 0 && S.editTexto;
  const texto = vivo
    ? `<div class="campo"><label for="txt">Texto do plano</label><span class="dica">Cole o plano inteiro, já anonimizado. Os trechos são selecionados neste texto, por isso a cópia é sempre literal.</span>
        <textarea id="txt" class="doc" data-vivo="1" placeholder="Cole aqui o texto do plano">${esc(p.texto_plano)}</textarea>
        <span class="muted peq" id="contagem">${pl(palavras(p.texto_plano), "palavra", "palavras")}</span></div>`
    : editando
    ? `<div class="campo"><label for="txt">Texto do plano</label>
        <textarea id="txt" class="doc">${esc(S.textoPendente != null ? S.textoPendente : p.texto_plano)}</textarea></div>
        <div class="al w"><b>Atenção</b><span>Este plano já tem ${pl(p.trechos.length, "trecho selecionado", "trechos selecionados")}. Ao usar o novo texto, cada trecho é procurado de novo; os que não forem encontrados ficam pendentes.</span></div>
        <div class="linha"><button class="btn pri" data-act="usar-texto">Usar este texto</button><button class="btn" data-act="cancelar-texto">Cancelar</button></div>`
    : `<div class="campo"><span class="rot">Texto do plano</span><div class="docver" tabindex="0">${esc(p.texto_plano)}</div>
        <div class="linha"><span class="muted peq">${pl(palavras(p.texto_plano), "palavra", "palavras")}, contadas do texto</span>${ro ? "" : `<button class="btn p" data-act="editar-texto">Editar texto</button>`}</div></div>`;
  const calc = (rot, v, dica) => `<div class="campo"><span class="rot">${rot}</span><div class="fixo calc">${v || `<span class="muted">—</span>`}</div>${dica ? `<span class="dica">${dica}</span>` : ""}</div>`;
  return `<div class="g2">
    <div class="ficha pilha"><h2>Identificação</h2>
      <div class="campo"><span class="rot">Código do plano</span><div class="fixo">${esc(codigoDe(p))}</div><span class="dica">Definido na criação. Não muda.</span></div>
      <div class="g2c">${calc("Escola", esc(ic.escola), ic.calibracao ? "" : "Pelo código (Tabela 1). O professor não é mencionado.")}${ic.calibracao ? "" : calc("Ano e semestre", `${ic.ano}º ano · ${ic.semestre}`, "Pelo código. O ano e o semestre escritos no plano são desconsiderados.")}</div>
      ${ic.calibracao ? `<div class="campo"><span class="rot">Ano do plano</span><div class="chips" role="group" aria-label="Ano do plano">${ANOS.map(o => chip({ act: "ident", f: "ano_calibracao", v: o[0], on: id.ano_calibracao === o[0], html: esc(o[1]), ro })).join("")}</div><span class="dica">Só nos planos de calibração; no corpus, vem do código.</span></div>` : ""}
      <div class="g2c">
        <div class="campo"><label for="dini">Data de início</label><input type="date" id="dini" class="inp" value="${esc(id.data_inicio)}"${ro ? " disabled" : ""}></div>
        <div class="campo"><label for="dfim">Data de fim</label><input type="date" id="dfim" class="inp" value="${esc(id.data_fim)}"${ro ? " disabled" : ""}></div>
      </div>
      <div class="g2c">
        <div class="campo"><label for="naulas">Número de aulas</label><input type="number" min="1" step="1" id="naulas" class="inp" value="${esc(id.n_aulas)}"${ro ? " disabled" : ""}></div>
        <div id="duracao">${htmlDuracao(ic)}</div>
      </div></div>
    <div class="ficha pilha">${texto}
      <label class="chk"><input type="checkbox" id="anon"${id.anonimizado ? " checked" : ""}${ro ? " disabled" : ""}><span>Confirmo que o texto está anonimizado: sem nome de professor, escola, estudante ou estabelecimento. A tarja precisa apagar o texto, não só cobri-lo.</span></label>
      <div class="linha"><button class="btn pri" id="b-continuar" data-act="passo" data-v="cod"${p.texto_plano.trim() ? "" : " disabled"}>Continuar para os trechos</button></div></div>
  </div>`;
}
const htmlDuracao = ic => `<div class="campo"><span class="rot">Duração</span><div class="fixo calc">${ic.dias ? `${pl(ic.dias, "dia", "dias")} · ${ic.mensal ? "mensal" : `<span class="at">não mensal</span>`}` : `<span class="muted">calculada pelas datas</span>`}</div></div>`;

/* ----- etapa 2: trechos ----- */
function htmlCod(p, ro) {
  if (!p.texto_plano) return `<div class="ficha pilha"><p>Cole o texto do plano na etapa 1 para começar.</p><div><button class="btn pri" data-act="passo" data-v="doc">Ir para a etapa 1</button></div></div>`;
  return `<div class="cod2">
    <section class="fonte" aria-label="Texto do plano">
      <div class="leg">${TIPOS.map(t => `<span class="t${t.c}"><i class="pt"></i>${t.c === "S" ? "Segmento" : t.n}</span>`).join("")}<span><i class="am sp"></i>sem prática</span><span id="cobertura"></span></div>
      <div class="texto" id="texto" tabindex="0"></div>
      ${ro ? "" : `<div class="selbar"><span id="selinfo" class="muted">Selecione um trecho do texto e diga o que ele é.</span>
        <span class="linha" id="botoesSel">${TIPOS.map(t => `<button class="btn p t${t.c}" data-act="novo-trecho" data-v="${t.c}" disabled title="${esc(t.d)}"><i class="pt"></i>${t.c === "S" ? "Segmento" : t.n.split(" ")[0]}</button>`).join("")}
        <button class="btn p" id="b-ajustar" data-act="ajustar" hidden>Ajustar o aberto</button></span></div>`}
    </section>
    <section aria-label="Trechos"><div class="tira" id="tira"></div><div id="editor"></div></section>
  </div>`;
}
function pintarCod() { pintarTexto(); pintarTira(); pintarEditor(); }
function classeTrecho(t) {
  if (t.tipo !== "S") return "t" + t.tipo;
  return "tS" + (t.sem_pratica ? " sp" : t.praticas.length ? "" : " sd");
}
function pintarTexto() {
  const el = $("#texto"), p = atual(); if (!el || !p) return;
  const t = p.texto_plano, ex = ordenados(p).filter(e => e.ancora_ok); let h = "", pos = 0;
  ex.forEach(e => {
    if (e.inicio < pos) return;
    h += esc(t.slice(pos, e.inicio));
    h += `<mark class="${classeTrecho(e)}${e.k === S.ex ? " at" : ""}" data-act="escolher" data-v="${esc(e.k)}" title="${esc(rotuloDe(p, e))}">${esc(t.slice(e.inicio, e.fim))}</mark>`;
    pos = e.fim;
  });
  h += esc(t.slice(pos));
  const topo = el.scrollTop; el.innerHTML = h; el.scrollTop = topo;
  const cob = $("#cobertura"); if (cob) cob.textContent = p.trechos.length ? `${Math.round(100 * resumoDoPlano(p).cobertura)}% do texto selecionado` : "";
}
function pintarTira() {
  const el = $("#tira"), p = atual(); if (!el || !p) return;
  if (!p.trechos.length) { el.innerHTML = `<p class="muted">Nenhum trecho ainda. Selecione no texto cada habilidade, objeto, conteúdo e segmento do caminho.</p>`; return; }
  const ro = !editavel(p), nr = (p.plano.nao_registrado || {});
  el.innerHTML = TIPOS.map(T => {
    const l = doTipo(p, T.c);
    if (!l.length && (T.c === "O" || T.c === "C")) return `<div class="grupo-tira"><span class="rot">${T.pl}</span><div class="linha">
      ${chip({ act: "naoreg", v: T.c, on: !!nr[T.c], html: "Não registrado no plano", title: `Marque se o plano não traz ${T.c === "O" ? "objeto de conhecimento" : "conteúdo"}. Os vínculos que dependem dele ficam não verificáveis.`, ro })}
      ${nr[T.c] ? "" : `<span class="dica">Nenhum selecionado.</span>`}</div></div>`;
    if (!l.length) return "";
    return `<div class="grupo-tira"><span class="rot">${T.pl}</span><div class="linha">${l.map(e => {
      const err = alertasDe(p, e).some(a => a[0] === "e");
      const rot = rotuloDe(p, e), extra = e.tipo === "S" && e.praticas.length ? " " + e.praticas.join("+") : e.tipo === "H" && e.codigo_bncc ? " " + e.codigo_bncc : "";
      return `<button class="exb ${classeTrecho(e)}${err ? " err" : ""}" data-act="escolher" data-v="${esc(e.k)}" aria-current="${e.k === S.ex}" title="${esc(e.literal.slice(0, 120))}">${esc(rot)}${esc(extra)}${e.duvida ? " ?" : ""}</button>`;
    }).join("")}</div></div>`;
  }).join("");
}
function opcoesCodigo(sel) {
  const grupos = [["EF69LP", "6º a 9º ano"], ["EF67LP", "6º e 7º anos"], ["EF06LP", "6º ano"], ["EF07LP", "7º ano"], ["EF89LP", "8º e 9º anos"], ["EF08LP", "8º ano"], ["EF09LP", "9º ano"]];
  return `<option value="">Escolha o código</option>` + grupos.map(([pre, rot]) => `<optgroup label="${pre} · ${rot}">${BNCC.filter(x => x.c.startsWith(pre)).map(x => `<option value="${x.c}"${x.c === sel ? " selected" : ""}>${x.c}${x.cbtc ? " · " + x.cbtc : ""}</option>`).join("")}</optgroup>`).join("");
}
function htmlConsulta(c) {
  const r = refBNCC(c); if (!r) return "";
  const cb = r.cbtc ? refCBTC(r.cbtc) : null;
  return `<details class="consulta" data-id="consulta"${ABERTOS.has("consulta") ? " open" : ""}><summary>Consultar a tabela de referência para ${esc(c)}</summary>
    <table class="t calc"><tbody>
      <tr><td>Campo de atuação (BNCC)</td><td>${esc(rotCampo(r.campo))}</td></tr><tr><td>Prática (BNCC)</td><td>${esc(rotPratica(r.pratica))}</td></tr>
      <tr><td>Objeto de conhecimento (BNCC)</td><td>${esc(r.objeto)}</td></tr><tr><td>Anos previstos</td><td>${esc(r.anos)}</td></tr>
      <tr><td>No CBTC</td><td>${cb ? `${esc(cb.id)}, p. ${esc(cb.pag)}` : "não consta"}</td></tr>
      ${cb ? `<tr><td>Habilidade no CBTC</td><td><i>${esc(cb.hab)}</i></td></tr><tr><td>Objetos (CBTC)</td><td>${esc(cb.obj)}</td></tr><tr><td>Conteúdos (CBTC)</td><td>${esc(cb.cont)}</td></tr>` : ""}
    </tbody></table><p class="dica">Consulta: o Codificador não preenche nada. Quem escolhe cada campo é a codificadora.</p></details>`;
}
function htmlBuscaCBTC(e, ro) {
  if (ro) return "";
  const q = S.buscaCBTC || "", achados = q.trim().length >= 4 ? CBTC.filter(x => normal(x.hab).includes(normal(q))).slice(0, 6) : [];
  return `<details class="consulta" data-id="busca"${ABERTOS.has("busca") ? " open" : ""}><summary>Procurar a habilidade pela redação, no CBTC</summary>
    <input id="buscaCBTC" class="inp" placeholder="Digite um trecho da habilidade" value="${esc(q)}" autocomplete="off">
    <div class="achados">${achados.map(x => `<div class="achado"><span class="cod">${esc(x.id)} · ${esc(x.c)}</span> <span>${esc(x.hab.slice(0, 160))}${x.hab.length > 160 ? "…" : ""}</span>
      <button class="btn p" data-act="usar-codigo" data-v="${esc(x.c)}">Usar ${esc(x.c)}</button></div>`).join("") || (q.trim().length >= 4 ? `<p class="dica">Nada encontrado no CBTC. A habilidade pode ser da BNCC sem estar no CBTC.</p>` : "")}</div></details>`;
}
const normal = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ");

function pintarEditor() {
  const el = $("#editor"), p = atual(); if (!el || !p) return;
  const e = p.trechos.find(x => x.k === S.ex);
  if (!e) { el.innerHTML = p.trechos.length ? `<div class="ficha muted">Escolha um trecho acima, ou clique num trecho marcado no texto.</div>` : ""; return; }
  const ro = !editavel(p), ex = ordenados(p), i = ex.indexOf(e), A = alertasDe(p, e), ant = ex[i - 1], prox = ex[i + 1];
  const tipoChips = `<div class="chips" role="group" aria-label="Tipo do trecho">${TIPOS.map(t => chip({ act: "tipo", v: t.c, on: e.tipo === t.c, cls: "t" + t.c + " tp", html: `<i class="pt"></i>${t.n}`, title: t.d, ro })).join("")}</div>`;
  let corpo = "";
  if (e.tipo === "H") {
    corpo = `
    <div class="q"><h3>De onde vem o código?<small>uma escolha</small></h3>
      <div class="chips">${ORIGEM_COD.map(([v, n]) => chip({ act: "hcampo", f: "origem_codigo", v, on: e.origem_codigo === v, html: esc(n), ro })).join("")}</div>
      ${e.origem_codigo && e.origem_codigo !== "sem" ? `<div class="campo"><label for="hcod">Código da BNCC</label><select id="hcod" class="inp"${ro ? " disabled" : ""}>${opcoesCodigo(e.codigo_bncc)}</select></div>` : ""}
      ${e.origem_codigo === "redacao" ? htmlBuscaCBTC(e, ro) : ""}
      ${e.codigo_bncc && e.origem_codigo !== "sem" ? htmlConsulta(e.codigo_bncc) : ""}</div>
    <div class="q"><h3>Prática de linguagem da habilidade<small>a que a BNCC liga a habilidade, não a que o plano mobiliza</small></h3>
      <div class="chips">${PRATICAS.map(x => chip({ act: "hcampo", f: "pratica", v: x.c, on: e.pratica === x.c, html: `<span class="cod">${x.c}</span>${esc(x.n)}`, ro })).join("")}</div></div>
    <div class="q"><h3>Campo de atuação prescrito<small>uma escolha</small></h3>
      <div class="chips">${CAMPOS_ATUACAO.map(([v, n]) => chip({ act: "hcampo", f: "campo", v, on: e.campo === v, html: esc(n), ro })).join("")}</div>
      <p class="dica">“Declarado pelo professor”: o plano escreve um campo que a tabela não confirma, ou a habilidade não tem código e o plano declara o campo.</p></div>
    <div class="q"><h3>Prevista para o ano do plano?<small>${identCalculada(p).ano ? identCalculada(p).ano + "º ano" : "ano ainda não definido"}</small></h3>
      <div class="chips">${PREVISTA.map(([v, n]) => chip({ act: "hcampo", f: "prevista", v, on: e.prevista === v, html: esc(n), ro })).join("")}</div>
      ${e.codigo_bncc ? `<p class="dica">Consta no CBTC (calculado): <b>${constaNoCBTC(e.codigo_bncc) ? "sim, " + esc(refBNCC(e.codigo_bncc).cbtc) : "não"}</b>.</p>` : ""}</div>`;
  } else if (e.tipo === "S") {
    const pr = PRATICAS.map(x => chip({ act: "pratica", v: x.c, on: e.praticas.includes(x.c), html: `<span class="cod">${x.c}</span>${esc(x.n)}`, title: x.d + " Indicadores: " + x.ind + ".", ro: ro || e.sem_pratica })).join("");
    corpo = `
    <div class="q"><h3>1. Que práticas este segmento mobiliza?<small>todas as que o segmento descreve ou declara como finalidade</small></h3>
      <div class="chips" role="group" aria-label="Práticas">${pr}</div>
      <div class="chips">${chip({ act: "sem-pratica", on: e.sem_pratica, cls: "alerta", html: "Segmento sem prática de linguagem: fica registrado e não é contado", ro })}</div>
      ${ajuda("pra", PRATICAS.map(x => ({ c: x.c, n: x.n, d: x.d + " Conta: “" + x.ex + "”. Não conta: " + x.nao, ind: x.ind })))}</div>
    ${e.praticas.map(c => `<div class="q"><h3>2. Concepção · ${esc(rotPratica(c))}<small>uma escolha; mista é calculada</small></h3>
      <div class="chips" role="group" aria-label="Concepção da ${esc(rotPratica(c))}">${CONCEPCOES.map(x => chip({ act: "conc", f: c, v: x.c, on: e.concepcao[c] === x.c, cls: "cc " + x.c.replace("-", ""), html: `<span class="cod">${x.c}</span>${esc(x.curto.replace(/^NI · /, ""))}`, title: x.d, ro })).join("")}</div>
      <div class="sub"><span class="dica">Indícios observados (opcional, Quadro 7)</span><div class="chips">${[...INDICIOS[c].ED.map(i => ["ED", i]), ...INDICIOS[c].NI.map(i => ["NI", i])].map(([k, i]) => chip({ act: "indicio", v: i, on: e.indicios.includes(i), cls: "ind " + k, html: `<span class="cod">${k}</span>${esc(i)}`, ro })).join("")}</div></div>
      </div>`).join("")}
    ${e.praticas.length ? ajuda("conc", CONCEPCOES) : ""}
    ${e.praticas.includes("AL") ? `<div class="q"><h3>3. Conhecimentos linguísticos<small>origem e vínculo do fenômeno; a função fica com a concepção</small></h3>
      <div class="chips">${CONHEC.map(x => chip({ act: "conhec", v: x.c, on: e.conhec === x.c, html: `<span class="cod">${x.c}</span>${esc(x.n)}`, title: x.d, ro })).join("")}</div>${ajuda("conhec", CONHEC)}</div>` : ""}
    <div class="q"><label class="chk"><input type="checkbox" id="retomada"${e.retomada ? " checked" : ""}${ro || !e.praticas.length ? " disabled" : ""}><span>Retomada de plano anterior (atividade pendente): conta, com esta marca</span></label></div>`;
  } else corpo = `<div class="q"><p class="dica">${e.tipo === "O" ? "Objeto de conhecimento: entra na cadeia de tradução. Na lista única, é objeto o item da coluna de objetos dos Quadros 3 e 4 do CBTC." : "Conteúdo: entra na cadeia de tradução. Na lista única, é conteúdo o item da coluna de conteúdos dos Quadros 3 e 4 do CBTC."} Item que aparece nas duas colunas, ou em nenhuma, é ambíguo: anote nas notas.</p></div>`;
  el.innerHTML = `<div class="editor ${classeTrecho(e)}">
    <blockquote class="lit">${esc(e.literal)}</blockquote>
    <div class="exmeta"><span><b>${esc(rotuloDe(p, e))}</b></span><span>trecho ${i + 1} de ${ex.length}</span><span>${pl(palavras(e.literal), "palavra", "palavras")}</span></div>
    <div class="q"><h3>O que é este trecho?</h3>${tipoChips}</div>
    ${corpo}
    <div class="q"><h3>Notas</h3>
      <textarea id="obs" rows="3" data-k="${esc(e.k)}" placeholder="Justificativa, dúvida, o que mais ajudar a conferir depois"${ro ? " disabled" : ""}>${esc(e.observacoes)}</textarea>
      <label class="chk"><input type="checkbox" id="duv"${e.duvida ? " checked" : ""}${ro ? " disabled" : ""}><span>Levar este trecho como dúvida para a orientação</span></label>
      <div class="alertas" id="alertas">${htmlAlertas(A)}</div></div>
    <div class="pe-ed"><div class="linha">
        <button class="btn p" data-act="escolher" data-v="${ant ? esc(ant.k) : ""}"${ant ? "" : " disabled"}>Anterior</button>
        <button class="btn p" data-act="escolher" data-v="${prox ? esc(prox.k) : ""}"${prox ? "" : " disabled"}>Próximo</button></div>
      ${ro ? "" : `<button class="btn p perigo" data-act="excluir-trecho">Excluir trecho</button>`}</div>
  </div>`;
}
function htmlAlertas(A) {
  return A.map(a => `<div class="al ${a[0]}"><b>${a[0] === "e" ? "Pendência" : a[0] === "w" ? "Atenção" : "Nota"}</b><span>${esc(a[1])}</span></div>`).join("");
}

/* ----- etapa 3: perguntas do plano ----- */
function htmlPla(p, ro) {
  const r = resumoDoPlano(p), H = doTipo(p, "H"), O = doTipo(p, "O"), C = doTipo(p, "C"), pp = p.plano;
  const textos = pp.textos.map((t, i) => `<div class="texto-ref"><span class="cod">T${i + 1}</span>
      <input class="inp" data-texto="${esc(t.k)}" value="${esc(t.nome)}" placeholder="Texto, gênero ou situação (ex.: artigo de opinião do jornal local)"${ro ? " disabled" : ""}>
      <div class="chips">${CAMPOS_TEXTO.map(([v, n]) => chip({ act: "texto-campo", f: t.k, v, on: t.campo === v, html: esc(n), ro })).join("")}</div>
      ${ro ? "" : `<button class="btn leve p perigo" data-act="texto-remover" data-v="${esc(t.k)}">Remover</button>`}</div>`).join("");
  const lista = l => l.length ? l.map(t => `<li>${esc(t.literal)}</li>`).join("") : `<li class="muted">nenhum selecionado</li>`;
  const forc = vinculosForcados(p);
  const vinc = H.map(h => {
    const v = pp.vinculos[h.k] || {};
    return `<div class="vinc"><div class="vinc-h"><span class="cod">${esc(rotuloDe(p, h))}${h.codigo_bncc ? " · " + esc(h.codigo_bncc) : ""}</span> <i>${esc(h.literal)}</i></div>
      ${VINCULOS.map(x => forc[x.c] ? `<div class="vinc-l"><span class="rot" title="${esc(x.d)}">${x.n}</span>
        <div class="chips"><span class="chip est NVER" aria-pressed="true">Não verificável</span></div>
        <span class="dica">Calculado: ${esc(forc[x.c])} no plano.</span></div>` : `<div class="vinc-l"><span class="rot" title="${esc(x.d)}">${x.n}</span>
        <div class="chips">${ESTADOS.filter(([c]) => c !== "NVER" || x.c === "v2").map(([c, n]) => chip({ act: "vinculo", f: h.k + "|" + x.c, v: c, on: v[x.c] === c, cls: "est " + c, html: esc(n), ro })).join("")}</div>
        ${v[x.c] === "PV" || v[x.c] === "NV" || v[x.c] === "NVER" || (v[x.c + "j"] || "") ? `<input class="inp" data-vj="${esc(h.k)}|${x.c}" value="${esc(v[x.c + "j"] || "")}" placeholder="Justificativa curta"${ro ? " disabled" : ""}>` : ""}</div>`).join("")}</div>`;
  }).join("");
  return `<div class="pla">
    <div class="pilha">
      <div class="ficha pilha"><h2>Textos de referência</h2>
        <p class="dica">Cada texto, gênero ou situação que o caminho trabalha, com o campo de atuação (referência: BNCC). O campo é descritivo e não decide a concepção.</p>
        <div class="textos-ref">${textos || `<p class="muted">Nenhum texto registrado.</p>`}</div>
        ${ro ? "" : `<div><button class="btn p" data-act="texto-novo">Adicionar texto</button></div>`}</div>
      <div class="ficha pilha"><h2>Articulação entre as práticas</h2>
        ${r.reg.length < 2 ? `<p>${r.reg.length ? `<b>Não se aplica</b>: o plano registra uma só prática (${esc(rotPratica(r.reg[0]).toLowerCase())}).` : `<span class="muted">Ainda não há unidades de registro.</span>`} <span class="dica">Calculado.</span></p>`
          : `<p class="dica">Escolha da codificadora para o plano inteiro, depois de codificar todas as unidades de registro.</p>
          <div class="chips">${ARTICULACAO.map(x => chip({ act: "plano", f: "articulacao", v: x.c, on: pp.articulacao === x.c, html: `<span class="cod">${x.c}</span>${esc(x.n)}`, title: x.d, ro })).join("")}</div>${ajuda("artic", ARTICULACAO)}
          <p class="dica">Partilhar o mesmo texto não basta para haver integração; basta um par de práticas integradas para o plano ser integrado.</p>`}</div>
      ${r.empate ? `<div class="ficha pilha"><h2>Empate na concepção do plano</h2>
        <p>${pl(r.reg.filter(c => r.porPratica[c].conc === "ED").length, "prática enunciativo-discursiva", "práticas enunciativo-discursivas")} e ${pl(r.reg.filter(c => NAO_INTER.includes(r.porPratica[c].conc)).length, "não interacionista", "não interacionistas")}. Qual lógica organiza o caminho?</p>
        <div class="chips">${[["ED", "Enunciativo-discursiva"], ["NI", "Não interacionista"], ["M", "Nenhuma: mista"]].map(([v, n]) => chip({ act: "plano", f: "desempate", v, on: pp.desempate === v, html: esc(n), ro })).join("")}</div></div>` : ""}
      ${r.empateConhec ? `<div class="ficha pilha"><h2>Empate nos conhecimentos linguísticos</h2>
        <p>${r.nArt} articulados e ${r.nAut} autônomos. Qual vale para o plano?</p>
        <div class="chips">${CONHEC.map(x => chip({ act: "plano", f: "conhec_desempate", v: x.c, on: pp.conhec_desempate === x.c, html: esc(x.n), ro })).join("")}</div></div>` : ""}
    </div>
    <div class="ficha pilha" id="painelPlano"><h2>Cadeia de tradução curricular</h2>
      <p class="dica">Para cada habilidade, o estado de cada vínculo. Parcialmente vinculado e não vinculado pedem justificativa curta.</p>
      <details class="consulta" data-id="elos"${ABERTOS.has("elos") ? " open" : ""}><summary>Ver objetos e conteúdos selecionados</summary>
        <div class="g2c"><div><span class="rot">Objetos</span><ul class="elos">${r.naoReg.O ? `<li class="muted">não registrado no plano</li>` : lista(O)}</ul></div><div><span class="rot">Conteúdos</span><ul class="elos">${r.naoReg.C ? `<li class="muted">não registrado no plano</li>` : lista(C)}</ul></div></div></details>
      ${vinc || `<p class="muted">Selecione as habilidades na etapa 2.</p>`}
      ${ajuda("vinc", VINCULOS.map(x => ({ c: x.c.toUpperCase(), n: x.n, d: x.d })))}
      <div class="calcbox">${H.length ? `Vínculos do plano: <b>${VINCULOS.map(x => rotEstado(r.vPlano[x.c]) || "—").join(" · ")}</b>. ${r.cad ? `<b>${CADEIA[r.cad]}</b>.` : ""}` : ""} <span class="dica">Calculado: em cada vínculo, o estado mais frequente; no empate, o pior.</span></div>
      <div class="alertas">${htmlAlertas(alertasDoPlano(p).filter(a => a[0] !== "i"))}</div>
    </div>
  </div>`;
}

/* ----- etapa 4: fechamento ----- */
function htmlQuadro6(r, cod) {
  const c = (v, rot) => `<td title="${esc(rot || "")}">${v || "—"}</td>`;
  return `<div class="rol"><table class="t q6"><thead><tr><th>Plano</th><th class="num">LE</th><th class="num">PT</th><th class="num">OR</th><th class="num">AL</th><th class="num">Total UR</th><th>Articulação</th><th>Conhec.</th><th>Concepção</th><th>Cadeia</th><th>Relação</th></tr></thead>
    <tbody><tr><td class="cod">${esc(cod)}</td>${PRA.map(k => `<td class="num">${r.freq[k]}</td>`).join("")}<td class="num"><b>${r.totUR}</b></td>
      ${c(r.artic, rotArtic(r.artic))}${c(r.conhec, rotConhec(r.conhec))}${c(r.conc, rotConc(r.conc))}${c(r.cad, CADEIA[r.cad])}${c(r.rel, RELACAO[r.rel])}</tr></tbody></table></div>`;
}
function htmlFec(p, ro) {
  const r = resumoDoPlano(p), f = p.fechamento, U = urs(p), conf = conferencia(p);
  const porPr = r.reg.map(c => { const x = r.porPratica[c]; return `<tr><td>${esc(rotPratica(c))}</td><td class="num">${x.n}</td><td class="num">${x.ED}</td><td class="num">${x["NI-EP"]}</td><td class="num">${x["NI-IC"]}</td><td class="num">${x.NI}</td><td class="num">${x.SA}</td><td><b>${esc(x.conc || "—")}</b></td></tr>`; }).join("");
  const h = r.habs;
  return `<div class="fec">
    <div class="ficha"><h2>O que este plano registra</h2><p class="dica">Calculado das respostas. Nada aqui é digitado.</p>
      <div class="bloco"><h3>Quadro 6</h3>${htmlQuadro6(r, codigoDe(p))}
        <p class="dica">${r.conc ? `Concepção: ${esc(rotConc(r.conc))}. ` : ""}${r.cad ? `${CADEIA[r.cad]}. ` : ""}${r.rel ? `${RELACAO[r.rel]}${r.coerente ? ", com tradução curricular coerente em perspectiva distinta da do CBTC" : ""}.` : ""}</p></div>
      <div class="bloco"><h3>Concepção por prática</h3>${r.reg.length ? `<div class="rol"><table class="t"><thead><tr><th>Prática</th><th class="num">UR</th><th class="num">ED</th><th class="num">NI-EP</th><th class="num">NI-IC</th><th class="num">NI</th><th class="num">SA</th><th>Código</th></tr></thead><tbody>${porPr}</tbody></table></div>
        <p class="dica">Pares unidade de registro–prática não interacionistas no plano: NI-EP ${r.pares["NI-EP"]}, NI-IC ${r.pares["NI-IC"]}, NI ${r.pares.NI}.</p>` : `<p class="muted">Ainda não há unidades de registro.</p>`}</div>
      <div class="bloco"><h3>Habilidades</h3><p>${pl(h.n, "habilidade", "habilidades")}: ${h.no_plano} com código no plano, ${h.pela_redacao} atribuída(s) pela redação, ${h.sem_codigo} sem código. ${h.previstas} prevista(s) para o ano. ${h.no_cbtc} consta(m) no CBTC.</p>
        <p class="dica">Por prática: ${PRA.filter(c => h.por_pratica[c]).map(c => `${c} ${h.por_pratica[c]}`).join(", ") || "—"}. Campos prescritos: ${CAMPOS_ATUACAO.filter(([c]) => h.por_campo[c]).map(([c, n]) => `${n.toLowerCase()} ${h.por_campo[c]}`).join(", ") || "—"}.</p></div>
      <div class="bloco"><h3>Campos de atuação planejados</h3><p>${CAMPOS_TEXTO.filter(([c]) => r.camposPlan[c]).map(([c, n]) => `${n} ${r.camposPlan[c]}`).join(", ") || `<span class="muted">nenhum texto registrado</span>`}</p></div>
      <div class="bloco"><h3>Segmentos</h3><p>${pl(r.nSeg, "segmento", "segmentos")}: ${pl(r.totUR, "unidade de registro", "unidades de registro")}, ${r.semPratica} sem prática de linguagem${r.retomadas ? `, ${r.retomadas} retomada(s) de plano anterior` : ""}. ${pl(r.duvidas, "trecho com dúvida", "trechos com dúvida")}.</p></div>
    </div>
    <div class="pilha">
      <div class="ficha pilha"><h2>Descrição do registro por prática</h2><p class="dica">Vai para a coluna “Descrição do registro” do Quadro 7.</p>
        ${PRATICAS.filter(x => r.reg.includes(x.c)).map(x => `<div class="campo"><label for="desc${x.c}">${esc(x.n)}</label><textarea id="desc${x.c}" rows="2" data-desc="${x.c}" placeholder="${{ LE: "Gênero selecionado e finalidade da atividade", PT: "Proposta de escrita, gênero, interlocutor e finalidade", OR: "Atividades de fala e escuta (debates, seminários, exposições)", AL: "Conteúdos gramaticais, recursos expressivos e fenômenos trabalhados" }[x.c]}"${ro ? " disabled" : ""}>${esc(f.descricao[x.c] || "")}</textarea></div>`).join("") || `<p class="muted">Aparece quando houver unidades de registro.</p>`}</div>
      <div class="ficha pilha"><h2>O que só você pode dizer</h2>
        <div class="campo"><label for="rep">Unidade de registro mais representativa</label>
          <select id="rep" class="inp"${ro ? " disabled" : ""}><option value="">Escolha uma unidade de registro</option>${U.map((t, i) => `<option value="${esc(t.k)}"${f.ur_representativa === t.k ? " selected" : ""}>UR ${i + 1}. ${esc(t.literal.slice(0, 80))}${t.literal.length > 80 ? "…" : ""}</option>`).join("")}</select></div>
        <div class="campo"><label for="sint">Síntese em uma frase</label><textarea id="sint" rows="3" data-ff="sintese" placeholder="O que este plano, no conjunto, revela"${ro ? " disabled" : ""}>${esc(f.sintese)}</textarea></div>
        <div class="campo"><label for="obsg">Observações</label><textarea id="obsg" rows="2" data-ff="observacoes" placeholder="Formato do plano, campos extras, o que chamou a atenção"${ro ? " disabled" : ""}>${esc(f.observacoes)}</textarea></div>
      </div>
      <div class="ficha pilha"><h2>${ro ? "Registro" : "Finalizar"}</h2>
        ${ro ? "" : `<ul class="conf" id="conf">${htmlConf(conf)}</ul>
          <div class="linha"><button class="btn pri" id="b-finalizar" data-act="finalizar"${conf.every(c => c.ok) ? "" : " disabled"}>Finalizar plano</button><span class="dica" id="dicaFin">${conf.every(c => c.ok) ? "O plano recebe um número de registro e fica travado." : "Complete os itens marcados para liberar."}</span></div>`}
        <details class="ajuda" data-id="json"${ABERTOS.has("json") ? " open" : ""}><summary>Ver o JSON do registro</summary><pre class="json" id="previa"></pre></details>
      </div>
    </div>
  </div>`;
}
function htmlConf(conf) {
  return conf.map(c => `<li><span class="s ${c.ok ? "sim" : "nao"}">${c.ok ? "✓" : "✗"}</span><span>${esc(c.t)}${c.ok || c.passo === "fec" ? "" : ` <button class="btn leve p" data-act="passo" data-v="${c.passo}">resolver</button>`}</span></li>`).join("");
}
function pintarConf() {
  const p = atual(), el = $("#conf"); if (!p || !el) return;
  const conf = conferencia(p), pronto = conf.every(c => c.ok);
  el.innerHTML = htmlConf(conf);
  const b = $("#b-finalizar"); if (b) b.disabled = !pronto;
  const d = $("#dicaFin"); if (d) d.textContent = pronto ? "O plano recebe um número de registro e fica travado." : "Complete os itens marcados para liberar.";
  const pr = $("#previa"); if (pr && ABERTOS.has("json")) pr.textContent = JSON.stringify(registroDe(p), null, 2);
}
