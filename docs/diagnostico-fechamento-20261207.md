# Diagnóstico de uso, desempenho e acessibilidade · 07/12/2026

Desenvolvimento do website · ORG-FECHAMENTO-20261207-r7 · C e PL-11. Ensaio isolado às 21h18 de Cuiabá. Referência v63, implementação `86d9626`. Candidata do lote B `6e9213c`. A publicação é verificada separadamente pela integração. Sem dados de participantes, mudanças de fluxo, telemetria, cache adicional ou ajustes de frequência.

## Resultado executivo

- **008, esforço médio.** A escolha troca a estimativa para os palpites existentes. A sugestão só substitui o rascunho após aplicar. O teste reproduz os estados, mas a causa da dificuldade relatada e sua frequência exigem observação com jogadores.
- **009, esforço baixo na explicação e médio para alterar a apresentação.** No suíço, o nome derivado do nick pode aparecer sem criação de modelo avulso. A configuração padrão já é personalizada. Nos playoffs, o primeiro modelo disponível no aparelho limpo foi o Neutro. Não renomear nem inferir intenção a partir dos pesos.
- **012, esforço médio na medição e alto na recuperação independente.** Medição local realizada. O maior custo isolado da expansão é recuperar a chance inicial por simulação. Reutilizar a proteção do lote A. Recuperação fora da máquina exige ensaio próprio, custódia autorizada e reconciliação das escritas posteriores.
- **PL-11.** Passaram os percursos automatizados na candidata. A validação por voz em leitor real continua pendente. Os ensaios em viewport móvel usam Chrome de computador.

## 008 · O que o jogador consegue fazer

| Passo observado | Resultado na candidata, 390 e 1280 px |
| --- | --- |
| Modelos → comparar em MD5 | No Personalizado inicial, G2 51,3% e NIP 48,7%. A comparação é da série entre duas equipes. |
| Mistura e ajuste da primeira equipe | Com Valve em 77 pontos e ajuste individual de +9 p.p., 61,6% e 38,4%. O peso 77 persistiu ao ir ao Stage 1 e voltar aos playoffs. São dois ajustes em conjunto, sem atribuir efeito individual. |
| Usar no cartão | A Inicial recebeu o Personalizado. O diálogo de sugestão abriu com zero escolhas aplicadas. |
| Aplicar ao rascunho | Oito escolhas no exemplo, incluindo o terceiro lugar. A chance do conjunto dos três desafios ficou em 24,4%. |
| Alterar a referência e voltar | O mesmo cartão passou a 26,9% no Valve e voltou a 24,4% no Personalizado. Os oito palpites e o modelo voltaram intactos após mudar a fase. |
| Salvar | O aceite e a confirmação por leitura continuam separados da aplicação da sugestão. Testados no banco descartável. |

**Hipótese.** Duas porcentagens com bases diferentes e três verbos próximos podem sugerir que trocar de modelo também troca os picks. A separação vertical entre seleção e simulação no celular pode aumentar a dúvida. Os números não medem compreensão. A função da sugestão segue D1, com o bronze subordinado.

**Verificação com jogadores ainda necessária.** Em computador e celular, pedir sem explicar o caminho que a pessoa estime o próprio cartão com outra referência, gere uma alternativa sem aceitá-la e indique qual versão ficou registrada. Anotar só a etapa em que hesitou, a previsão do que o clique fará e o resultado observado. Repetir com a mistura e o ajuste de uma equipe. Sem registrar nomes, telas ou dados pessoais. Se a confusão ficar em uma ação, preferir ajuda local. Se persistir entre páginas, testar antes uma prévia com ações explicitamente separadas.

## 009 · Origem dos nomes e versões

