/* ---------- estado ---------- */
const S = {
  meta: { contador: 0, modelo: APP.modelo },
  P: {},
  pronto: false,
  vista: "planos", sel: null, passo: "doc", ex: null, filtro: "", editTexto: false, selPend: null,
  salvoEm: null, ref: { q: "", aba: "BNCC" }
};

const todos = () => Object.values(S.P).filter(p => !p.excluido);
const reais = () => todos().filter(p => !p.demo && p.status !== "substituido");
const doCorpus = () => reais().filter(p => !ehCalibracao(codigoDe(p)));
const finalizados = () => reais().filter(p => p.status === "finalizado");
const finalizadosCorpus = () => finalizados().filter(p => !ehCalibracao(codigoDe(p)));
const atual = () => { const p = S.P[S.sel]; return p && !p.excluido ? p : null; };
const editavel = p => !!p && p.status === "rascunho";
const ordenados = p => [...p.trechos].sort((a, b) => a.inicio - b.inicio || a.fim - b.fim);
const doTipo = (p, t) => ordenados(p).filter(x => x.tipo === t);
const maiorNumero = () => Object.values(S.P).reduce((m, p) => { const x = /^REG-(\d+)$/.exec(p.id_registro || ""); return x ? Math.max(m, +x[1]) : m; }, 0);

const codigoDe = p => String((p && p.identificacao && p.identificacao.codigo) || "").toUpperCase();
const selosDe = o => o ? [o.integridade && o.integridade.resumo, o.origem && o.origem.integridade].filter(Boolean) : [];
const mesmoRegistro = (a, b) => { const s = selosDe(b); return selosDe(a).some(x => s.includes(x)); };
const outroAtivoComCodigo = p => todos().find(x => x.key !== p.key && !x.demo === !p.demo && x.status !== "substituido" && codigoDe(x) === codigoDe(p) && !(p.substitui && x.id_registro === p.substitui));

function novoPlano(codigo, demo = false) {
  return {
    key: uid(), modelo: APP.modelo, status: "rascunho", demo, versao: 1, id_registro: null, substitui: null,
    identificacao: { codigo, ano_calibracao: "", data_inicio: "", data_fim: "", n_aulas: "", anonimizado: false },
    texto_plano: "", trechos: [],
    plano: { textos: [], articulacao: "", desempate: "", conhec_desempate: "", vinculos: {}, nao_registrado: { O: false, C: false } },
    fechamento: { descricao: { LE: "", PT: "", OR: "", AL: "" }, ur_representativa: "", sintese: "", observacoes: "" },
    criado_em: agora(), atualizado_em: agora(), finalizado_em: null
  };
}
function novoTrecho(tipo, inicio, fim, texto) {
  return {
    k: uid(), tipo, inicio, fim, literal: texto, ancora_ok: true,
    codigo_bncc: "", origem_codigo: "", pratica: "", campo: "", prevista: "",
    sem_pratica: false, praticas: [], concepcao: {}, conhec: "", indicios: [], retomada: false,
    duvida: false, observacoes: ""
  };
}
const novoTexto = () => ({ k: uid(), nome: "", campo: "" });
function codigoEmUso(cod, excetoChave) {
  const c = String(cod).trim().toUpperCase();
  return todos().find(p => p.key !== excetoChave && p.status !== "substituido" && codigoDe(p) === c);
}

/* ---------- identificação calculada ---------- */
function identCalculada(p) {
  const id = p.identificacao, d = dadosDoCodigo(id.codigo, id.ano_calibracao);
  let dias = null;
  if (id.data_inicio && id.data_fim) { const a = Date.parse(id.data_inicio), b = Date.parse(id.data_fim); if (!isNaN(a) && !isNaN(b) && b >= a) dias = Math.round((b - a) / 864e5) + 1; }
  return { ...d, dias, mensal: dias === null ? null : dias >= 28 && dias <= 31 };
}

/* ---------- referência (consulta) ---------- */
const refBNCC = c => BNCC.find(x => x.c === c) || null;
const refCBTC = id => CBTC.find(x => x.id === id) || null;
const constaNoCBTC = c => !!(refBNCC(c) && refBNCC(c).cbtc);
const anosDoCodigo = c => { const m = /^EF(\d)(\d)LP/.exec(c || ""); if (!m) return []; const a = +m[1], b = +m[2]; return a === 6 && b === 9 ? ["6", "7", "8", "9"] : a === 0 ? [String(b)] : [String(a), String(b)]; };

/* ---------- unidades de registro ---------- */
const ehUR = t => t.tipo === "S" && !t.sem_pratica && t.praticas.length > 0;
const urs = p => doTipo(p, "S").filter(ehUR);
function rotuloDe(p, t) {
  if (t.tipo === "S") {
    if (ehUR(t)) return "UR " + (urs(p).indexOf(t) + 1);
    if (t.sem_pratica) return "Segmento sem prática";
    return "Segmento " + (doTipo(p, "S").indexOf(t) + 1);
  }
  return t.tipo + (doTipo(p, t.tipo).indexOf(t) + 1);
}

