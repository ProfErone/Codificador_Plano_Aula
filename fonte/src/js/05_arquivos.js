/* ---------- arquivos: JSON, ZIP, CSV, fichas, backup, importação ---------- */

async function comprimir(u8) {
  if (typeof CompressionStream === "undefined") return null;
  try { return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer()); }
  catch (e) { return null; }
}
/* ZIP mínimo e padrão (deflate quando o navegador oferece; senão, sem compressão). Nomes em UTF-8. */
async function montarZip(arquivos) {
  const enc = new TextEncoder(), partes = [], indice = []; let pos = 0;
  const d = new Date();
  const hora = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xFFFF;
  const dia = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xFFFF;
  for (const a of arquivos) {
    const nome = enc.encode(a.nome), bruto = typeof a.dados === "string" ? enc.encode(a.dados) : a.dados;
    const crc = crc32(bruto); let comp = await comprimir(bruto), metodo = 8;
    if (!comp || comp.length >= bruto.length) { comp = bruto; metodo = 0; }
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, metodo, true);
    lh.setUint16(10, hora, true); lh.setUint16(12, dia, true); lh.setUint32(14, crc, true); lh.setUint32(18, comp.length, true);
    lh.setUint32(22, bruto.length, true); lh.setUint16(26, nome.length, true); lh.setUint16(28, 0, true);
    partes.push(new Uint8Array(lh.buffer), nome, comp);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, metodo, true);
    ch.setUint16(12, hora, true); ch.setUint16(14, dia, true); ch.setUint32(16, crc, true); ch.setUint32(20, comp.length, true); ch.setUint32(24, bruto.length, true);
    ch.setUint16(28, nome.length, true); ch.setUint32(42, pos, true);
    indice.push(new Uint8Array(ch.buffer), nome);
    pos += 30 + nome.length + comp.length;
  }
  const tamIndice = indice.reduce((s, b) => s + b.length, 0);
  const fim = new DataView(new ArrayBuffer(22));
  fim.setUint32(0, 0x06054b50, true); fim.setUint16(8, arquivos.length, true); fim.setUint16(10, arquivos.length, true);
  fim.setUint32(12, tamIndice, true); fim.setUint32(16, pos, true);
  return new Blob([...partes, ...indice, new Uint8Array(fim.buffer)], { type: "application/zip" });
}

