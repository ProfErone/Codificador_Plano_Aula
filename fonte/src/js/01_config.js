"use strict";
/* =====================================================================
   Codificador de Planos de Aula
   Instrumento de análise de conteúdo (Bardin) para planos de aula de Língua Portuguesa
   dos anos finais, à luz do CBTC. Página única, sem dependências.
   Arquitetura do Codificador de Pareceres (PIBIC/UNOESC): o motor é o mesmo; a metodologia é esta configuração.
   ===================================================================== */

const APP = {
  nome: "Codificador de Planos de Aula",
  versao: "0.9.1-revisao",
  schema: "planos-de-aula/1.0",
  modelo: 1,
  total: 12,
  projeto: "Do documento à prática: concepções de linguagem em planos de aula de professores de Língua Portuguesa à luz do CBTC",
  livro: "Livro de códigos, versão 3.2 (17/12/2026)"
};
const PREFIXO_LS = "planos:";
const CHAVE_LS_ANTIGA = "planos_aula_v0";
const LIMITE_PALAVRAS_UR = 120;

/* ---------- Corpus (Tabela 1 do projeto; sexta escola: Entrevista) ---------- */
const TABELA1 = [
  { p: "P01", escola: "Poema", ano: "6" }, { p: "P02", escola: "Conto", ano: "7" }, { p: "P03", escola: "Fábula", ano: "8" },
  { p: "P04", escola: "Notícia", ano: "9" }, { p: "P05", escola: "Artigo", ano: "6" }, { p: "P06", escola: "Entrevista", ano: "9" }
];
const RE_CORPUS = /^P0([1-6])-2026\/([12])$/;
const RE_CALIB = /^CAL\d{2}$/;
const ehCalibracao = cod => RE_CALIB.test(String(cod || ""));
function dadosDoCodigo(cod, anoCal) {
  const c = String(cod || "").toUpperCase(), m = RE_CORPUS.exec(c);
  if (m) { const t = TABELA1[+m[1] - 1]; return { escola: t.escola, ano: t.ano, semestre: "2026/" + m[2], calibracao: false }; }
  if (RE_CALIB.test(c)) return { escola: "Plano fictício de calibração", ano: anoCal || "", semestre: "", calibracao: true };
  if (/^EX\d{2}$/.test(c)) return { escola: "Plano de exemplo (fictício)", ano: anoCal || "", semestre: "", calibracao: true };
  return { escola: "", ano: "", semestre: "", calibracao: false };
}
const ANOS = [["6", "6º ano"], ["7", "7º ano"], ["8", "8º ano"], ["9", "9º ano"]];

/* ---------- Tipos de trecho ---------- */
const TIPOS = [
  { c: "H", n: "Habilidade", pl: "Habilidades", d: "Cada habilidade selecionada no plano, com o código quando houver." },
  { c: "O", n: "Objeto de conhecimento", pl: "Objetos", d: "Cada objeto de conhecimento. Na lista única, é objeto o item que está na coluna de objetos do CBTC." },
  { c: "C", n: "Conteúdo", pl: "Conteúdos", d: "Cada conteúdo. Na lista única, é conteúdo o item que está na coluna de conteúdos do CBTC." },
  { c: "S", n: "Segmento do caminho", pl: "Segmentos", d: "Cada item do caminho metodológico (ou cada período com uma ação, em texto corrido). Com prática, é unidade de registro." }
];
const rotTipo = c => (TIPOS.find(t => t.c === c) || { n: c }).n;

/* ---------- Pergunta 1: práticas de linguagem ---------- */
const PRATICAS = [
  { c: "LE", n: "Leitura/escuta", d: "Os estudantes leem, ouvem ou assistem a um texto e trabalham com ele.", ind: "ler, leitura, ouvir, escutar, assistir, interpretar, compreender, texto, vídeo, clipe, palestra, história, notícia",
    ex: "Ler e debater o texto (anexo).", nao: "Retirar frases do texto e revisar classes gramaticais: o texto só fornece frases; é análise linguística." },
  { c: "PT", n: "Produção textual", d: "Os estudantes produzem ou reescrevem um texto escrito.", ind: "produzir, produção, escrever, redigir, redação, reescrever, reescrita, passar a limpo, comentário, carta, artigo, resenha",
    ex: "Produção textual com base nos tópicos.", nao: "Anotar no caderno o conceito de artigo de opinião: cópia não é produção." },
  { c: "OR", n: "Oralidade", d: "Os estudantes falam e escutam numa situação oral que o segmento organiza.", ind: "debate, debater, seminário, apresentação oral, apresentar, socializar, roda de conversa, entrevista, exposição oral, leitura em voz alta, dramatização",
    ex: "Organizarem objetivando socializar com o grande grupo.", nao: "Explicação oral feita pela professora: não é prática dos estudantes." },
  { c: "AL", n: "Análise linguística/semiótica", d: "O segmento trabalha recursos linguísticos ou semióticos: gramática, ortografia, pontuação, sentido, coesão, recursos expressivos, organização do gênero.", ind: "classe gramatical, substantivo, verbo, adjetivo, advérbio, conjunção, concordância, regência, pontuação, ortografia, acentuação, ditado, sílaba, conotação, denotação, figura de linguagem, coesão, conectivos, modalizadores, variação linguística",
    ex: "Diferenciação entre sentido conotativo e denotativo.", nao: "Ler o texto e identificar a opinião do autor: é leitura/escuta." }
];
const PRA = PRATICAS.map(p => p.c);
const rotPratica = c => (PRATICAS.find(p => p.c === c) || { n: c }).n;