/* ---------- regras de cálculo (livro de códigos, regras 1 a 12) ---------- */
function subcatDe(cont) {
  const tot = (cont["NI-EP"] || 0) + (cont["NI-IC"] || 0) + (cont["NI"] || 0);
  if (!tot) return "NI";
  if ((cont["NI-EP"] || 0) * 2 > tot) return "NI-EP";
  if ((cont["NI-IC"] || 0) * 2 > tot) return "NI-IC";
  return "NI";
}
function vinculoDoPlano(estados) {
  const val = estados.filter(x => x && x !== "NVER");
  if (!val.length) return estados.some(x => x === "NVER") && estados.every(Boolean) ? "NVER" : "";
  if (estados.some(x => !x)) return "";
  const n = { V: 0, PV: 0, NV: 0 }; val.forEach(x => n[x]++);
  const max = Math.max(n.V, n.PV, n.NV);
  return ["NV", "PV", "V"].find(x => n[x] === max);          // no empate, o pior
}
/* Objeto ou conteúdo não registrado no plano (marca da codificadora, só com o grupo vazio):
   os vínculos que dependem dele ficam não verificáveis. É cálculo, não sugestão. */
const naoRegistrado = p => { const n = (p.plano && p.plano.nao_registrado) || {}; return { O: !!n.O && !doTipo(p, "O").length, C: !!n.C && !doTipo(p, "C").length }; };
function vinculosForcados(p) {
  const n = naoRegistrado(p), f = {};
  if (n.O) { f.v1 = "objeto não registrado"; f.v2 = "objeto não registrado"; }
  if (n.C) { f.v2 = n.O ? "objeto e conteúdo não registrados" : "conteúdo não registrado"; f.v3 = "conteúdo não registrado"; }
  return f;
}
function vinculosDe(p, h) {
  const v = { ...(p.plano.vinculos[h.k] || {}) };
  for (const c of Object.keys(vinculosForcados(p))) { v[c] = "NVER"; v[c + "j"] = ""; }
  return v;
}
function cadeiaDe(v) {
  const vals = [v.v1, v.v2, v.v3];
  if (vals.some(x => !x)) return "";
  const usa = vals.filter(x => x !== "NVER");
  if (usa.length < 2) return "NVER";
  if (usa.every(x => x === "V")) return "CF";
  if (usa.filter(x => x === "NV").length >= 2) return "CR";
  return "CP";
}
function relacaoDe(conc, cad) {
  if (!conc || !cad) return "";
  if (cad === "NVER") return "SR";
  if (conc === "ED") return cad === "CF" ? "A" : cad === "CP" ? "AP" : "T";
  if (NAO_INTER.includes(conc)) return "D";
  if (conc === "M") return "T";
  return "SR";
}

