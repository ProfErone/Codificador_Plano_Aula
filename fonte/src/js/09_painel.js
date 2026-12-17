/* ---------- desenho: painel (Quadros 6 e 7 do corpus) ----------
   Entram só os planos do corpus finalizados. Sem eles, o painel mostra os planos de calibração, ou o exemplo. */
function dadosDoPainel() {
  let ps = finalizadosCorpus(), fonte = "corpus";
  if (!ps.length) { ps = finalizados(); fonte = "calibracao"; }
  if (!ps.length) { const d = todos().find(p => p.demo && p.trechos.length); if (d) { ps = [d]; fonte = "exemplo"; } }
  return { fonte, ps: [...ps].sort((a, b) => ordenaCodigo(codigoDe(a), codigoDe(b))).map(p => ({ p, r: resumoDoPlano(p) })) };
}
function distrib(lista, rot) {
  const n = {}; lista.filter(Boolean).forEach(v => { n[v] = (n[v] || 0) + 1; });
  const tot = lista.length;
  return Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<span class="dist" title="${esc(rot ? rot(k) : k)}"><b>${esc(k)}</b> ${v} <small>(${pct(v, tot)}%)</small></span>`).join(" ") || "—";
}
function htmlPainel() {
  const D = dadosDoPainel(), L = D.ps;
  if (!L.length) return `<div class="coluna"><div class="titulo-vista"><h1>Painel</h1><p>Os Quadros 6 e 7 aparecem aqui quando houver planos finalizados.</p></div></div>`;
  const soma = k => L.reduce((a, x) => a + x.r.freq[k], 0), totUR = L.reduce((a, x) => a + x.r.totUR, 0);
  const linhas = L.map(({ p, r }) => `<tr><td class="cod"><button class="btn leve p" data-act="abrir" data-k="${p.key}">${esc(codigoDe(p))}</button></td>${PRA.map(k => `<td class="num">${r.freq[k]}</td>`).join("")}<td class="num"><b>${r.totUR}</b></td>
    <td title="${esc(rotArtic(r.artic))}">${esc(r.artic || "—")}</td><td title="${esc(rotConhec(r.conhec))}">${esc(r.conhec || "—")}</td><td title="${esc(rotConc(r.conc))}">${esc(r.conc || "—")}</td><td title="${esc(CADEIA[r.cad] || "")}">${esc(r.cad || "—")}</td><td title="${esc(RELACAO[r.rel] || "")}">${esc(r.rel || "—")}</td></tr>`).join("");
  const sel = S.q7 && L.find(x => x.p.key === S.q7) ? S.q7 : L[0].p.key, X = L.find(x => x.p.key === sel);
  return `<div class="coluna">
    <div class="titulo-vista"><h1>Painel</h1>
      <p>${D.fonte === "corpus" ? `${L.length} de ${APP.total} planos do corpus finalizados.` : D.fonte === "calibracao" ? "Ainda não há planos do corpus finalizados: o painel mostra os planos de calibração." : "Ilustração com o plano de exemplo."} As colunas de práticas contam unidades de registro e não somam o total: uma unidade pode ter duas práticas.</p></div>
    <figure class="fig"><figcaption><h2>Quadro 6 · Matriz quantitativa</h2><p>Frequência das práticas de linguagem e distribuição dos códigos por plano. Os valores indicam ocorrência e distribuição, não importância.</p></figcaption>
      <div class="rol"><table class="t q6"><thead><tr><th>Plano</th><th class="num">Leitura/ escuta</th><th class="num">Produção textual</th><th class="num">Oralidade</th><th class="num">Análise ling./ semiótica</th><th class="num">Total de UR</th><th>Articulação</th><th>Conhec. ling.</th><th>Concepção</th><th>Cadeia</th><th>Relação com o CBTC</th></tr></thead>
      <tbody>${linhas}</tbody>
      <tfoot><tr><th>Total (n)</th>${PRA.map(k => `<td class="num">${soma(k)}</td>`).join("")}<td class="num"><b>${totUR}</b></td>
        <td>${distrib(L.map(x => x.r.artic), rotArtic)}</td><td>${distrib(L.map(x => x.r.conhec), rotConhec)}</td><td>${distrib(L.map(x => x.r.conc), rotConc)}</td><td>${distrib(L.map(x => x.r.cad), k => CADEIA[k])}</td><td>${distrib(L.map(x => x.r.rel), k => RELACAO[k])}</td></tr>
      <tr><th>%</th>${PRA.map(k => `<td class="num">${pctTxt(soma(k), totUR)}</td>`).join("")}<td class="num">100%</td><td colspan="5"></td></tr></tfoot></table></div>
      <p class="dica">Na linha %, colunas de práticas: a parte das unidades de registro em que a prática aparece. Colunas de códigos: a parte dos planos, entre parênteses na linha Total.</p>
      <p class="dica">Legenda: I integrada; PI parcialmente integrada; FR fragmentada; NA não se aplica; Art articulados; Aut autônomos; NR análise linguística não registrada; ED enunciativo-discursiva; NI-EP não interacionista, expressão do pensamento; NI-IC não interacionista, instrumento de comunicação; NI não interacionista, sem subcategoria; M mista; SA sem elementos para atribuir; CF cadeia fechada; CP parcialmente fechada; CR rompida; NVER cadeia não verificável (objeto ou conteúdo não registrado no plano); A aproximação; AP aproximação parcial; D distanciamento; T tensão; SR sem relação calculável.</p></figure>
    <figure class="fig"><figcaption><h2>Quadro 7 · Matriz qualitativa</h2><p>Por prática, a descrição do registro, a forma de articulação, os indícios observados e o código.</p></figcaption>
      <div class="chips">${L.map(({ p }) => chip({ act: "q7", v: p.key, on: p.key === sel, html: esc(codigoDe(p)) })).join("")}</div>
      ${htmlQuadro7(X.p, X.r)}</figure>
  </div>`;
}
function htmlQuadro7(p, r) {
  const seg = urs(p);
  return `<div class="rol"><table class="t q7"><thead><tr><th>Prática</th><th>Descrição do registro</th><th>Forma de articulação</th><th>Indícios enunciativo-discursivos</th><th>Indícios não interacionistas</th><th>Código</th></tr></thead><tbody>
    ${PRATICAS.map(x => {
      if (!r.freq[x.c]) return `<tr><td>${esc(x.n)}</td><td class="muted" colspan="5">não registrada</td></tr>`;
      const ind = seg.filter(t => t.praticas.includes(x.c)).flatMap(t => t.indicios);
      const ed = [...new Set(ind.filter(i => INDICIOS[x.c].ED.includes(i)))], ni = [...new Set(ind.filter(i => INDICIOS[x.c].NI.includes(i)))];
      return `<tr><td>${esc(x.n)}</td><td>${esc(p.fechamento.descricao[x.c] || "—")}</td><td>${esc(rotArtic(r.artic))}</td><td>${esc(ed.join("; ") || "—")}</td><td>${esc(ni.join("; ") || "—")}</td><td><b>${esc(r.porPratica[x.c].conc || "—")}</b></td></tr>`;
    }).join("")}</tbody></table></div>`;
}

/* ---------- desenho: tabela de referência (consulta) ---------- */
function htmlReferencia() {
  const q = normal(S.ref.q), aba = S.ref.aba;
  const B = BNCC.filter(x => !q || normal([x.c, x.objeto, rotCampo(x.campo), x.cbtc].join(" ")).includes(q));
  const C = CBTC.filter(x => !q || normal([x.id, x.c, x.hab, x.obj, x.cont].join(" ")).includes(q));
  return `<div class="coluna">
    <div class="titulo-vista"><h1>Tabela de referência</h1>
      <p>BNCC (185 habilidades de Língua Portuguesa, 6º ao 9º ano) e CBTC (72 habilidades dos Quadros 3 e 4, com texto integral). Só para consulta: o Codificador não sugere códigos.</p></div>
    <div class="linha"><div class="chips">${chip({ act: "ref-aba", v: "BNCC", on: aba === "BNCC", html: `BNCC (${B.length})` })}${chip({ act: "ref-aba", v: "CBTC", on: aba === "CBTC", html: `CBTC (${C.length})` })}</div>
      <input id="refq" class="inp" style="max-width:420px" placeholder="Procurar por código, objeto ou trecho da habilidade" value="${esc(S.ref.q)}"></div>
    <div class="ficha"><div class="rol">${aba === "BNCC"
      ? `<table class="t"><thead><tr><th>Código</th><th>Campo de atuação</th><th>Prática</th><th>Objeto de conhecimento</th><th>Anos</th><th>No CBTC</th></tr></thead><tbody>${B.map(x => `<tr><td class="cod">${x.c}</td><td>${esc(rotCampo(x.campo))}</td><td>${esc(rotPratica(x.pratica))}</td><td>${esc(x.objeto)}</td><td>${esc(x.anos)}</td><td>${esc(x.cbtc || "—")}</td></tr>`).join("")}</tbody></table>`
      : `<table class="t"><thead><tr><th>ID</th><th>BNCC</th><th>Habilidade</th><th>Objetos</th><th>Conteúdos</th><th>Pág.</th></tr></thead><tbody>${C.map(x => `<tr><td class="cod">${x.id}</td><td class="cod">${x.c}</td><td>${esc(x.hab)}</td><td>${esc(x.obj)}</td><td class="peq">${esc(x.cont)}</td><td>${esc(x.pag)}</td></tr>`).join("")}</tbody></table>`}</div>
      <p class="dica">Fontes: BNCC (MEC, versão final); CBTC (SED/SC, 2019), Apêndice A, Quadros 3 e 4. A prática e o objeto da BNCC das habilidades fora do CBTC foram lidos do PDF e devem ser conferidos se aparecerem no corpus.</p></div>
  </div>`;
}

/* ---------- desenho: método ---------- */
function htmlMetodo() {
  const perg = [
    ["Por habilidade", "Prática de linguagem, campo de atuação prescrito, prevista para o ano", "Três escolhas; o código vem do plano, é atribuído pela redação ou não existe. Consta no CBTC é calculado."],
    ["1. Práticas", "Que práticas este segmento mobiliza? (LE, PT, OR, AL)", "Várias marcas; ou “segmento sem prática de linguagem”, que fica registrado e não é contado."],
    ["2. Concepção", "Que concepção orienta esta prática nesta unidade de registro?", "Uma escolha por prática: ED, NI-EP, NI-IC, NI, SA. A mista é calculada."],
    ["3. Conhecimentos linguísticos", "Articulados ou autônomos?", "Só com análise linguística; registra origem e vínculo."],
    ["4. Indícios e dúvida", "Indícios do Quadro 7, dúvida, retomada", "Opcionais, menos a nota da dúvida, que é obrigatória."],
    ["Do plano", "Textos de referência e campo; articulação; vínculos por habilidade; desempates", "A articulação é escolha da codificadora; os vínculos dão a cadeia."],
    ["Fechamento", "Descrição do registro por prática, UR representativa, síntese", "A descrição vai para o Quadro 7."]
  ];
  return `<div class="coluna leitura">
    <div class="titulo-vista"><h1>Método</h1><p>${esc(APP.projeto)}. ${esc(APP.livro)}. Unidade de registro: cada segmento do caminho metodológico que mobiliza ao menos uma prática de linguagem; unidade de contexto: o plano (Bardin, 2016).</p></div>
    <section><h2>Perguntas</h2><div class="perg"><div><span>Onde</span><span>Pergunta</span><span>Como se responde</span></div>
      ${perg.map(x => `<div><h3>${esc(x[0])}</h3><span>${esc(x[1])}</span><span class="muted">${esc(x[2])}</span></div>`).join("")}</div></section>
    <section><h2>Regras de cálculo</h2><table class="t calc"><tbody>${Object.entries(REGRAS).map(([k, v]) => `<tr><td>${esc(k.replace(/_/g, " "))}</td><td>${esc(v)}</td></tr>`).join("")}</tbody></table></section>
    <section><h2>Leis de integridade</h2><ol class="leis">
      <li><b>Trecho literal</b><span>Cada trecho é recortado do texto pela seleção. Trechos não se sobrepõem.</span></li>
      <li><b>Finalizado é imutável</b><span>Corrigir é criar nova versão, com novo número; a anterior vai para o histórico.</span></li>
      <li><b>Nada por cima</b><span>Um código, um plano ativo; um número de registro, um só registro, inclusive ao reunir dados de dois navegadores.</span></li>
      <li><b>Selo</b><span>Cada registro é selado com SHA-256 do JSON compacto, sem o campo integridade. A importação recusa registro alterado.</span></li>
      <li><b>Calculado não se digita</b><span>Frequências, concepção da prática e do plano, articulação de plano com uma só prática, cadeia, relação com o CBTC e presença no CBTC são calculados.</span></li></ol></section>
    <section><h2>Códigos do plano</h2><p>Corpus: P01-2026/1 a P06-2026/2 (Tabela 1: Poema, Conto, Fábula, Notícia, Artigo e Entrevista). Calibração: CAL01 a CAL99, planos fictícios que recebem número de registro mas não entram nas tabelas do corpus.</p></section>
    <section><h2>Exemplo</h2><p>O plano de exemplo é fictício e já vem codificado. Serve de treino e de teste do cálculo.</p><div><button class="btn" data-act="exemplo">Abrir o plano de exemplo</button></div></section>
    <section><h2>Referências</h2><ul class="refs">${REFERENCIAS.map(r => `<li>${esc(r)}</li>`).join("")}</ul></section>
  </div>`;
}