/* ---------- Pergunta 2: concepção (códigos de 13/12/2026) ---------- */
const CONCEPCOES = [
  { c: "ED", n: "Enunciativo-discursiva", curto: "Enunciativo-discursiva", d: "Linguagem como prática social e interlocução; o texto é central e se relaciona com condições de produção, interlocutores, finalidades e circulação; os conhecimentos linguísticos servem à construção de sentidos.",
    ex: "Analisar quem se posiciona, para quem o texto se dirige, que argumentos e vozes aparecem (exemplo do uniforme)." },
  { c: "NI-EP", n: "Não interacionista, expressão do pensamento", curto: "NI · expressão do pensamento", d: "Norma, nomenclatura e correção formal; leitura como recuperação da intenção do autor como sentido único. Regras e nomenclatura (ortografia, acentuação, separação silábica, concordância como correção) são expressão do pensamento.",
    ex: "Passem a limpo seus textos ajustando erros." },
  { c: "NI-IC", n: "Não interacionista, instrumento de comunicação", curto: "NI · instrumento de comunicação", d: "Funcionamento do código: substituição, transformação, classificação de estruturas; leitura como localização de informações. Classificar estruturas é sempre instrumento de comunicação.",
    ex: "Retirar frases do texto e revisar classes gramaticais." },
  { c: "NI", n: "Não interacionista, sem subcategoria", curto: "NI · sem subcategoria", d: "Não interacionista, mas o registro não permite dizer qual das duas subcategorias orienta a prática.",
    ex: "Diferenciação entre sentido conotativo e denotativo." },
  { c: "SA", n: "Sem elementos para atribuir", curto: "Sem elementos para atribuir", d: "O registro é insuficiente até para decidir entre enunciativo-discursiva e não interacionista. Conta na frequência da prática e fica fora do cálculo da concepção. Pede nota de dúvida.",
    ex: "Clip “The present”." }
];
const NAO_INTER = ["NI-EP", "NI-IC", "NI"];
const rotConc = c => c === "M" ? "Mista" : (CONCEPCOES.find(x => x.c === c) || { n: c || "—" }).n;
const curtoConc = c => c === "M" ? "Mista" : (CONCEPCOES.find(x => x.c === c) || { curto: c || "—" }).curto;

/* ---------- Pergunta 3: conhecimentos linguísticos ---------- */
const CONHEC = [
  { c: "Art", n: "Articulados", d: "O fenômeno vem de um texto lido, escrito ou falado no plano, ou volta a ele.", ex: "Retirar frases do texto e revisar classes gramaticais." },
  { c: "Aut", n: "Autônomos", d: "O fenômeno aparece como conteúdo independente, em lista ou exercício isolado.", ex: "Exercício com dicionário: classe gramatical, separação silábica." }
];
const rotConhec = c => c === "NR" ? "Análise linguística não registrada" : (CONHEC.find(x => x.c === c) || { n: c || "—" }).n;

/* ---------- Indícios observados (Quadro 7), opcionais ---------- */
const INDICIOS = {
  LE: { ED: ["sentidos entre texto, leitor, autor e contexto", "inferências e efeitos de sentido", "escuta ativa"], NI: ["intenção do autor como sentido único", "foco no vocabulário e na correção", "localização e extração de informações", "sentido como decodificação"] },
  PT: { ED: ["escrita como processo", "interlocutor definido", "gênero situado"], NI: ["domínio da norma", "tema livre sem interlocutor", "correção como fim", "reprodução de modelos", "exercício estrutural", "produto para correção"] },
  OR: { ED: ["oralidade como gênero ensinado", "interlocutor real", "recursos prosódicos e corporais"], NI: ["fala avaliada pela correção", "recitação ou leitura para checar pronúncia", "transmissão de mensagem", "exposição sem interlocutor"] },
  AL: { ED: ["reflexão a partir dos textos", "efeitos de sentido"], NI: ["nomenclatura e regras", "correção formal como fim", "classificação de estruturas", "substituição ou transformação", "lista isolada"] }
};