/* Tudo o que se calcula de um plano. Nada aqui é digitado. */
function resumoDoPlano(p) {
  const ic = identCalculada(p), seg = doTipo(p, "S"), U = seg.filter(ehUR), H = doTipo(p, "H");
  const freq = {}, porPratica = {}, pares = { "NI-EP": 0, "NI-IC": 0, "NI": 0 };
  PRA.forEach(c => { freq[c] = 0; porPratica[c] = { n: 0, ED: 0, "NI-EP": 0, "NI-IC": 0, NI: 0, SA: 0, falta: 0, conc: "" }; });
  for (const t of U) for (const c of t.praticas) {
    freq[c]++; const x = porPratica[c]; x.n++;
    const v = t.concepcao[c]; if (v && v in x) x[v]++; else x.falta++;
    if (NAO_INTER.includes(v)) pares[v]++;
  }
  for (const c of PRA) {
    const x = porPratica[c]; if (!x.n) continue;
    const ed = x.ED, ni = x["NI-EP"] + x["NI-IC"] + x.NI;
    x.conc = x.falta ? "" : ed + ni === 0 ? "SA" : ed > ni ? "ED" : ni > ed ? subcatDe(x) : "M";
  }
  const reg = PRA.filter(c => freq[c] > 0);
  const pend = reg.some(c => !porPratica[c].conc);
  const nED = reg.filter(c => porPratica[c].conc === "ED").length, nNI = reg.filter(c => NAO_INTER.includes(porPratica[c].conc)).length;
  let empate = false, conc = "";
  if (reg.length && !pend) {
    if (nED > nNI) conc = "ED";
    else if (nNI > nED) conc = subcatDe(pares);
    else if (nED > 0) { empate = true; const d = p.plano.desempate; conc = d === "ED" ? "ED" : d === "NI" ? subcatDe(pares) : d === "M" ? "M" : ""; }
    else conc = reg.some(c => porPratica[c].conc === "M") ? "M" : "SA";
  }
  const artic = reg.length === 0 ? "" : reg.length < 2 ? "NA" : p.plano.articulacao;
  const al = U.filter(t => t.praticas.includes("AL")), nArt = al.filter(t => t.conhec === "Art").length, nAut = al.filter(t => t.conhec === "Aut").length;
  let empateConhec = false, conhec = "";
  if (!al.length) conhec = "NR";
  else if (nArt + nAut === al.length) { if (nArt > nAut) conhec = "Art"; else if (nAut > nArt) conhec = "Aut"; else { empateConhec = true; conhec = p.plano.conhec_desempate || ""; } }
  const vh = H.map(h => ({ h, v: vinculosDe(p, h) }));
  const vPlano = {}; VINCULOS.forEach(v => { vPlano[v.c] = H.length ? vinculoDoPlano(vh.map(x => x.v[v.c] || "")) : ""; });
  const cad = cadeiaDe(vPlano), rel = relacaoDe(conc, cad);
  const habs = {
    n: H.length, no_plano: H.filter(h => h.origem_codigo === "plano").length, pela_redacao: H.filter(h => h.origem_codigo === "redacao").length, sem_codigo: H.filter(h => h.origem_codigo === "sem").length,
    previstas: H.filter(h => h.prevista === "sim").length, nao_previstas: H.filter(h => h.prevista === "nao").length,
    no_cbtc: H.filter(h => h.codigo_bncc && constaNoCBTC(h.codigo_bncc)).length,
    por_pratica: Object.fromEntries(PRA.map(c => [c, H.filter(h => h.pratica === c).length])),
    por_campo: Object.fromEntries(CAMPOS_ATUACAO.map(([c]) => [c, H.filter(h => h.campo === c).length]))
  };
  const camposPlan = {}; CAMPOS_TEXTO.forEach(([c]) => { camposPlan[c] = p.plano.textos.filter(t => t.campo === c).length; });
  const totPal = palavras(p.texto_plano), palTr = p.trechos.reduce((a, t) => a + palavras(t.literal), 0);
  return {
    ic, freq, porPratica, reg, pares, conc, empate, artic, conhec, empateConhec, nArt, nAut, vPlano, cad, rel,
    coerente: NAO_INTER.includes(conc) && cad === "CF",
    totUR: U.length, semPratica: seg.filter(t => t.sem_pratica).length, nSeg: seg.length,
    retomadas: U.filter(t => t.retomada).length, duvidas: p.trechos.filter(t => t.duvida).length,
    habs, camposPlan, totPal, cobertura: totPal ? Math.min(1, palTr / totPal) : 0,
    nH: H.length, nO: doTipo(p, "O").length, nC: doTipo(p, "C").length, naoReg: naoRegistrado(p)
  };
}

