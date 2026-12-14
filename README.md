# Codificador de Planos de Aula

Instrumento de análise de conteúdo (Bardin) para codificar planos de aula de Língua Portuguesa dos anos finais do Ensino Fundamental, à luz do Currículo Base do Território Catarinense (CBTC).

Pesquisa de mestrado *Do documento à prática: concepções de linguagem em planos de aula de professores de Língua Portuguesa à luz do CBTC*, PPGEd/Unoesc, linha Processos Educativos. Mestranda: Nilma Lutz. Orientadora: Profa. Dra. Erone Hemann Lanes.

Versão 0.9.0-revisao · livro de códigos v3.1 (13/12/2026).

## Como usar

Abra a página pelo endereço do GitHub Pages deste repositório. É uma página única, sem servidor e sem cadastro.

1. **Novo plano.** Corpus: P01-2026/1 a P06-2026/2 (escola e ano saem da Tabela 1 do projeto). Calibração: CAL01, CAL02…
2. **Plano.** Datas, número de aulas, texto do plano já anonimizado e a confirmação da anonimização.
3. **Trechos.** Selecione no texto cada habilidade, objeto de conhecimento, conteúdo e segmento do caminho metodológico, e responda às perguntas de cada um.
4. **Perguntas do plano.** Textos de referência e campo de atuação, articulação entre as práticas e vínculos da cadeia de tradução para cada habilidade.
5. **Fechamento.** Descrição do registro por prática, unidade de registro representativa e síntese. Ao finalizar, o plano recebe um número de registro, fica travado e é selado.
6. **Gerar ZIP final.** Um JSON por plano, as versões substituídas, o manifesto e as tabelas CSV (Quadro 6, Quadro 7, segmentos, habilidades, cadeia, vínculos, textos) para o Excel em português.

O Codificador não sugere códigos: quem escolhe é a codificadora. A tabela de referência (BNCC e CBTC) fica disponível só para consulta.

## Onde ficam os dados

Neste endereço, os dados ficam **só no navegador** de quem codifica. Limpar os dados do navegador apaga os planos. Por isso:

- baixe o JSON de cada plano assim que finalizar;
- faça **Backup** ao fim de cada sessão;
- para trocar de computador, use **Importar** com o backup.

Nenhum plano é enviado a servidor. Os textos dos planos nunca devem ser colocados neste repositório.

## Leis de integridade

1. O trecho é literal, recortado do texto pela seleção. Trechos não se sobrepõem.
2. Um plano finalizado é imutável. Corrigir é criar nova versão, com novo número; a anterior vai para o histórico.
3. Um código tem um só plano ativo; um número de registro, um só registro. Nada é gravado por cima, nem ao reunir dados de dois navegadores.
4. Cada registro é selado (SHA-256 do JSON compacto, sem o campo `integridade`). A importação recusa registro alterado.
5. O que pode ser calculado não é digitado.

## Estrutura

| Caminho | O que é |
|---|---|
| `index.html` | A página pronta (gerada por `fonte/build.py`). É o que o GitHub Pages publica. |
| `fonte/src/js/` | Os módulos: configuração e livro de códigos (01), utilidades e selo (02), modelo e regras de cálculo (03), armazenamento (04), arquivos (05), telas (07 a 09), eventos (10), exemplo e início (11). |
| `fonte/src/style.css`, `fonte/src/index.tpl.html` | Estilos e moldura da página. |
| `fonte/dados/` | Tabelas de referência: `bncc.csv` (185 habilidades, 6º ao 9º ano) e `cbtc.csv` (72 habilidades dos Quadros 3 e 4 do CBTC, texto integral). |
| `fonte/test/` | Testes automáticos com Playwright: `smoke.py` (exemplo) e `fluxo.py` (codificar, finalizar, corrigir, recarregar). |
| `docs/` | Livro de códigos. |

## Como gerar a página

Requer Python 3 e Node.js (só para conferir a sintaxe).

```
python3 fonte/build.py
cp fonte/dist/index.html index.html
```

Para os testes: `pip install playwright`, depois `python3 fonte/test/smoke.py` e `python3 fonte/test/fluxo.py` (variável `CHROME` com o caminho do navegador, se não for `/usr/bin/google-chrome`).

## Origem

Arquitetura do Codificador de Pareceres (PIBIC/Unoesc): o motor de registro, selo, armazenamento e arquivos é o mesmo; a metodologia é a desta pesquisa.

## Fontes

- Bardin, L. (2016). *Análise de conteúdo*. São Paulo: Edições 70.
- Brasil. Ministério da Educação. (2018). *Base Nacional Comum Curricular*. Brasília: MEC.
- Santa Catarina. Secretaria de Estado da Educação. (2019). *Currículo base da educação infantil e do ensino fundamental do território catarinense*. Florianópolis: SED.