/* ---------- Habilidades: campos de atuação e previsão ---------- */
const CAMPOS_ATUACAO = [
  ["JOR", "Jornalístico-midiático"], ["VP", "Atuação na vida pública"], ["EST", "Práticas de estudo e pesquisa"], ["ART", "Artístico-literário"],
  ["TODOS", "Todos os campos"], ["DECL", "Declarado pelo professor"], ["NID", "Não identificável"]
];
const CAMPOS_TEXTO = [["JOR", "Jornalístico-midiático"], ["VP", "Atuação na vida pública"], ["EST", "Práticas de estudo e pesquisa"], ["ART", "Artístico-literário"], ["NENHUM", "Nenhum campo identificável"]];
const rotCampo = c => ([...CAMPOS_ATUACAO, ...CAMPOS_TEXTO].find(x => x[0] === c) || [c, c || "—"])[1];
const PREVISTA = [["sim", "Sim"], ["nao", "Não"], ["sem", "Sem código"]];
const ORIGEM_COD = [["plano", "Código no plano"], ["redacao", "Atribuído pela redação"], ["sem", "Sem código"]];
const rotPar = (lista, v) => (lista.find(x => x[0] === v) || [v, v || "—"])[1];

/* ---------- Perguntas por plano ---------- */
const ARTICULACAO = [
  { c: "I", n: "Integrada", d: "As práticas se organizam em torno de um mesmo texto, gênero ou situação, e ao menos duas se articulam a partir desse elemento comum: uma serve à outra.", ex: "Os tópicos anotados da palestra são a base da produção textual." },
  { c: "PI", n: "Parcialmente integrada", d: "Há relação identificável entre as práticas, sem que ela se organize em torno de um texto ou gênero comum; o texto comum só fornece material.", ex: "Leitura de crônica seguida de exercício com adjetivos retirados da própria crônica (Quadro 5)." },
  { c: "FR", n: "Fragmentada", d: "As práticas aparecem sem relação identificável entre si.", ex: "Leitura de um conto, ditado de palavras e exercício de pontuação com frases soltas." }
];
const rotArtic = c => c === "NA" ? "Não se aplica" : (ARTICULACAO.find(x => x.c === c) || { n: c || "—" }).n;
const VINCULOS = [
  { c: "v1", n: "Habilidade → objeto", d: "O objeto registrado corresponde ao conteúdo, conceito ou processo que a habilidade enuncia." },
  { c: "v2", n: "Objeto → conteúdo", d: "O conteúdo é recorte ou detalhamento do objeto que o antecede no mesmo campo do plano." },
  { c: "v3", n: "Conteúdo → atividade", d: "A atividade trabalha o conteúdo e mobiliza a ação prevista no verbo da habilidade (conteúdo e verbo = vinculado; só um dos dois = parcialmente vinculado)." }
];
const ESTADOS = [["V", "Vinculado"], ["PV", "Parcialmente vinculado"], ["NV", "Não vinculado"], ["NVER", "Não verificável"]];
const rotEstado = c => rotPar(ESTADOS, c);
const PIOR = { V: 0, PV: 1, NV: 2 };
const CADEIA = { CF: "Cadeia fechada", CP: "Cadeia parcialmente fechada", CR: "Cadeia rompida", NVER: "Cadeia não verificável" };
const RELACAO = { A: "Aproximação", AP: "Aproximação parcial", D: "Distanciamento", T: "Tensão", SR: "Sem relação calculável" };

const REFERENCIAS = [
  "Bardin, L. (2016). Análise de conteúdo. São Paulo: Edições 70.",
  "Brasil. Ministério da Educação. (2018). Base Nacional Comum Curricular. Brasília: MEC.",
  "Santa Catarina. Secretaria de Estado da Educação. (2019). Currículo base da educação infantil e do ensino fundamental do território catarinense. Florianópolis: SED.",
  "Geraldi, J. W. (2012). O texto na sala de aula. São Paulo: Ática.",
  "Cohen, J. (1960). A coefficient of agreement for nominal scales. Educational and Psychological Measurement, 20(1), 37–46."
];