/* ---------- alertas ---------- */
/* Por trecho: [tipo, mensagem]; e = pendência que impede finalizar, w = atenção, i = informação */
function alertasDe(p, t) {
  const A = [], id = identCalculada(p);
  if (!t.ancora_ok) A.push(["e", "Trecho não localizado no texto do plano, que foi alterado. Selecione o trecho de novo e use Ajustar, ou exclua o trecho."]);
  if (t.tipo === "H") {
    if (!t.origem_codigo) A.push(["e", "Falta dizer de onde vem o código: do plano, atribuído pela redação ou sem código."]);
    else if (t.origem_codigo !== "sem" && !t.codigo_bncc) A.push(["e", "Falta escolher o código da BNCC."]);
    if (!t.pratica) A.push(["e", "Falta a prática de linguagem da habilidade."]);
    if (!t.campo) A.push(["e", "Falta o campo de atuação prescrito."]);
    if (!t.prevista) A.push(["e", "Falta dizer se a habilidade está prevista para o ano do plano."]);
    const r = t.codigo_bncc ? refBNCC(t.codigo_bncc) : null;
    if (r && t.prevista && t.prevista !== "sem" && id.ano) {
      const prev = anosDoCodigo(t.codigo_bncc).includes(id.ano) ? "sim" : "nao";
      if (prev !== t.prevista) A.push(["w", `A tabela de referência dá a ${t.codigo_bncc} para ${r.anos}; o plano é do ${id.ano}º ano. Confira a previsão.`]);
    }
    if (t.origem_codigo === "sem" && t.prevista && t.prevista !== "sem") A.push(["w", "Habilidade sem código com previsão sim ou não: confira."]);
    if (r && t.campo === "DECL" && r.campo) A.push(["w", `Campo declarado pelo professor; na tabela de referência, a ${t.codigo_bncc} é do campo ${rotCampo(r.campo).toLowerCase()}. Confira.`]);
  }
  if (t.tipo === "S") {
    if (!t.sem_pratica && !t.praticas.length) A.push(["e", "Marque ao menos uma prática, ou marque o segmento como sem prática de linguagem."]);
    for (const c of t.praticas) if (!t.concepcao[c]) A.push(["e", `Falta a concepção da ${rotPratica(c).toLowerCase()}.`]);
    if (t.praticas.includes("AL") && !t.conhec) A.push(["e", "Falta dizer se os conhecimentos linguísticos são articulados ou autônomos."]);
    if (t.praticas.some(c => t.concepcao[c] === "SA") && !t.observacoes.trim()) A.push(["w", "“Sem elementos para atribuir” pede uma nota que explique."]);
    if (t.praticas.includes("AL") && t.concepcao.AL === "ED" && t.conhec === "Aut") A.push(["w", "Análise linguística enunciativo-discursiva com conhecimentos autônomos: confira."]);
    const n = palavras(t.literal); if (n > LIMITE_PALAVRAS_UR) A.push(["i", `Segmento com ${n} palavras: veja se há mais de uma ação.`]);
  }
  if (t.duvida && !t.observacoes.trim()) A.push(["w", "Marcado como dúvida sem explicação nas notas."]);
  return A;
}
/* Do plano inteiro */
function alertasDoPlano(p) {
  const A = [], r = resumoDoPlano(p);
  p.plano.textos.forEach((t, i) => { if (!t.nome.trim()) A.push(["e", `Texto ${i + 1}: falta o nome ou gênero.`]); if (!t.campo) A.push(["e", `Texto ${i + 1}: falta o campo de atuação.`]); });
  if (r.reg.length >= 2 && !p.plano.articulacao) A.push(["e", "Falta escolher a articulação entre as práticas."]);
  if (r.empate && !p.plano.desempate) A.push(["e", "Empate na concepção do plano: responda qual lógica organiza o caminho."]);
  if (r.empateConhec && !p.plano.conhec_desempate) A.push(["e", "Empate entre conhecimentos articulados e autônomos: escolha o do plano."]);
  for (const h of doTipo(p, "H")) {
    const v = vinculosDe(p, h), nome = rotuloDe(p, h), forc = vinculosForcados(p);
    VINCULOS.forEach(x => {
      if (forc[x.c]) return;
      if (!v[x.c]) A.push(["e", `${nome}: falta o estado do vínculo ${x.n.toLowerCase()}.`]);
      else if ((v[x.c] === "PV" || v[x.c] === "NV") && !(v[x.c + "j"] || "").trim()) A.push(["w", `${nome}: vínculo ${x.n.toLowerCase()} ${rotEstado(v[x.c]).toLowerCase()} sem justificativa.`]);
    });
  }
  if (r.naoReg.O || r.naoReg.C) {
    const q = r.naoReg.O && r.naoReg.C ? "Objeto e conteúdo não registrados" : r.naoReg.O ? "Objeto não registrado" : "Conteúdo não registrado";
    const ns = Object.keys(vinculosForcados(p)).map(c => c.slice(1)), lista = ns.length > 1 ? ns.slice(0, -1).join(", ") + " e " + ns[ns.length - 1] : ns[0];
    A.push(["i", `${q} no plano: vínculo${ns.length > 1 ? "s" : ""} ${lista} não verificáve${ns.length > 1 ? "is" : "l"}.${r.cad === "NVER" ? " Cadeia não verificável." : ""}`]);
  }
  if (r.conc === "M") A.push(["w", "Concepção do plano mista: confirme que nenhuma lógica organiza o conjunto."]);
  if (r.reg.length === 1) A.push(["i", "Plano com uma só prática registrada."]);
  if (r.ic.mensal === false) A.push(["i", `Plano não mensal (${r.ic.dias} dias).`]);
  if (r.retomadas) A.push(["i", `${pl(r.retomadas, "unidade de registro retoma", "unidades de registro retomam")} plano anterior.`]);
  if (r.habs.nao_previstas) A.push(["i", `${pl(r.habs.nao_previstas, "habilidade não prevista", "habilidades não previstas")} para o ano.`]);
  const fora = doTipo(p, "H").filter(h => h.codigo_bncc && !constaNoCBTC(h.codigo_bncc)).length;
  if (fora) A.push(["i", `${pl(fora, "habilidade não consta", "habilidades não constam")} no CBTC.`]);
  if (r.habs.sem_codigo) A.push(["i", `${pl(r.habs.sem_codigo, "habilidade sem código", "habilidades sem código")}.`]);
  return A;
}
const pendenciasDe = p => p.trechos.reduce((a, t) => a + alertasDe(p, t).filter(x => x[0] === "e").length, 0);
const pendenciasDoPlano = p => alertasDoPlano(p).filter(x => x[0] === "e").length;