| Caso | Evidência e interpretação |
| --- | --- |
| Suíço padrão sem visitar Modelos | `state.js/newDraft` começa em `custom`, com 20 por base disponível, confiança 100 e bônus zero. Quando uma base está indisponível, aplica-se a regra de omissão. `models.js/modelName` produz “Modelo + nick” para `custom`. Um cartão S1 fictício inserido com esse padrão apareceu como “Modelo QA 0” sem publicar modelo avulso. A inserção recompôs o passado em memória, sem reabrir a fase. |
| Aparelho novo nos playoffs | `playoff-home.js` usa edição, rascunho, pedido explícito e primeiro modelo disponível. No perfil limpo selecionou Neutro 50/50. `playoff-models.js/newMix` inicia a mistura separada em 20 por referência disponível e IA em zero. |
| Modelo publicado e mistura intencional | Publicado separadamente via `/api/models` no ensaio. O cartão da Inicial passou pela confirmação de D1 e releitura de `/api/cards` na revisão 1. A configuração no cartão inclui pesos, ajustes e versões de bases. O cartão tem identidade e revisão próprias. |
| Edição com preset | Editar o cartão de teste para HLTV → revisão 2 → reabrir o mesmo link do Ranking exibiu Ranking HLTV. O rótulo da consulta acompanha a revisão. |
| Cartão seguido e link compartilhado | No S1, QA 0 personalizado → Valve local → QA 1 neutro → QA 0 Valve. A recarga retomou Valve. A URL explícita de simulação de QA 0 voltou ao modelo do cartão. `follow-card.js` e `app.js` separam a preferência de acompanhamento, a simulação local e o registro público. |

O nome é apresentação. A API do modelo avulso e a versão de cálculo no cartão têm finalidades distintas. A edição da fórmula não identifica sozinha a mistura. Duas configurações de mesma versão, com bônus diferentes, geraram matrizes diferentes. Uma opção futura é indicar “Configuração do cartão” junto da consulta, reservando indicação de publicação avulsa a uma evidência própria. Não classificar automaticamente pesos iguais como falta de personalização.

## PL-11 · Evidência de acessibilidade

- Geral → oitava linha → Ver cartão → Voltar. Na referência a linha permanecia aberta e visível, mas o foco se perdia. Em 390 e 1280 px a candidata restaurou o mesmo link por ID e a linha permaneceu aberta e visível.
- Atalhos R1–R5 e Final com Enter e Espaço alternados a 390 px conservaram foco e estado pressionado. O destino final ocupou x=181–357. Ao tocar no link do chaveamento para a simulação, o painel `#resultado` recebeu foco a y=0 com mesmo cartão e modelo.
- Na árvore de acessibilidade do Chrome, a comparação suíça informa “MD1 · Chance de FlyQuest vencer Eternal Fire”, seguida por Neutro 50/50 e 50,0%. O comparativo do mata-mata informa “MD5 · G2 Esports · Ninjas in Pyjamas” com modelo e percentuais de ambos. A linha recolhida no celular traz equipe e força pessoal. Em desktop traz os nomes das bases e valores. **Ainda falta** ouvir a navegação, troca de formato e atualização dos números com leitor real, por exemplo NVDA e TalkBack. A árvore não demonstra pronúncia nem ordem de anúncios ao vivo.
- Liquid derrotada na agenda. O filtro genérico do perdedor anulava o filtro claro do escudo. O ensaio renderizou o SVG da aplicação com filtros computados e opacidade 0,72 sobre a superfície #191f23, em elemento sintético com as classes da agenda. Contraste máximo dos pixels passou de 1,08:1 para 8,09:1. É uma amostra do interior do símbolo. Não certifica cada borda nem o site inteiro.

## 012 e SUG-02 · Linha de base comparável

[Executar o roteiro](../scripts/qa-fechamento-c.mjs) com `node scripts/qa-fechamento-c.mjs`, Node 24, Playwright disponível em `PLAYWRIGHT_MODULE` ou na resolução local e Chrome em `CHROME_PATH`. Indicar em `STUDY_JSON` o arquivo validado da edição de 07/12 se estiver fora da árvore de trabalho esperada. Requer o commit de referência no Git. O roteiro lê os recursos diferentes de `dist` da v63 para comparação. A API é a mesma nos dois braços. Não faz checkout nem publica.

