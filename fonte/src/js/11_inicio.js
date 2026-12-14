/* ---------- plano de exemplo ----------
   Fictício, já codificado. Serve de treino e de teste do cálculo. Não tem relação com os planos de calibração. */
const EXEMPLO_TEXTO = `PLANO DE AULA – 2026
Área do conhecimento: Linguagens
Componente curricular: Língua Portuguesa
Número de aulas necessárias: 12 aulas
Data de início e data fim: 02/03/2026 a 31/03/2026
Série/ano: 7º ano
Professor: [nome retirado]
Habilidade(s) selecionada(s):
(EF67LP03) Comparar informações sobre um mesmo fato divulgadas em diferentes veículos e mídias, analisando e avaliando a confiabilidade.
(EF67LP09) Planejar notícia impressa e para circulação em outras mídias (rádio ou TV/vídeo), tendo em vista as condições de produção do texto.
Critério(s) de avaliação: O estudante compara notícias e produz notícia para o jornal mural.
Objeto(s) de conhecimento em estudo/conteúdos: Relação entre textos; Estratégias de produção: planejamento de textos informativos; Leitura analítica: informações implícitas e explícitas; Organização do texto; Pontuação.
Possível caminho metodológico:
1. Problematização: as notícias sobre a enchente no bairro dizem a mesma coisa? Roda de conversa sobre o que a turma viu nas redes sociais.
2. Leitura de duas notícias sobre a enchente, uma do jornal da cidade e outra de um perfil de rede social, comparando as informações e as fontes de cada uma.
3. Lista de exercícios sobre sinais de pontuação, com frases do livro didático.
4. Entrega do material para a próxima aula.
5. Planejamento, em grupos, de uma notícia sobre a enchente para o jornal mural da escola, definindo leitores, fato e fontes.
6. Escrita e revisão da notícia, com atenção à manchete, ao lide e ao corpo do texto, e publicação no jornal mural.
Instrumento(s) de avaliação: notícia produzida; participação na roda de conversa.
Referências: livro didático adotado.`;
/* [trecho literal, tipo, campos] */
const EXEMPLO = [
  ["(EF67LP03) Comparar informações sobre um mesmo fato divulgadas em diferentes veículos e mídias, analisando e avaliando a confiabilidade.", "H", { codigo_bncc: "EF67LP03", origem_codigo: "plano", pratica: "LE", campo: "JOR", prevista: "sim" }],
  ["(EF67LP09) Planejar notícia impressa e para circulação em outras mídias (rádio ou TV/vídeo), tendo em vista as condições de produção do texto.", "H", { codigo_bncc: "EF67LP09", origem_codigo: "plano", pratica: "PT", campo: "JOR", prevista: "sim", observacoes: "Habilidade citada só em parte." }],
  ["Relação entre textos", "O", {}],
  ["Estratégias de produção: planejamento de textos informativos", "O", {}],
  ["Leitura analítica: informações implícitas e explícitas", "C", {}],
  ["Organização do texto", "C", {}],
  ["Pontuação", "C", {}],
  ["Problematização: as notícias sobre a enchente no bairro dizem a mesma coisa? Roda de conversa sobre o que a turma viu nas redes sociais.", "S", { praticas: ["OR"], concepcao: { OR: "ED" }, indicios: ["interlocutor real"] }],
  ["Leitura de duas notícias sobre a enchente, uma do jornal da cidade e outra de um perfil de rede social, comparando as informações e as fontes de cada uma.", "S", { praticas: ["LE"], concepcao: { LE: "ED" }, indicios: ["sentidos entre texto, leitor, autor e contexto"] }],
  ["Lista de exercícios sobre sinais de pontuação, com frases do livro didático.", "S", { praticas: ["AL"], concepcao: { AL: "NI-EP" }, conhec: "Aut", indicios: ["nomenclatura e regras", "lista isolada"] }],
  ["Entrega do material para a próxima aula.", "S", { sem_pratica: true }],
  ["Planejamento, em grupos, de uma notícia sobre a enchente para o jornal mural da escola, definindo leitores, fato e fontes.", "S", { praticas: ["PT"], concepcao: { PT: "ED" }, indicios: ["escrita como processo", "interlocutor definido"] }],
  ["Escrita e revisão da notícia, com atenção à manchete, ao lide e ao corpo do texto, e publicação no jornal mural.", "S", { praticas: ["PT"], concepcao: { PT: "ED" }, indicios: ["escrita como processo", "gênero situado"] }]
];
function criarExemplo() {
  const p = novoPlano("EX01", true);
  Object.assign(p.identificacao, { ano_calibracao: "7", data_inicio: "2026-03-02", data_fim: "2026-03-31", n_aulas: "12", anonimizado: true });
  p.texto_plano = EXEMPLO_TEXTO;
  let de = 0;
  EXEMPLO.forEach(([lit, tipo, campos]) => {
    const i = p.texto_plano.indexOf(lit, de); if (i < 0) return; de = i + lit.length;
    const t = novoTrecho(tipo, i, de, lit); Object.assign(t, copia(campos)); p.trechos.push(t);
  });
  const H = doTipo(p, "H"), T = [novoTexto(), novoTexto()];
  Object.assign(T[0], { nome: "Duas notícias sobre a enchente (jornal da cidade e perfil de rede social)", campo: "JOR" });
  Object.assign(T[1], { nome: "Notícia para o jornal mural da escola", campo: "JOR" });
  p.plano.textos = T; p.plano.articulacao = "I";
  p.plano.vinculos[H[0].k] = { v1: "V", v2: "PV", v2j: "Leitura analítica recorta a relação entre textos só de modo genérico.", v3: "V" };
  p.plano.vinculos[H[1].k] = { v1: "V", v2: "PV", v2j: "Organização do texto é recorte genérico do planejamento.", v3: "V" };
  p.fechamento = {
    descricao: { LE: "Duas notícias sobre o mesmo fato, lidas para comparar informações e fontes.", PT: "Notícia para o jornal mural, com leitores definidos, planejada, revisada e publicada.", OR: "Roda de conversa de problematização.", AL: "Lista de exercícios de pontuação com frases do livro didático." },
    ur_representativa: doTipo(p, "S")[4].k,
    sintese: "O plano organiza leitura, oralidade e produção em torno de notícias sobre um fato do bairro, com um exercício de pontuação à parte.",
    observacoes: "Plano fictício, só para demonstração."
  };
  S.P[p.key] = p; store.guardar(p);
  return p;
}
function carregarExemplo() {
  const p = todos().find(x => x.demo) || criarExemplo();
  abrirPlano(p.key, "cod");
  const seg = doTipo(p, "S"); if (seg.length) { S.ex = seg[1].k; pintarCod(); }
}