/* O que precisa estar pronto para finalizar */
function conferencia(p) {
  const id = p.identificacao, f = p.fechamento, r = resumoDoPlano(p), pend = pendenciasDe(p), pendP = pendenciasDoPlano(p), ic = r.ic;
  const desc = r.reg.filter(c => !(f.descricao[c] || "").trim());
  return [
    { t: "Identificação completa (datas e número de aulas" + (ic.calibracao ? ", ano" : "") + ")", ok: !!(id.data_inicio && id.data_fim && ic.dias && String(id.n_aulas).trim() && (!ic.calibracao || id.ano_calibracao)), passo: "doc" },
    { t: "Texto do plano colado", ok: palavras(p.texto_plano) > 0, passo: "doc" },
    { t: "Texto anonimizado confirmado", ok: !!id.anonimizado, passo: "doc" },
    { t: "Habilidade, objeto e conteúdo selecionados (ou objeto e conteúdo marcados como não registrados)", ok: r.nH > 0 && (r.nO > 0 || r.naoReg.O) && (r.nC > 0 || r.naoReg.C), passo: "cod" },
    { t: "Pelo menos uma unidade de registro", ok: r.totUR > 0, passo: "cod" },
    { t: pend ? `Trechos sem pendências (${pl(pend, "pendência", "pendências")} agora)` : "Trechos sem pendências", ok: pend === 0, passo: "cod" },
    { t: pendP ? `Perguntas do plano respondidas (${pl(pendP, "pendência", "pendências")} agora)` : "Perguntas do plano respondidas", ok: pendP === 0, passo: "pla" },
    { t: desc.length ? `Descrição do registro por prática (falta: ${desc.map(rotPratica).join(", ").toLowerCase()})` : "Descrição do registro por prática", ok: !desc.length, passo: "fec" },
    { t: "Unidade de registro representativa escolhida", ok: urs(p).some(t => t.k === f.ur_representativa), passo: "fec" },
    { t: "Síntese em uma frase", ok: !!f.sintese.trim(), passo: "fec" }
  ];
}
const passoPronto = (p, passo) => conferencia(p).filter(c => c.passo === passo).every(c => c.ok);