Windows, Ryzen 7 5800X3D, Node 24.21.0, Chrome 158.0.8127.108 sem janela, 390 × 844 com toque emulado, sem limitação de CPU. Rede local 127.0.0.1 sem latência injetada, acesso externo bloqueado, SQLite em memória. Três perfis limpos por versão, duas passagens sequenciais por perfil, ordem entre versões alternada. O interceptador do navegador desabilita o cache HTTP. A segunda visita mede reaproveitamento do contexto e inicialização, sem representar o cache da hospedagem. Dez cartões fictícios S1 com as 33 séries concluídas. Nenhum cartão de playoff durante a medição. Agenda pré-jogo de ensaio e fontes congeladas com idade inicial zero no relógio da API.

Tempos em milissegundos, mediana (mínimo–máximo). As três primeiras linhas começam na navegação de cada tela e terminam na mutação do DOM, sem esperar pintura ou imagens. As duas de expansão começam no evento de clique. A simulação inclui despacho, inicialização e retorno do worker. A duração da requisição já inclui processamento da API. A parcela após resposta inclui JavaScript, dependências pendentes e atualização do DOM. Não somar medianas.

| Marco | v63 · 1ª | v63 · 2ª | Candidata · 1ª | Candidata · 2ª |
| --- | ---: | ---: | ---: | ---: |
| Geral, 10 linhas | 91,1 (88,8–92,2) | 51,9 (48,5–53,8) | 95,6 (91,9–98,1) | 52,5 (51,5–55,4) |
| Chances atuais, S1 | 69,7 (69,5–73,6) | 56,5 (55,5–195,6) | 73,3 (72,6–75,5) | 54,1 (53,8–61,2) |
| Agenda dos playoffs | 59,6 (58,2–68,2) | 57,8 (55,3–58,2) | 64,8 (64–68,8) | 59,8 (56,3–61,2) |
| Expandir, mostrar detalhes | 0,6 (0,5–0,6) | 0,3 (0,3–0,3) | 0,5 (0,5–0,6) | 0,4 (0,4–0,5) |
| Expandir, chance inicial pronta | 123,9 (122,3–138,3) | 111,7 (110,6–112,4) | 126,4 (122,2–130) | 115 (110,7–117,2) |
| Worker da chance inicial | 123,5 (121,9–137,8) | 111,5 (110,3–112,1) | 126 (121,8–129,4) | 114,7 (110,4–116,9) |
| Geral, processamento API | 2,2 (1,4–3,5) | 1,4 (1,3–1,8) | 1,5 (1,4–1,7) | 1,4 (1,3–1,4) |
| Geral, requisição completa | 4,8 (3–5) | 3,1 (3–4,6) | 3,5 (3,2–4,1) | 3,1 (3–3,1) |
| Geral, após resposta | 16,2 (15,8–16,9) | 1,4 (1,3–4,5) | 16,9 (15,9–18,5) | 1,3 (1,3–1,4) |
| Chances, processamento API | 0,7 (0,6–0,9) | 0,7 (0,7–0,9) | 0,7 (0,6–0,9) | 0,8 (0,7–0,9) |
| Chances, requisição completa | 2,4 (2,1–2,5) | 2,9 (2,6–3,1) | 2,1 (2,1–2,4) | 2,3 (2,1–3,1) |
| Chances, após resposta | 13,5 (13,3–16,7) | 3,4 (3,3–4) | 14,7 (14,2–17,8) | 3,6 (3,4–3,7) |
| Agenda, processamento API | 0,5 (0,4–0,6) | 0,4 (0,4–0,4) | 0,5 (0,4–0,5) | 0,4 (0,4–0,7) |
| Agenda, requisição completa | 3,3 (2,9–4,1) | 3,4 (3,4–3,6) | 3 (2,4–3) | 5,3 (2,1–5,5) |
| Agenda, após resposta | 6,4 (5,8–7,2) | 1,3 (1,2–1,8) | 6,8 (1,6–8,4) | 1,6 (1,5–1,8) |

A chance atual de S1 já estava decidida por resultados. A expansão pede a chance **inicial**, simulada em segundo plano pelo worker com 12 mil caminhos. Mediana de 126 ms na primeira visita da candidata, com o detalhe disponível antes do cálculo. A dispersão inclui uma passagem de 195,6 ms na v63. A amostra não estabelece regressão, ganho de cache ou latência de produção. Para estimar o custo no mundo real, repetir em telefone físico com rede observada e cartões ainda em disputa. Não comparar este ensaio com um ranking de chances ativas sem controlar o número de partidas abertas.