/* ---------- início ---------- */
async function iniciar(memoria) {
  lerRota(); desenhar();
  try { await store.iniciar(); }
  catch (e) { console.error(e); store.modo = store.lsOk ? "local" : "memoria"; }
  capacidade("downloads");
  if (S.refazerExemplo || !todos().length) criarExemplo();
  S.pronto = true;
  const m = memoria && memoria.sel && S.P[memoria.sel] && !S.P[memoria.sel].excluido ? memoria : null;
  if (m) { S.sel = m.sel; S.passo = m.passo || "cod"; S.ex = m.ex || null; if (m.vista && !location.hash) S.vista = m.vista; }
  else {
    const p = reais().find(x => x.status === "rascunho") || todos().find(x => x.demo) || todos()[0];
    if (p) { S.sel = p.key; S.passo = p.texto_plano ? "cod" : "doc"; const seg = doTipo(p, "S"); S.ex = seg.length ? seg[p.demo ? Math.min(1, seg.length - 1) : 0].k : (p.trechos[0] || {}).k || null; }
  }
  desenhar();
}
try { if (window.claude && window.claude.hot && typeof window.claude.hot.snapshot === "function") window.claude.hot.snapshot(() => ({ vista: S.vista, sel: S.sel, passo: S.passo, ex: S.ex })); } catch (e) { /* fora do visualizador */ }
let partiu = false;
const partida = d => {
  if (partiu) return; partiu = true;
  iniciar(d || {}).catch(e => {
    console.error(e);
    const c = $("#corpo"); if (c) c.innerHTML = `<div class="carregando" role="alert">Não foi possível abrir os planos. Recarregue a página.</div>`;
  });
};
if (window.claude && window.claude.hot && typeof window.claude.hot.ready === "function") {
  try { window.claude.hot.ready(partida); } catch (e) { /* segue pelo relógio abaixo */ }
  setTimeout(partida, 2500);
} else partida(window.claude && window.claude.hot ? window.claude.hot.data : {});