/* ---------- registro (o JSON de um plano) ---------- */
const REGRAS = {
  unidade_de_registro: "Cada segmento do caminho metodológico em que uma prática de linguagem é mobilizada; segmento sem prática de linguagem fica registrado e não é contado.",
  concepcao_da_pratica: "Maioria entre os pares unidade de registro–prática: ED contra NI (NI-EP, NI-IC e NI juntas); SA fica fora; empate = mista (M); só SA = SA. Subcategoria: a que passa da metade entre os pares NI; sem maioria, NI.",
  concepcao_do_plano: "Maioria entre as práticas registradas (ED contra NI; M e SA não contam). Empate: a codificadora diz qual lógica organiza o caminho (ED, NI ou nenhuma = M). Subcategoria do plano: a que passa da metade entre todos os pares NI do plano.",
  articulacao: "Escolha da codificadora para o plano; não se aplica (NA) com uma só prática.",
  conhecimentos_linguisticos: "Maioria entre as unidades de registro com análise linguística (Art contra Aut); empate = escolha da codificadora; sem análise linguística = NR.",
  vinculos: "Por habilidade; em cada vínculo, o plano recebe o estado mais frequente e, no empate, o pior. Não verificável (NVER) fica fora. Objeto não registrado no plano: vínculos 1 e 2 = NVER; conteúdo não registrado: vínculos 2 e 3 = NVER (calculado).",
  cadeia: "Calculada com os vínculos verificáveis: CF = todos vinculados; CR = dois ou mais não vinculados; CP nos demais casos (inclusive um não vinculado e dois vinculados). Com menos de dois vínculos verificáveis, cadeia não verificável (NVER).",
  relacao_cbtc: "ED: CF = A, CP = AP, CR = T. NI (qualquer subcategoria) = D, com registro de coerência interna se CF. M = T. SA ou cadeia não verificável = sem relação calculável (SR).",
  mensal: "Plano mensal: de 28 a 31 dias corridos entre a data de início e a de fim, contando as duas."
};
function registroDe(p) {
  const r = resumoDoPlano(p), id = p.identificacao, f = p.fechamento, cod = codigoDe(p), ic = r.ic;
  const ids = {}; TIPOS.forEach(T => doTipo(p, T.c).forEach((t, i) => { ids[t.k] = `${cod}-${T.c}${zeros(i + 1)}`; }));
  const urN = {}; urs(p).forEach((t, i) => { urN[t.k] = "UR" + zeros(i + 1); });
  const idT = {}; p.plano.textos.forEach((t, i) => { idT[t.k] = "T" + zeros(i + 1); });
  const base = t => ({ id: ids[t.k], posicao: { inicio: t.inicio, fim: t.fim }, trecho_literal: t.literal });
  const rep = urs(p).find(t => t.k === f.ur_representativa);
  return {
    schema: APP.schema,
    instrumento: { nome: APP.nome, versao: APP.versao, livro_de_codigos: APP.livro, regras: REGRAS },
    id_registro: p.id_registro, versao: p.versao, substitui: p.substitui || null, status: p.status, exemplo: !!p.demo, calibracao: ic.calibracao,
    criado_em: p.criado_em, finalizado_em: p.finalizado_em,
    plano: {
      codigo: cod, escola: ic.escola, ano: ic.ano ? ic.ano + "º" : "", semestre: ic.semestre, ano_calibracao: id.ano_calibracao || "",
      data_inicio: id.data_inicio, data_fim: id.data_fim, duracao_dias: ic.dias, mensal: ic.mensal === null ? null : ic.mensal ? "Sim" : "Não",
      n_aulas: String(id.n_aulas || ""), extensao_palavras: r.totPal, texto_anonimizado_confirmado: !!id.anonimizado
    },
    habilidades: doTipo(p, "H").map(t => ({ ...base(t), codigo_bncc: t.codigo_bncc || "", origem_codigo: rotPar(ORIGEM_COD, t.origem_codigo), pratica: t.pratica, pratica_nome: rotPratica(t.pratica),
      campo_prescrito: rotCampo(t.campo), prevista_para_o_ano: rotPar(PREVISTA, t.prevista), consta_no_cbtc: t.codigo_bncc ? (constaNoCBTC(t.codigo_bncc) ? "Sim" : "Não") : "Sem código",
      id_cbtc: t.codigo_bncc && refBNCC(t.codigo_bncc) ? refBNCC(t.codigo_bncc).cbtc || "" : "", duvida: !!t.duvida, observacoes: t.observacoes })),
    objetos: doTipo(p, "O").map(t => ({ ...base(t), duvida: !!t.duvida, observacoes: t.observacoes })),
    conteudos: doTipo(p, "C").map(t => ({ ...base(t), duvida: !!t.duvida, observacoes: t.observacoes })),
    segmentos: doTipo(p, "S").map(t => ({
      ...base(t), unidade_de_registro: urN[t.k] || null, sem_pratica_de_linguagem: !!t.sem_pratica,
      praticas: PRA.filter(c => t.praticas.includes(c)),
      concepcao: Object.fromEntries(PRA.filter(c => t.praticas.includes(c)).map(c => [c, t.concepcao[c] || ""])),
      conhecimentos_linguisticos: t.praticas.includes("AL") ? t.conhec : "",
      indicios: [...t.indicios], retomada_de_plano_anterior: !!t.retomada, duvida: !!t.duvida, observacoes: t.observacoes
    })),
    textos_de_referencia: p.plano.textos.map(t => ({ id: idT[t.k], nome: t.nome, campo_de_atuacao: rotCampo(t.campo), campo: t.campo })),
    respostas_do_plano: {
      articulacao_escolhida: p.plano.articulacao || "", desempate_concepcao: r.empate ? p.plano.desempate : "", desempate_conhecimentos: r.empateConhec ? p.plano.conhec_desempate : "",
      nao_registrado_no_plano: { objeto: naoRegistrado(p).O, conteudo: naoRegistrado(p).C },
      vinculos: doTipo(p, "H").map(h => { const v = vinculosDe(p, h); return { habilidade: ids[h.k], v1: v.v1 || "", v1_justificativa: v.v1j || "", v2: v.v2 || "", v2_justificativa: v.v2j || "", v3: v.v3 || "", v3_justificativa: v.v3j || "" }; })
    },
    fechamento: {
      descricao_do_registro: Object.fromEntries(r.reg.map(c => [c, f.descricao[c] || ""])),
      ur_representativa: rep ? rep.literal : "", ur_representativa_id: rep ? ids[rep.k] : "", sintese_uma_frase: f.sintese, observacoes: f.observacoes
    },
    calculado: {
      frequencia: { ...r.freq }, total_unidades_de_registro: r.totUR, segmentos: r.nSeg, segmentos_sem_pratica: r.semPratica,
      concepcao_por_pratica: Object.fromEntries(r.reg.map(c => { const x = r.porPratica[c]; return [c, { codigo: x.conc, ED: x.ED, "NI-EP": x["NI-EP"], "NI-IC": x["NI-IC"], NI: x.NI, SA: x.SA }]; })),
      pares_nao_interacionistas: { ...r.pares }, concepcao_plano: r.conc, articulacao: r.artic, conhecimentos_linguisticos: r.conhec,
      vinculos_do_plano: { ...r.vPlano }, cadeia: r.cad, relacao_cbtc: r.rel, coerencia_interna_registrada: r.coerente,
      habilidades: copia(r.habs), campos_prescritos: Object.fromEntries(CAMPOS_ATUACAO.map(([c]) => [c, r.habs.por_campo[c]])), campos_planejados: { ...r.camposPlan },
      retomadas: r.retomadas, duvidas: r.duvidas,
      quadro6: { plano: cod, LE: r.freq.LE, PT: r.freq.PT, OR: r.freq.OR, AL: r.freq.AL, total_ur: r.totUR, articulacao: r.artic, conhec_linguisticos: r.conhec, concepcao: r.conc, cadeia: r.cad, relacao_cbtc: r.rel }
    },
    texto_plano: p.texto_plano
  };
}
async function selar(o) {
  const { integridade, ...resto } = o;
  return { ...resto, integridade: { sobre: "texto JSON compacto do registro, sem o campo integridade", resumo: await resumoDe(JSON.stringify(resto)) } };
}
async function integro(o) {
  if (!o || !o.integridade || typeof o.integridade.resumo !== "string") return false;
  const { integridade, ...resto } = o, texto = JSON.stringify(resto);
  if (integridade.resumo.startsWith("crc32:")) return ("crc32:" + crc32(new TextEncoder().encode(texto)).toString(16).padStart(8, "0")) === integridade.resumo;
  const r = await resumoDe(texto);
  return r.startsWith("sha256:") ? r === integridade.resumo : null;
}
async function reRegistrar(p, id, substitui) {
  if (p.registro) {
    const { integridade, ...o } = copia(p.registro);
    if (!o.origem) o.origem = { id_registro: o.id_registro, substitui: o.substitui || null, integridade: (integridade && integridade.resumo) || null };
    o.id_registro = id; o.substitui = substitui || null;
    p.registro = await selar(o); p.json_baixado = false;
  }
  p.id_registro = id; p.substitui = substitui || null; p.atualizado_em = depoisDe(p.atualizado_em);
}
async function renumerarRepetidos(chegam = []) {
  const grupos = {}, ordem = (a, b) => String(a.finalizado_em || "").localeCompare(String(b.finalizado_em || "")) || a.key.localeCompare(b.key);
  for (const p of todos()) if (!p.demo && p.registro && /^REG-\d+$/.test(p.id_registro || "")) (grupos[p.id_registro] = grupos[p.id_registro] || []).push(p);
  const fila = [];
  for (const g of Object.values(grupos)) if (g.length > 1) { g.sort((a, b) => (chegam.includes(a) - chegam.includes(b)) || ordem(a, b)); fila.push(...g.slice(1)); }
  const trocas = [], mexidos = new Set();
  if (!fila.length) return { trocas, mexidos: [] };
  fila.sort(ordem);
  let n = Math.max(S.meta.contador || 0, maiorNumero());
  for (const p of fila) {
    const de = p.id_registro, para = "REG-" + zeros(++n, 4), cod = codigoDe(p);
    await reRegistrar(p, para, p.substitui); mexidos.add(p); trocas.push({ de, para, codigo: cod });
    for (const s of todos()) {
      if (s === p || s.demo || codigoDe(s) !== cod) continue;
      if (s.substitui === de) { await reRegistrar(s, s.id_registro, para); mexidos.add(s); }
      if (s.substituido_por === de) { s.substituido_por = para; s.atualizado_em = depoisDe(s.atualizado_em); mexidos.add(s); }
    }
  }
  S.meta.contador = n;
  return { trocas, mexidos: [...mexidos] };
}
function umAtivoPorCodigo() {
  const por = {}, mexidos = [];
  for (const p of todos()) if (!p.demo && p.status === "finalizado") (por[codigoDe(p)] = por[codigoDe(p)] || []).push(p);
  for (const g of Object.values(por)) {
    if (g.length < 2) continue;
    g.sort((a, b) => String(b.finalizado_em || "").localeCompare(String(a.finalizado_em || "")) || b.key.localeCompare(a.key));
    for (const p of g.slice(1)) { p.status = "substituido"; p.substituido_por = g[0].id_registro; p.atualizado_em = depoisDe(p.atualizado_em); mexidos.push({ codigo: codigoDe(p), vale: g[0].id_registro, historico: p.id_registro }); }
  }
  return mexidos;
}
/* Reconstrói os campos de trabalho a partir de um registro */
function desmontar(o) {
  const pa = o.plano || {}, code = c => (CAMPOS_ATUACAO.find(x => x[1] === c) || [""])[0];
  const pre = v => (PREVISTA.find(x => x[1] === v) || [""])[0], ori = v => (ORIGEM_COD.find(x => x[1] === v) || [""])[0];
  const tr = [];
  (o.habilidades || []).forEach(h => tr.push({ ...novoTrecho("H", h.posicao.inicio, h.posicao.fim, h.trecho_literal), k: h.id, codigo_bncc: h.codigo_bncc || "", origem_codigo: ori(h.origem_codigo), pratica: h.pratica || "", campo: code(h.campo_prescrito), prevista: pre(h.prevista_para_o_ano), duvida: !!h.duvida, observacoes: h.observacoes || "" }));
  [["O", o.objetos], ["C", o.conteudos]].forEach(([tp, l]) => (l || []).forEach(x => tr.push({ ...novoTrecho(tp, x.posicao.inicio, x.posicao.fim, x.trecho_literal), k: x.id, duvida: !!x.duvida, observacoes: x.observacoes || "" })));
  (o.segmentos || []).forEach(s => tr.push({ ...novoTrecho("S", s.posicao.inicio, s.posicao.fim, s.trecho_literal), k: s.id, sem_pratica: !!s.sem_pratica_de_linguagem, praticas: [...(s.praticas || [])], concepcao: { ...(s.concepcao || {}) },
    conhec: s.conhecimentos_linguisticos || "", indicios: [...(s.indicios || [])], retomada: !!s.retomada_de_plano_anterior, duvida: !!s.duvida, observacoes: s.observacoes || "" }));
  const rp = o.respostas_do_plano || {}, vinc = {};
  (rp.vinculos || []).forEach(v => { vinc[v.habilidade] = { v1: v.v1, v1j: v.v1_justificativa, v2: v.v2, v2j: v.v2_justificativa, v3: v.v3, v3j: v.v3_justificativa }; });
  const fe = o.fechamento || {}, desc = { LE: "", PT: "", OR: "", AL: "", ...(fe.descricao_do_registro || {}) };
  return {
    identificacao: { codigo: pa.codigo || "", ano_calibracao: pa.ano_calibracao || "", data_inicio: pa.data_inicio || "", data_fim: pa.data_fim || "", n_aulas: pa.n_aulas || "", anonimizado: !!pa.texto_anonimizado_confirmado },
    texto_plano: o.texto_plano || "", trechos: tr,
    plano: { textos: (o.textos_de_referencia || []).map(t => ({ k: t.id, nome: t.nome, campo: t.campo || "" })), articulacao: rp.articulacao_escolhida || "", desempate: rp.desempate_concepcao || "", conhec_desempate: rp.desempate_conhecimentos || "", vinculos: vinc, nao_registrado: { O: !!(rp.nao_registrado_no_plano || {}).objeto, C: !!(rp.nao_registrado_no_plano || {}).conteudo } },
    fechamento: { descricao: desc, ur_representativa: fe.ur_representativa_id || "", sintese: fe.sintese_uma_frase || "", observacoes: fe.observacoes || "" }
  };
}
function paraGuardar(p) {
  if (p.excluido) return { key: p.key, excluido: true, demo: !!p.demo, atualizado_em: p.atualizado_em };
  if (p.registro) { const { identificacao, texto_plano, trechos, plano, fechamento, ...resto } = p; return copia(resto); }
  return copia(p);
}
function aoAbrir(o) {
  if (o && o.registro && !Array.isArray(o.trechos)) Object.assign(o, desmontar(o.registro));
  return o;
}
const nomeDoArquivo = p => `${p.id_registro || "RASCUNHO"}_${codigoDe(p).replace("/", "-")}_v${p.versao}.json`;