### Recuperação e portabilidade

Reutilizar a [validação de recuperação e retorno](validacao-playoffs-20261207.md), o [ensaio de participação](../scripts/participation-backup.js) e a atualização operacional do lote A. A evidência anterior de restauração dos registros de participação e o retorno sintético com escritas posteriores cobrem riscos diferentes. A medição acima usa banco efêmero e não constitui prova de recuperação dos campos internos ou da disponibilidade de chaves em outro equipamento.

1. Em equipamento independente e por um responsável legítimo, recuperar uma cópia íntegra cifrada, chave por canal independente, schema, versão publicada e configuração segura, sem depender do perfil original. Confrontar as contagens e a integridade dos campos de agenda e ativação com o relatório A da mesma data.
2. Recriar sem rede externa as edições S1–S3 e playoffs, elencos, cortes, estudos e fórmulas. Validar vínculos, revisões e remoções, pontuação D1 e cartões por fase. Preservar o projeto Sites, banco, domínio, rotas `/`, `/modelos`, `/partidas`, `/ranking`, `/regulamento.html`, parâmetros de fase, edição e simulação, fragmentos de cartões e APIs. Preferências e recibos do navegador têm ciclo próprio, sem transportar chaves pelo Git.
3. Ensaiar em cópia a reconciliação por ID e revisão de escritas posteriores, inclusive remoções, conferir leituras e comparar as classificações. Na reversão, conservar banco corrente e voltar o código compatível. Não substituir escritas recentes por snapshot anterior. Qualquer migração física permanece com Strategic Reconciliation, sob autorização e janela específicas.

## Recomendações por ID

| ID e esforço | Evidência | Encaminhamento |
| --- | --- | --- |
| SUG-01 · baixo | Trocar de modelo muda a chance sem alterar picks. Aplicar sugestão muda o rascunho. | Testar ajuda por botão adjacente, foco ou toque no celular e no computador. Exemplo “Calcula a chance dos seus palpites. Para trocar os picks, aplique uma sugestão.” Manter prazo, nick e confirmação visíveis. |
| SUG-02 · médio | Medição reproduzível em duas visitas, com separação acima. | Repetir nos mesmos marcos em telefone real de um voluntário. Sem telemetria persistente. |
| SUG-03 · baixo para diagnóstico | Com a fonte simulada retornando 503 após 240 s na janela ativa, a tentativa avançou 240 s, a consulta válida manteve seu horário e a agenda indicou atraso. | Distinguir tentativa, leitura válida, alteração do conteúdo e resultado confirmado pela PGL. Uma resposta igual pode ser válida. Uma alteração de placar auxiliar não confirma o vencedor. A hora da última mudança não é dedutível de uma leitura isolada. Nenhum painel novo. |
| SUG-04 · médio | O cache suíço existente despachou cumulativamente 1/1/2/3/4/5/6/6 tarefas para primeira leitura, repetição, revisão nova, modelo com revisão nova, edição nova, resultado, correção e troca artificial de modelo sem revisão. | A invariável é trocar a revisão ao mudar o modelo. O último cenário de laboratório burlou essa invariável e reutilizou a conta. Não ampliar cache. Antes de qualquer extensão, testar também identidade do cartão, edição, versão de fórmula, configuração completa, resultados corrigidos e versão do cálculo. A prova isolada de identidade separou sete variações. |
| SUG-05 · médio | O mural já limita consulta periódica à tela ativa e visível. A agenda futura distingue janela ativa de 15 s e distante de 30 minutos. A idade da fonte independe do tempo de resposta local. | Manter frequência. Não houve medição de economia de leituras com preservação do tempo de detecção de correções e retomada após falha. |

Nenhuma decisão de D1 foi reaberta. O trabalho observacional com jogadores, a escuta por leitor de tela e o teste independente de recuperação não são inferidos dos resultados automatizados.