/* CSV para o Excel em português: separador ponto e vírgula, UTF-8 com BOM */
const celula = v => { const s = Array.isArray(v) ? v.join(", ") : (v ?? ""); return '"' + String(s).replace(/"/g, '""') + '"'; };
const csv = (cab, linhas) => "﻿" + [cab.map(celula).join(";"), ...linhas.map(l => l.map(celula).join(";"))].join("\r\n");

function tabelasCsv(regs) {
  const um = (lista, c) => lista.includes(c) ? 1 : 0;
  const q6 = csv(["Plano", "ID_Registro", "Escola", "Ano", "Semestre", "Leitura_escuta", "Producao_textual", "Oralidade", "Analise_linguistica_semiotica", "Total_UR",
      "Articulacao", "Conhec_linguisticos", "Concepcao", "Cadeia", "Relacao_CBTC", "Coerencia_interna", "Calibracao"],
    regs.map(o => { const q = o.calculado.quadro6; return [q.plano, o.id_registro, o.plano.escola, o.plano.ano, o.plano.semestre, q.LE, q.PT, q.OR, q.AL, q.total_ur, q.articulacao, q.conhec_linguisticos, q.concepcao, q.cadeia, q.relacao_cbtc, o.calculado.coerencia_interna_registrada ? "Sim" : "", o.calibracao ? "Sim" : ""]; }));
  const segmentos = csv(["ID_Trecho", "Plano", "ID_Registro", "Unidade_de_registro", "Sem_pratica", "Trecho_literal", "Praticas", ...PRA.map(c => "Concepcao_" + c), "Conhec_linguisticos", "Indicios", "Retomada", "Duvida", "Observacoes", ...PRA],
    regs.flatMap(o => o.segmentos.map(s => [s.id, o.plano.codigo, o.id_registro, s.unidade_de_registro || "", s.sem_pratica_de_linguagem ? "Sim" : "", s.trecho_literal, s.praticas, ...PRA.map(c => s.concepcao[c] || ""), s.conhecimentos_linguisticos,
      s.indicios, s.retomada_de_plano_anterior ? "Sim" : "", s.duvida ? "Sim" : "", s.observacoes, ...PRA.map(c => um(s.praticas, c))])));
  const habilidades = csv(["ID_Trecho", "Plano", "ID_Registro", "Trecho_literal", "Codigo_BNCC", "Origem_codigo", "Pratica", "Campo_prescrito", "Prevista_para_o_ano", "Consta_no_CBTC", "ID_CBTC", "Duvida", "Observacoes"],
    regs.flatMap(o => o.habilidades.map(h => [h.id, o.plano.codigo, o.id_registro, h.trecho_literal, h.codigo_bncc, h.origem_codigo, h.pratica_nome, h.campo_prescrito, h.prevista_para_o_ano, h.consta_no_cbtc, h.id_cbtc, h.duvida ? "Sim" : "", h.observacoes])));
  const cadeia = csv(["Plano", "ID_Registro", "Tipo", "ID_Trecho", "Trecho_literal"],
    regs.flatMap(o => [...o.objetos.map(x => ["Objeto", x]), ...o.conteudos.map(x => ["Conteudo", x])].map(([t, x]) => [o.plano.codigo, o.id_registro, t, x.id, x.trecho_literal])));
  const vinculos = csv(["Plano", "ID_Registro", "Habilidade", "V1_hab_objeto", "V1_justificativa", "V2_objeto_conteudo", "V2_justificativa", "V3_conteudo_atividade", "V3_justificativa", "V1_plano", "V2_plano", "V3_plano", "Cadeia"],
    regs.flatMap(o => o.respostas_do_plano.vinculos.map(v => [o.plano.codigo, o.id_registro, v.habilidade, v.v1, v.v1_justificativa, v.v2, v.v2_justificativa, v.v3, v.v3_justificativa, o.calculado.vinculos_do_plano.v1, o.calculado.vinculos_do_plano.v2, o.calculado.vinculos_do_plano.v3, o.calculado.cadeia])));
  const q7 = csv(["Plano", "ID_Registro", "Pratica", "Descricao_do_registro", "Forma_de_articulacao_plano", "Codigo", "ED", "NI_EP", "NI_IC", "NI", "SA", "Indicios_ED", "Indicios_NI"],
    regs.flatMap(o => PRA.filter(c => o.calculado.frequencia[c] > 0).map(c => {
      const x = o.calculado.concepcao_por_pratica[c] || {}, ind = o.segmentos.filter(s => s.praticas.includes(c)).flatMap(s => s.indicios);
      return [o.plano.codigo, o.id_registro, rotPratica(c), o.fechamento.descricao_do_registro[c] || "", rotArtic(o.calculado.articulacao), x.codigo, x.ED, x["NI-EP"], x["NI-IC"], x.NI, x.SA,
        [...new Set(ind.filter(i => INDICIOS[c].ED.includes(i)))], [...new Set(ind.filter(i => INDICIOS[c].NI.includes(i)))]];
    })));
  const textos = csv(["Plano", "ID_Registro", "ID_Texto", "Texto_ou_genero", "Campo_de_atuacao"], regs.flatMap(o => o.textos_de_referencia.map(t => [o.plano.codigo, o.id_registro, t.id, t.nome, t.campo_de_atuacao])));
  return { q6, segmentos, habilidades, cadeia, vinculos, q7, textos };
}

/* Ficha de leitura de um plano, em Markdown */
function fichaMd(o) {
  const pa = o.plano, c = o.calculado, L = [], barra = s => String(s ?? "").replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ");
  L.push(`# Plano ${pa.codigo}`, "", `Registro ${o.id_registro || "(rascunho)"}, versão ${o.versao}${o.substitui ? `, substitui ${o.substitui}` : ""}. ${APP.livro}.`, "",
    `- Escola: ${pa.escola}${pa.ano ? `, ${pa.ano} ano` : ""}${pa.semestre ? `, ${pa.semestre}` : ""}`, `- Período: ${pa.data_inicio} a ${pa.data_fim} (${pa.duracao_dias} dias; mensal: ${pa.mensal}), ${pa.n_aulas} aulas`,
    `- Unidades de registro: ${c.total_unidades_de_registro} (segmentos sem prática: ${c.segmentos_sem_pratica})`, "",
    "## Síntese", "", o.fechamento.sintese_uma_frase || "(sem síntese)", "",
    "## Quadro 6", "", "| LE | PT | OR | AL | Total | Articulação | Conhec. ling. | Concepção | Cadeia | Relação com o CBTC |", "|---:|---:|---:|---:|---:|---|---|---|---|---|",
    `| ${c.frequencia.LE} | ${c.frequencia.PT} | ${c.frequencia.OR} | ${c.frequencia.AL} | ${c.total_unidades_de_registro} | ${c.articulacao} | ${c.conhecimentos_linguisticos} | ${c.concepcao_plano} | ${c.cadeia} | ${c.relacao_cbtc} |`, "",
    "## Quadro 7", "", "| Prática | Descrição do registro | Código |", "|---|---|---|",
    ...PRA.map(k => `| ${rotPratica(k)} | ${c.frequencia[k] ? barra(o.fechamento.descricao_do_registro[k]) : "não registrada"} | ${c.frequencia[k] ? (c.concepcao_por_pratica[k] || {}).codigo || "" : ""} |`), "",
    "## Habilidades", "", "| Trecho | Código | Prática | Campo prescrito | Prevista | No CBTC |", "|---|---|---|---|---|---|",
    ...o.habilidades.map(h => `| ${barra(h.trecho_literal)} | ${h.codigo_bncc || "—"} (${h.origem_codigo.toLowerCase()}) | ${h.pratica_nome} | ${h.campo_prescrito} | ${h.prevista_para_o_ano} | ${h.consta_no_cbtc} |`), "",
    "## Cadeia de tradução", "", `Vínculos do plano: ${rotEstado(c.vinculos_do_plano.v1)}, ${rotEstado(c.vinculos_do_plano.v2)}, ${rotEstado(c.vinculos_do_plano.v3)}. ${CADEIA[c.cadeia] || ""}. ${RELACAO[c.relacao_cbtc] || ""}.`, "",
    "## Textos de referência", "", ...o.textos_de_referencia.map(t => `- ${t.nome}: ${t.campo_de_atuacao}`), "",
    "## Segmentos do caminho", "", "| UR | Trecho literal | Práticas e concepção | Conhec. | Notas |", "|---|---|---|---|---|",
    ...o.segmentos.map(s => `| ${s.unidade_de_registro || (s.sem_pratica_de_linguagem ? "sem prática" : "")} | ${barra(s.trecho_literal)} | ${s.praticas.map(k => `${k}: ${s.concepcao[k]}`).join("; ")} | ${s.conhecimentos_linguisticos} | ${s.retomada_de_plano_anterior ? "Retomada. " : ""}${s.duvida ? "DÚVIDA. " : ""}${barra(s.observacoes)} |`), "");
  if (o.fechamento.observacoes) L.push("## Observações", "", o.fechamento.observacoes, "");
  return L.join("\n");
}

const LEIA_ME = (n, nc) => [
  "CODIFICADOR DE PLANOS DE AULA", APP.projeto, "",
  `Este arquivo reúne ${n} plano(s) do corpus finalizado(s) de ${APP.total} previstos${nc ? ` e ${nc} plano(s) de calibração` : ""}.`, "",
  "CONTEÚDO",
  "manifesto.json      lista dos registros, com número, versão e resumo de integridade de cada um",
  "planos/             um JSON por plano do corpus finalizado: é o registro oficial",
  "calibracao/         planos fictícios de calibração (não entram nas tabelas do corpus)",
  "historico/          versões substituídas por correção (não entram nas contagens)",
  "consolidado/        tabelas CSV para o Excel: quadro6.csv, quadro7.csv, segmentos.csv,",
  "                    habilidades.csv, cadeia.csv (objetos e conteúdos), vinculos.csv, textos.csv",
  "fichas/             uma ficha de leitura por plano, em Markdown", "",
  "COMO LER",
  "Unidade de registro: segmento do caminho metodológico que mobiliza ao menos uma prática de linguagem.",
  "As colunas de práticas do Quadro 6 contam unidades de registro e não somam o total: uma unidade pode ter duas práticas.",
  "Códigos de concepção: ED, NI-EP, NI-IC, NI (sem subcategoria), M (mista) e SA (sem elementos para atribuir).",
  "Os CSV usam ponto e vírgula como separador e abrem direto no Excel em português.", "",
  "INTEGRIDADE",
  "Cada JSON traz o campo integridade.resumo (SHA-256 do próprio registro). O Codificador confere esse resumo ao importar:",
  "um arquivo alterado depois de gerado é recusado."
].join("\r\n");

/* Registro pronto para entregar: o selado, se o plano está finalizado; senão, o estado atual do rascunho */
async function registroPara(p) { return p.registro ? p.registro : await selar(registroDe(p)); }

/* Entrega um arquivo. Se a visualização não permitir download, oferece o conteúdo para copiar. */
async function entregar(nome, dados, textoAlternativo) {
  const dl = await capacidade("downloads");
  if (dl) {
    try { await dl.save({ filename: nome, data: dados }); avisar("Arquivo entregue: " + nome); return true; }
    catch (e) {
      const c = e && e.code;
      if (c === "declined") { avisar("Download cancelado."); return false; }
      if (c === "rate_limited") { avisar("Já há um download aguardando a sua confirmação."); return false; }
    }
  }
  /* Fora do claude.ai (GitHub Pages, arquivo aberto no computador): o navegador baixa o arquivo direto */
  if (!window.claude) {
    try {
      const blob = dados instanceof Blob ? dados : new Blob([dados], { type: /\.zip$/i.test(nome) ? "application/zip" : "application/json" });
      const url = URL.createObjectURL(blob), a = document.createElement("a");
      a.href = url; a.download = nome; a.rel = "noopener"; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      avisar("Arquivo baixado: " + nome); return true;
    } catch (e) { /* segue para copiar */ }
  }
  if (textoAlternativo) { modalCopiar(nome, textoAlternativo); return false; }
  avisar("Esta visualização não permite baixar arquivos. Abra o Codificador no claude.ai.", 6000);
  return false;
}
async function baixarJson(p) {
  const texto = JSON.stringify(await registroPara(p), null, 2);
  const ok = await entregar(nomeDoArquivo(p), texto, texto);
  if (ok && p.status === "finalizado" && !p.json_baixado) { p.json_baixado = true; await store.gravarJa(p); desenharLista(); }
  return ok;
}

function manifestoDe(regs, cal, hist) {
  const item = (o, pasta) => ({ id_registro: o.id_registro, codigo: o.plano.codigo, versao: o.versao, substitui: o.substitui, arquivo: `${pasta}/${o.id_registro}_${o.plano.codigo.replace("/", "-")}_v${o.versao}.json`, integridade: o.integridade.resumo, ...(o.origem ? { numero_de_origem: o.origem.id_registro } : {}) });
  return {
    schema: APP.schema, instrumento: { nome: APP.nome, versao: APP.versao, livro_de_codigos: APP.livro }, gerado_em: agora(),
    total_previsto: APP.total, finalizados: regs.length, faltam: Math.max(0, APP.total - regs.length),
    rascunhos_nao_incluidos: reais().filter(p => p.status === "rascunho").map(codigoDe).sort(ordenaCodigo),
    ultimo_numero_de_registro: S.meta.contador,
    registros: regs.map(o => item(o, "planos")), calibracao: cal.map(o => item(o, "calibracao")),
    historico: hist.map(p => ({ id_registro: p.id_registro, codigo: codigoDe(p), versao: p.versao, substituido_por: p.substituido_por || null, arquivo: "historico/" + nomeDoArquivo(p), integridade: p.registro.integridade.resumo }))
  };
}
function conjuntoFinal() {
  const fin = finalizados().sort((a, b) => ordenaCodigo(codigoDe(a), codigoDe(b)));
  const hist = todos().filter(p => !p.demo && p.status === "substituido" && p.registro).sort((a, b) => ordenaCodigo(a.id_registro, b.id_registro));
  return { regs: fin.filter(p => !ehCalibracao(codigoDe(p))).map(p => p.registro), cal: fin.filter(p => ehCalibracao(codigoDe(p))).map(p => p.registro), hist };
}
async function gerarZip() {
  const { regs, cal, hist } = conjuntoFinal();
  const man = manifestoDe(regs, cal, hist), t = tabelasCsv(regs), nome = o => `${o.id_registro}_${o.plano.codigo.replace("/", "-")}_v${o.versao}.json`;
  const arquivos = [
    { nome: "LEIA-ME.txt", dados: LEIA_ME(regs.length, cal.length) },
    { nome: "manifesto.json", dados: JSON.stringify(man, null, 2) },
    ...regs.map(o => ({ nome: "planos/" + nome(o), dados: JSON.stringify(o, null, 2) })),
    ...cal.map(o => ({ nome: "calibracao/" + nome(o), dados: JSON.stringify(o, null, 2) })),
    ...hist.map(p => ({ nome: "historico/" + nomeDoArquivo(p), dados: JSON.stringify(p.registro, null, 2) })),
    ...Object.entries(t).map(([k, v]) => ({ nome: `consolidado/${k}.csv`, dados: v })),
    ...[...regs, ...cal].map(o => ({ nome: `fichas/${o.plano.codigo.replace("/", "-")}.md`, dados: fichaMd(o) }))
  ];
  const zip = await montarZip(arquivos);
  const pacote = JSON.stringify({ tipo: "pacote-final", manifesto: man, registros: [...regs, ...cal], historico: hist.map(p => p.registro) }, null, 2);
  return entregar(`Planos_de_aula_${carimbo()}_${regs.length}de${APP.total}.zip`, zip, pacote);
}
async function fazerBackup() {
  const d = new Date();
  const texto = JSON.stringify({ tipo: "backup-completo", schema: APP.schema, gerado_em: agora(), meta: { contador: S.meta.contador }, planos: todos().filter(p => !p.demo).map(paraGuardar) }, null, 2);
  return entregar(`BACKUP_planos_${carimbo()}_${zeros(d.getHours())}${zeros(d.getMinutes())}.json`, texto, texto);
}

/* Importa backup, pacote ou registros avulsos. Três leis:
   1) Nunca grava por cima: a identidade de um registro é o seu selo; o que já está aqui é só contado como repetido.
   2) Um código, uma linhagem: se o código já tem plano ativo aqui, o que chega fica de fora, a não ser que seja a correção dele.
   3) Número único: registro que chega com um número já usado aqui por outro plano recebe o próximo número livre e guarda o de origem. */
async function importar(lista) {
  const r = { novos: 0, historico: 0, repetidos: 0, exemplos: 0, conflitos: [], renumerados: [], alterados: 0, estranhos: 0 }, chegando = [];
  const conhecido = o => [...todos(), ...chegando].some(x => x.registro && mesmoRegistro(x.registro, o));
  const aceitaRegistro = async o => {
    if (!o || o.schema !== APP.schema || !o.id_registro || !o.plano || !Array.isArray(o.segmentos)) { r.estranhos++; return; }
    if (o.exemplo) { r.exemplos++; return; }
    if ((await integro(o)) === false) { r.alterados++; return; }
    if (conhecido(o)) { r.repetidos++; return; }
    chegando.push(aoAbrir({ key: uid(), modelo: APP.modelo, status: "finalizado", demo: false, versao: o.versao || 1, id_registro: o.id_registro, substitui: o.substitui || null,
      registro: o, json_baixado: true, criado_em: o.criado_em || agora(), finalizado_em: o.finalizado_em || null, atualizado_em: agora() }));
  };
  for (const arq of lista) {
    let o; try { o = JSON.parse(await arq.text()); } catch (e) { r.estranhos++; continue; }
    if (o && o.tipo === "backup-completo" && Array.isArray(o.planos)) {
      if (o.meta && o.meta.contador) S.meta.contador = Math.max(S.meta.contador || 0, o.meta.contador);
      for (const g of o.planos) {
        if (!g || !g.key || g.excluido || g.demo) continue;
        if ((S.P[g.key] && !S.P[g.key].excluido) || chegando.some(x => x.key === g.key)) { r.repetidos++; continue; }
        if (g.registro) {
          if ((await integro(g.registro)) === false) { r.alterados++; continue; }
          if (conhecido(g.registro)) { r.repetidos++; continue; }
        }
        chegando.push(aoAbrir(copia(g)));
      }
    } else if (o && o.tipo === "pacote-final" && Array.isArray(o.registros)) {
      for (const x of [...o.registros, ...(o.historico || [])]) await aceitaRegistro(x);
    } else await aceitaRegistro(o);
  }
  /* quem foi substituído por quem: vale a versão seguinte já finalizada, procurada primeiro no que chega e depois aqui */
  const locais = todos().filter(x => !x.demo);
  for (const p of chegando) if (p.status !== "rascunho") {
    const segue = y => y !== p && y.status !== "rascunho" && codigoDe(y) === codigoDe(p) && y.substitui && y.substitui === p.id_registro;
    const suc = chegando.find(segue) || (locais.some(x => codigoDe(x) === codigoDe(p) && x.id_registro === p.id_registro) ? null : locais.find(segue));
    if (suc) { p.status = "substituido"; p.substituido_por = suc.id_registro || null; } else { p.status = "finalizado"; delete p.substituido_por; }
  }
  /* um código, uma linhagem */
  const aceitos = [], tocados = [], grupos = {};
  for (const p of chegando) (grupos[codigoDe(p)] = grupos[codigoDe(p)] || []).push(p);
  for (const [cod, g] of Object.entries(grupos)) {
    const emCorrecao = p => p.status === "finalizado" && g.some(y => y.status === "rascunho" && y.substitui === p.id_registro);   // finalizado com correção em rascunho: um par, não dois rivais
    const ativos = g.filter(p => p.status !== "substituido" && !emCorrecao(p)), a = ativos[0];
    const aqui = locais.filter(x => x.status !== "substituido" && codigoDe(x) === cod), local = aqui[0];
    if (ativos.length > 1 || (a && aqui.length > 1)) { r.conflitos.push(cod); continue; }
    if (a && local) {
      /* só entra se for a correção do plano que está aqui (a referência pode trazer o número que ele tinha na origem) */
      const eLocal = id => !!id && (id === local.id_registro || (local.registro && local.registro.origem && local.registro.origem.id_registro === id));
      const corrige = local.status === "finalizado" && eLocal(a.substitui) && (a.versao || 1) > (local.versao || 1) && !g.some(y => y !== a && y.id_registro === a.substitui);
      if (!corrige) { r.conflitos.push(cod); continue; }
      if (a.substitui !== local.id_registro) await reRegistrar(a, a.id_registro, local.id_registro);
      if (a.status === "finalizado") { local.status = "substituido"; local.substituido_por = a.id_registro; local.atualizado_em = depoisDe(local.atualizado_em); tocados.push(local); }
    }
    aceitos.push(...g); if (a) r.novos++;
  }
  for (const p of aceitos) { S.P[p.key] = p; if (p.status === "substituido") r.historico++; }
  await migrarTudo();
  if (aceitos.some(p => p.registro)) {
    S.meta.contador = Math.max(S.meta.contador || 0, (await store.proximoNumero()) - 1);
    const ren = await renumerarRepetidos(aceitos);
    r.renumerados = ren.trocas;
    for (const p of ren.mexidos) if (!aceitos.includes(p) && !tocados.includes(p)) tocados.push(p);
  }
  S.meta.contador = Math.max(S.meta.contador || 0, maiorNumero());
  for (const p of [...aceitos, ...tocados]) if (S.P[p.key]) await store.gravarJa(S.P[p.key]);
  await store.gravarMeta();
  return r;
}