/* ---------- finalizar, corrigir, excluir ---------- */
async function finalizar(p) {
  const cod = codigoDe(p), mapa = {};
  TIPOS.forEach(T => doTipo(p, T.c).forEach((t, i) => { mapa[t.k] = `${cod}-${T.c}${zeros(i + 1)}`; }));
  const mT = {}; p.plano.textos.forEach((t, i) => { mT[t.k] = "T" + zeros(i + 1); });
  if (p.demo) p.id_registro = "EXEMPLO";
  else { const n = await store.proximoNumero(); S.meta.contador = n; p.id_registro = "REG-" + zeros(n, 4); await store.gravarMeta(); }
  p.status = "finalizado"; p.finalizado_em = agora();
  p.fechamento.ur_representativa = mapa[p.fechamento.ur_representativa] || "";
  const v = {}; for (const [k, x] of Object.entries(p.plano.vinculos)) if (mapa[k]) v[mapa[k]] = x; p.plano.vinculos = v;
  if (S.ex && mapa[S.ex]) S.ex = mapa[S.ex];
  p.trechos.forEach(t => { t.k = mapa[t.k]; });
  p.plano.textos.forEach(t => { t.k = mT[t.k]; });
  p.registro = await selar(registroDe(p));
  if (p.substitui) {
    const ant = todos().find(x => x.id_registro === p.substitui && x.key !== p.key && codigoDe(x) === codigoDe(p));
    if (ant) { ant.status = "substituido"; ant.substituido_por = p.id_registro; await store.gravarJa(ant); }
  }
  await store.gravarJa(p);
}
function novaVersao(p) {
  const n = novoPlano(codigoDe(p), !!p.demo), mapa = {};
  n.versao = (p.versao || 1) + 1; n.substitui = p.id_registro;
  n.identificacao = copia(p.identificacao); n.texto_plano = p.texto_plano;
  n.trechos = p.trechos.map(t => { const c = copia(t); c.k = uid(); mapa[t.k] = c.k; return c; });
  n.plano = copia(p.plano); n.plano.textos.forEach(t => { t.k = uid(); });
  const v = {}; for (const [k, x] of Object.entries(p.plano.vinculos)) if (mapa[k]) v[mapa[k]] = copia(x); n.plano.vinculos = v;
  n.fechamento = copia(p.fechamento); n.fechamento.ur_representativa = mapa[p.fechamento.ur_representativa] || "";
  S.P[n.key] = n; store.guardar(n);
  return n;
}
async function excluir(p) {
  S.P[p.key] = { key: p.key, excluido: true, demo: !!p.demo, atualizado_em: depoisDe(p.atualizado_em) };
  await store.gravarJa(S.P[p.key]);
}
function relocalizar(p) {
  const t = p.texto_plano, usados = [];
  for (const e of ordenados(p)) {
    let melhor = -1;
    if (t.slice(e.inicio, e.fim) === e.literal) melhor = e.inicio;
    else { let i = t.indexOf(e.literal); while (i !== -1) { if (melhor === -1 || Math.abs(i - e.inicio) < Math.abs(melhor - e.inicio)) melhor = i; i = t.indexOf(e.literal, i + 1); } }
    const f = melhor + e.literal.length;
    if (melhor >= 0 && !usados.some(u => melhor < u[1] && f > u[0])) { e.inicio = melhor; e.fim = f; e.ancora_ok = true; usados.push([melhor, f]); }
    else e.ancora_ok = false;
  }
}
