# Pedidos e prioridades — Pick'em dos Broxinhas

**Revisão documental ORG-FECHAMENTO-20261207-r7.** Corte operacional: **07/12/2026, 21h02, Cuiabá (UTC−4)**. Reconciliação recebida de Desenvolvimento do website com autorização expressa de Marcos para edição exclusiva dos três registros. Preservada a r6 local, suas origens, decisões, IDs e ressalvas. Última publicação informada e conferida pelo executor: **v63**. Main documental local continua em 628a29b; não é a versão de produção.

## Finalidade e fontes

Esta é a fila oficial e o índice de todos os pedidos, inclusive concluídos. Só o saldo entra no [planejamento ativo](planejamento-stage-2-e-playoffs.md). Ideias e hipóteses permanecem em [propostas-de-melhoria.md](propostas-de-melhoria.md). D1–D5 não foram reabertas.

| Referência | Evidência e limite |
| --- | --- |
| E0 · [Histórico oficial](historico-do-projeto.md) | Entregas anteriores v57–v60 e aceites de 001–006 e PL-01–05. Desenvolvimento mantém o histórico; esta revisão não o edita. |
| E1 · [Aceite Eixo Central](../../playoffs-d1/docs/aceite-eixo-central-20261207.md) | Aprovação definitiva de Partidas, recuperação, aviso e autorização da virada; v61/6e148d9 publicada 19h00 e aberta 19h01. Quatro páginas 1440/390, 27 registros suíços e três modelos preservados. |
| E2 · [Referências dos playoffs](../../playoffs-d1/docs/modelos-playoffs-20261207.md) | v62/7d2813e às 19h23: referências e Personalizado testados e verificados. Seletor A/B apenas em isolamento, commit 684d5d6. |
| E3 · [IA dos playoffs](../../playoffs-d1/docs/ia-playoffs-20261207.md) | IA regional ativada na mesma v62 às 19h38min24s; API às 19h39min58s; preservação de 28 registros e três modelos, cartão Valve revisão 1 e configuração completa antes/depois. Empate no objetivo D1 preserva a ordem vigente; média de pontos não substitui o objetivo. |
| E4 · Retorno expresso de Desenvolvimento e histórico oficial atualizado | Primeiro cartão real confirmado às 19h37 na v62; prova de persistência/consulta, **não da UX do primeiro envio**. v63 publicada 07/12 às 20h12min59s: commit local 455f773, fonte Sites 4645bea3f5ed0c4af11c4a233bddac5ee3c95ff2, implantação appgdep_6b174b7f1fa48191b6e042afc7840793. Aceite expresso do visual da tabela; 114 testes e 16 larguras locais. Produção 20h13min51s em 1440/768/390/320: dez linhas, 13 ausências, um zero, foco/mouse/toque, detalhe mobile e IA verificados. |
| E5 · [Histórico técnico do executor](../../playoffs-d1/docs/historico-do-projeto.md) | Worktree lido até a ativação da IA; histórico oficial relido após atualização concorrente de Desenvolvimento com v63, baixas e conferência pública de 21h02. Histórico e conferência Git seguem sob sua custódia. Commits locais 6e148d9, 7d2813e, 684d5d6 e 455f773 conferidos como objetos Git; publicação/QA atribuídos ao executor, sem nova auditoria por este chat. |
| E6 · [Encaminhamento dos lotes](encaminhamentos/fechamento-major-20261207.md) | Documento e prompts preparados por Desenvolvimento e lidos na conferência final. Estado: **preparados para o proprietário, não enviados para iniciar os lotes**. Este recebimento documental pelo organizador não é execução dos lotes nem recebimento pelos demais chats. Mesmos lotes A–E do plano. |
| E7 · [Mapa e plano de arquivos](../../../docs/strategic-revision/transition/filesystem-and-context.md) | Levantamento e plano prontos. Migração física não executada: ensaio, autorização e janela pendentes, sob Strategic Reconciliation. |

**Conferência posterior E0, 21h02:** quatro páginas em leitura com escritas bloqueadas, IA ativa, seletores nativos e ausência das propostas A/B em produção; Geral ainda com jargão, links na mesma guia e expansão textual. Retrospectivas S2 (Stage 3/revisao/RETROSPECTIVA-STAGE-2.md) e S3 (Playoffs/retrospectiva/RELATORIO.md) identificadas pelo histórico; reutilizar no lote D, não solicitar balanços já existentes. Registro técnico/Git mantido pelo executor.

Os eventos antigos conservam seus horários: às 19h05 havia 27 registros suíços e zero cartões dos playoffs; a leitura posterior de 28 registros não invalida aquele corte. Nenhum dado privado, recibo individual, segredo ou cópia do banco foi arquivado nesta fila.

[D1–D5](../../../docs/strategic-revision/transition/owner-decisions.md) governam o escopo. O [roteiro entre áreas](../../../docs/strategic-revision/unified-roadmap.md) preserva um corte anterior; as atualizações operacionais estão aqui. Não manter listas concorrentes em review ou worktrees. Este documento não cria automações ou execução em segundo plano.

## Regras da fila

### Prioridade

- **P0 — Incidente confirmado:** falha que impeça participar, permita gravar fora do prazo, altere picks salvos, associe pessoa/fase errada ou corrompa a apuração. Interrompe a fila. O 006 foi reproduzido como falsa confirmação de salvamento.
- **P1 — Compromisso do campeonato:** fechamento, dados, modelos, transição de fase, pontuação e preservação do histórico. Executar segundo a janela e as dependências.
- **P2 — Qualidade e usabilidade:** aceites pendentes e melhorias que reduzam dificuldade de uso, desde que não atrasem P1. Uma falha descoberta pode justificar promoção a P0/P1.
- **P3 — Evolução posterior:** recursos de celebração, arquivo ampliado e compartilhamento. Preparação possível antes; entrega conforme decisão e disponibilidade.

### Estados e evidência

Registrar o grau de entrega de cada item como **Solicitado**, **Planejado**, **Em execução**, **Implementado**, **Testado**, **Publicado** ou **Verificado em produção**. Usar **Suspenso** quando o trabalho foi adiado e **Dependente de aprovação** quando falta uma decisão. Especificar o que foi lido em produção e o que foi ensaiado em cópia isolada.

Concluir com data, versão ou commit e evidência proporcional ao pedido. O histórico guarda o relato detalhado; esta fila conserva uma linha de referência. Uma regressão deve ser um novo pedido relacionado ao anterior, preservando o registro da entrega original.

Os pedidos **006–013** foram registrados em 01/12; o próximo identificador livre é **014**. IDs existentes são preservados. PL- são compromissos de planejamento; SUG- são propostas. O 013 corrige a apresentação publicada na v60 e se articula ao 007, sem duplicar a implementação das miniaturas.

Para cada pedido novo: registrar data, objetivo observável, origem, prioridade e motivo, estado, etapa, dependências, responsável pela execução e critério de aceite. Anotar qual entrega seria deslocada se entrar à frente. Propostas não se tornam compromissos de implementação apenas por aparecerem nesta fila.

### Natureza, autorização e custódia

A natureza é independente do estado de entrega. **Requisito aprovado** vincula a execução; **preferência do proprietário** orienta escolhas; **ideia do proprietário** preserva uma oportunidade; **recomendação do assessor** identifica uma alternativa proposta; **fato verificado** exige fonte e limite; **hipótese** aguarda teste; **investigação delegada** autoriza diagnóstico e alternativas, sem autorizar automaticamente a implementação sugerida. Registrar também encaminhamento preparado, recebido e execução separadamente.

**Coordenação confirmada neste chat em 01/12:** Organizar pedidos do site edita exclusivamente esta fila, o planejamento e as propostas no checkout principal. Desenvolvimento do website confirmou execução de `website.md` em checkout isolado desde `e988e13`, nos IDs PL-07/08/09/10 e 007, e mantém o histórico das entregas. O worktree `sites/playoffs-d1`, branch `feature/playoffs-d1`, foi localizado. Isso comprova a separação do checkout, não o isolamento do banco nem testes concluídos. Receber os resultados e testes do responsável antes de promover estados. Não iniciar desenvolvimento duplicado nem sobrescrever estes documentos com cópias antigas do worktree.

**DEC-VIS-20261207 — aceite posterior conciliado:** Marcos aprovou definitivamente Partidas Eixo Central: desktop B de 4b22ac8, pódio acima, Grande Final alinhada às semifinais e terceiro lugar centralizado abaixo; celular com pódio na base. Implementação 4386875 conferida em isolamento e publicada na v61. A escolha está encerrada; não se estende ao Geral/007/013. A direção compacta da Inicial permanece conforme o print 2. O registro anterior de direção visual permanece histórico; os estados posteriores de implementação/publicação são os desta revisão.

**Custódia preservada em 07/12:** permanece válida a atribuição confirmada a Organizar pedidos para fila/plano/propostas e especificações; o histórico e o checkout de implementação continuam com Desenvolvimento. Foram preservadas as alterações locais existentes e o trabalho da candidata. Não houve escrita no código ou no histórico dos devs.

### Requisitos aprovados que orientam a fila

| Fonte / natureza | Requisito e limite | IDs |
| --- | --- | --- |
| D1 · requisito aprovado | Suíço: 1 por acerto exato, até 10/fase e 30 no total. Playoffs: 2 por vencedor correto em cada posição do título (4 quartas, 2 semis, final = 14) e 1 pelo bronze. Máximo 15 na fase e 45 no Major. Adversário errado não anula o vencedor certo na posição, inclusive bronze. Bronze previsto entre os perdedores das semis do próprio cartão. | PL-07/08/13 |
| D1 · requisito aprovado | Geral por pontos, depois contagem bruta de até 10 desafios: 4 participações válidas no prazo (playoffs exige as sete posições do título), 3 desafios de ≥5 nos suíços, e 3 desafios independentes nos playoffs (≥2 quartas, ≥1 semi, campeão). Bronze e passe não somam nem retiram desafios. Empate residual mantém posição; campeões conjuntos dividem prêmio quando aplicável. São equivalentes do site, sem atribuição de conquistas Steam. | PL-07/08/13 |
| D1 · requisito aprovado | Sugerir procura P(acertos ≥5) no suíço e P(≥2 quartas **e** ≥1 semi **e** campeão no mesmo caminho) nos playoffs. Bronze subordinado, sem reduzir o objetivo principal. Pontos esperados, 7/7 e chance de liderar são outras perguntas. Escolhas descendentes compatíveis sobrevivem à edição; incompatíveis são invalidadas. Não prescrever técnica de busca ou tela. | PL-08/10 |
| D3 · requisito aprovado / oportunidade opcional | Amigos primeiro: participar, sugerir, salvar, conferir recibo e competir; aprofundamento voluntário em modelos, misturas, ajustes e cenários. Pesquisa independente é oportunidade futura; não exige três telas nem plataforma neste Major. Não condicionar valor a crescimento comercial. | 008/009/010, PL-11 |
| D4 · requisito aprovado | Preservar cartões, identidades, edições, pontuações, desafios, links e escritas posteriores ao backup. Mudanças grandes podem avançar isoladamente durante o Major; publicação depende de prontidão e janela, não só do tamanho. Reuso visa futuros Majors do grupo. | PL-06/13, 011/012 |
| D2/D5 · autoridade | Ciência investiga com autonomia, preservando congelamento e separação temporal; adoção permanente de metodologia materialmente diferente é do proprietário. O site executa e registra evidências; esta fila consolida estados. Draft substancial, gasto relevante e adjudicação fora das regras só chegam ao proprietário quando houver escolha concreta. | PL-09/10, 010/011 |

A proposta antiga de 37 pontos permanece como evidência histórica no [acervo anterior à decisão](../../../docs/strategic-revision/transition/evidence/pre-transition-strategy.zip); não rege trabalho novo.

## Pedidos recebidos neste chat

Índice completo. **Dev = Desenvolvimento do website; Ciência = Estudo do modelo IA; SR = Strategic Reconciliation.** Concluído encerra apenas o escopo indicado. Prévia, aprovação, teste, publicação e verificação são estados distintos.

| ID · origem / natureza | Status e evidência | Responsável | Dependência / saldo | Aceite |
| --- | --- | --- | --- | --- |
| 001 · Marcos + Editor de fotos; requisito | Concluído, publicado/verificado v57, E0 | Dev | Nenhuma; não reexecutar | Foto final com sete integrantes e enquadramento desktop/mobile conferidos. |
| 002 · Marcos, prints dos banners; requisito | Concluído, publicado/verificado v57, E0 | Dev | Nenhuma | Subtítulo aprovado e banners alinhados em 11 larguras. |
| 003 · Marcos; requisito de texto | Concluído, publicado/verificado v57, E0 | Dev | Nenhuma | “Aberto” nas quatro páginas, sem mudar prazo. |
| 004 · Marcos, print da FUT; defeito | Concluído, publicado/verificado v57, E0 | Dev | Nenhuma | Proporção e alinhamento do escudo em 390/1280. |
| 005 · Marcos + entrega científica S2; requisito | Concluído, publicado/verificado v57, E0 | Dev; Ciência forneceu edição | Nenhuma na integração S2 | sg26-s2-regional-v2-20261127, 16 IDs/120 pares por formato, simulação/mistura e edição preservadas. |
| 006 · Relato de Rukithi encaminhado por Marcos; investigação que confirmou defeito | Correção concluída v58; ensaio de escrita isolado e leitura pública, E0 | Dev | Não reconstruir picks não recebidos; proteção contínua em PL-10/12 | Rascunho separado de recibo, releitura de ID/autoria/revisão/conteúdo, conflito e falha explícitos. |
| 007 · Marcos, prints do Geral e cartão de fase; requisito visual | Parcial: prévias históricas existentes, **007-A nova prévia necessária; 007-B sem aprovação**, lote B | Dev; Marcos aprova draft | Preservar tabela aprovada v63; expansão textual ainda presente, E4 | Uma linha por fase, miniaturas legíveis e acessíveis, draft desktop/mobile aprovado antes de integrar. |
| 008 · requests.md / D3, dificuldade relatada por Marcos; investigação | Delegada, diagnóstico conjunto ainda sem entrega comprovada; lote C | Dev | Percursos com 009/012 e SUG-01/02 | Evidência de uso, causas e alternativas; sem redesign presumido. |
| 009 · requests.md / D3, Personalizado e apelido; investigação | Delegada, mecanismo v59 identificado, diagnóstico amplo pendente; lote C | Dev | Casos compartilhados com 008/006/PL-12 | Explicar padrão/personalização/modelo publicado/cartão; não alterar autoria ou histórico por inferência. |
| 010 · requests.md / D2–D3, interesse de Marcos; oportunidade | Pós-Major **sem prioridade de execução**, lote E | Ciência; Dev avalia produto | Obrigações da edição primeiro; sem plataforma autorizada | Protocolo/piloto leve comparável e custo; adoção material depende de decisão. |
| 011 · requests.md / D4, Hall de interesse de Marcos; investigação | Preparar agora, lote D; galeria ainda não aprovada | Ciência: comparabilidade; Dev: proposta visual | Regras/participantes e PL-13; não bloqueia arquivo mínimo | Limites de comparação e proposta concreta, sem recordes ou normalização presumidos. |
| 012 · requests.md / D4; investigação de engenharia | Parcial: ensaios anteriores válidos; portabilidade pendente; lotes A/C/E | Dev; SR coordena migração de arquivos | E7 pronto; migração exige ensaio, autorização e janela | Diagnóstico medido, recuperação fora da máquina, preservar dados/URLs e escritas posteriores. |
| 013 · Marcos em 01/12 + aceite expresso da tabela em 07/12; requisito | **Parcial, tabela aprovada/publicada/verificada v63**, E4; saldo lote B | Dev | Remover jargão, Saiba mais, expansão vinculada ao 007 | Não reabrir tabela; concluir saldo e verificar desktop/mobile sem perda de estado. |

Evidência comum de 001–005: v57/8eb3e1ca85afa47791e06803b001c09ef870fbfb, 74 testes e preservação dos cartões/modelos/Geral (E0). [Estudo S2](https://singapore-major-pickem-2026-br.marcosvtm.chatgpt.site/stage-2).

## Pedido 006 - Salvamento e edição: correção concluída

**P0 histórico · correção concluída na v58; não é tarefa ativa.** Website Revision reproduziu a falsa confirmação após uma alteração no simulador. A interface conservava a indicação de uma gravação anterior. Agora, editar picks ou parâmetros torna o cartão um rascunho. Uma gravação só recebe confirmação após reler o ID, verificar a autoria e comparar a revisão e o conteúdo. Perda de conexão, resposta perdida, alterações durante o envio, conflito e fechamento têm comportamentos próprios.

O ensaio `node scripts/verify-card-saving.mjs` utiliza uma base isolada. Em 1280 e 390 px cobre criação, revisão no mesmo link, conflito entre abas, recarga com rascunho, falha ou perda da resposta, encerramento, pausa e edição do modelo sem gravar o cartão. Há uma conferência separada dos links e revisões reais das fases encerradas. O relato individual sobre o S2 não permite determinar quais alterações foram enviadas ao servidor. O registro histórico segue a revisão efetivamente recebida.

## Pedido ativo 007 - Miniaturas dos cartões no Ranking Geral

**P2 · lote B · 007-A: nova prévia da expansão; 007-B: integração suspensa até aprovação.** A rejeição dos prints anteriores foi seguida pelo aceite expresso da tabela v63 (E4). Preservar esse visual aprovado, sem reabri-lo; a expansão compacta ainda não tem aceite. Apresentar prévia integrada em 1280/360/390, mantendo as anteriores como evidência. Aplicar as diretrizes de design com este aceite posterior. Aprovações da Inicial, Partidas e tabela não se estendem às miniaturas.

**Objetivo:** ao expandir um participante na aba Geral, mostrar seus cartões de todas as fases em andamento ou encerradas em uma lista compacta. O print 1 define a densidade desejada, uma linha por fase; o print 2 fornece a referência de escudos e acertos de uma fase. Não empilhar cópias completas do cartão detalhado.

### Requisitos do draft

- **Uma única linha por fase**, escudos pequenos e proporcionais, pouco espaço entre fases. Manter reconhecimento das equipes; não distorcer nem cortar logos.
- No suíço, dez escudos em grupos 2 / 6 / 2 com separação discreta ou fundos sutis. **Sem títulos de categorias acima, sem nomes/siglas abaixo e sem textos acima ou abaixo da miniatura.** Nome da fase fica ao lado. Categoria/equipe/estado continuam acessíveis por inspeção, foco ou toque, sem depender exclusivamente de hover ou cor.
- Conservar acerto, erro e em aberto com marcas discretas distinguíveis. Usar picks e resultados oficiais já associados ao cartão; não calcular outra pontuação.
- Proposta inicial: fase à esquerda, miniatura no centro e acertos/acesso ao detalhe discretos na mesma linha quando couber. Modelo, probabilidades, horário e explicações ficam na consulta completa, sem repetir esses textos no resumo. Preservar Ver cartão ou ação equivalente e a visão por fase.
- Miniaturas apenas de fases **em andamento ou encerradas**, com cartão salvo. Fase futura não ganha miniatura; propor omitir sua linha expandida e conservar status na tabela principal. Para fase elegível sem participação, usar o travessão com explicação por clique/toque/foco já aprovado na tabela v63, conforme 013; distinguir ausência de zero válido. Esta especificação substitui o texto visível “Sem cartão” anteriormente previsto.
- Preservar soma, posições, empates, múltiplos participantes expandidos, foco e rolagem durante atualizações.
- Prever playoffs em 4 / 2 / 1 **mais o bronze distinguível**, oito escolhas no total conforme D1. A formulação anterior de sete escolhas descrevia só o título e fica superada neste requisito. Não aplicar 2 / 6 / 2 ao mata-mata nem bloquear a primeira entrega esperando os playoffs. Demonstrar no draft como manter a linha compacta com a oitava escolha.

### Entregas e aprovação obrigatória

1. **007-A — prévia isolada:** apresentar mockup ou protótipo local descartável, sem integrar ao site ou publicar em produção. Mostrar desktop a 1280 px e celular a 360/390 px, com pelo menos dois participantes expandidos e S1/S2. Incluir exemplos de fase em andamento, ausência e densidade com três/quatro fases; identificar dados demonstrativos e não inventar picks reais.
2. Manter uma linha por fase também na proposta mobile. Se os dez escudos não couberem legivelmente, mostrar no draft a alternativa e seu efeito (por exemplo, rolagem horizontal restrita à faixa). Não decidir silenciosamente por quebra em várias linhas ou escudos ilegíveis. Uma segunda variante só é necessária para resolver um conflito concreto.
3. **Aguardar aprovação explícita do usuário sobre o draft concreto.** Inclusão na fila ou aprovação do planejamento não aprova o desenho. O usuário pediu essa etapa antes da implementação.
4. **007-B — implementação após aprovação:** usar componente/dados/IDs/apuração existentes. Buscar detalhes ao expandir e reaproveitar respostas; as miniaturas não devem disparar simulações para todas as pessoas/fases. Revalidar PL-11 no mesmo componente e preservar consulta completa.
5. **Aceite:** entrega corresponde ao desenho aprovado; miniaturas reproduzem picks/estados; layout compacto legível no desktop/mobile, sem regressão da FUT; links, teclado/toque e expansão funcionam; nenhuma mudança de pontos/modelos/cartões. Registrar separadamente prévia apresentada, aprovação e publicação.

**Evidência local da prévia anterior** · [1280 px](../../../docs/strategic-revision/drafts/ranking-1280.png), [390 px](../../../docs/strategic-revision/drafts/ranking-390.png) e [quatro fases, 360 px](../../../docs/strategic-revision/drafts/ranking-quatro-fases-360.png). Referências preservadas, sem aceite registrado; quatro fases usa dados demonstrativos. A proposta histórica para avaliação era `transition/previews/playoffs-d1.html`, vinculada acima.

**Investigação de apresentação delegada ao site, no mesmo 007:** distinguir ausência, zero válido, desafio indefinido/ainda possível, perdido, cumprido e sem evidência. Mostrar pontos e desempate com detalhamento acessível, sem textos sobre/abaixo das miniaturas. Moeda/progresso continua ideia. As prévias históricas estão disponíveis; a expansão exige nova prévia e aprovação. A tabela v63 já foi aprovada separadamente. **Atualização PL-07/v60:** Desenvolvimento reportou 20 créditos históricos S1+S2 (17 participações + 3 êxitos), 8/9 cartões e 23/38 acertos conferidos em produção por leitura. A trilha técnica fica no histórico do executor; hashes isolados não provam tempestividade. Classificação v59 S1/S2 arquivada conforme retorno; picks históricos preservados.

## Pedido 013 · Corrigir hierarquia e linguagem do Ranking Geral

**P2 · lote B · parcial.** Origem: pedidos expressos de Marcos em 01/12 e aceite expresso do visual da tabela em 07/12. Dev executa; evidência E4. Requisitos aprovados não equivalem à aprovação de toda a expansão.

**Concluído na v63:** Pontos centralizado e destacado, Desafios secundário e travessão explicativo nas células sem cartão, distinguindo ausência de zero. Implementação 455f773; publicação e conferência E4. Preservar esse visual aprovado; não solicitar nova escolha da tabela nem trocar o travessão por X sem motivo/decisão.

**Saldo executável:** retirar “Reapuração D1” e processos internos da interface; apresentar “Saiba mais” junto de “Atualizar”, com regulamento em nova guia sem recarregar o ranking/perder estado. Links públicos devem ter nomes compreensíveis. Preservar regra, classificação, evidências e arquivos históricos. Essas correções fechadas já foram solicitadas e não dependem de reabrir o design.

**Saldo dependente de draft:** expansão textual continua; substituí-la via 007-A/007-B por histórico compacto, sem pilha de modelo, envio e desafios. Nova prévia integrada ao visual aprovado, desktop 1280 e celular 360/390, duas pessoas expandidas, três/quatro fases, ausência/zero/futuro e empates. Integração das miniaturas apenas após aceite explícito. Aprovação da tabela ou do Eixo Central não aprova 007.

**Aceite do saldo:** linguagem de participante, nova guia, foco/toque/teclado e preservação de expansão/rolagem; miniaturas conforme draft aceito, picks e pontos inalterados. Consultar [diretrizes de design](diretrizes-de-design.md), aplicando a aprovação posterior da tabela onde o registro antigo ainda descreva escolha pendente.

## Índice dos compromissos PL-01–13

Origem comum: planejamento do campeonato registrado em 27/11, revisão operacional/Website Revision de 01/12 e D1–D5. A divisão antiga agrupou PL-01/04/05 na apuração e PL-02/03 na preparação/estudo S3; conserva-se esse vínculo, sem inventar novas subentregas.

| ID · escopo / origem complementar | Status e evidência | Responsável | Dependência / saldo | Aceite |
| --- | --- | --- | --- | --- |
| PL-01 · apuração suíça, grupo PL-01/04/05 | Concluído para a apuração S1/S2, E0 | Dev; Ciência recebe dados | Nenhum saldo desta apuração; retrospectiva S2 existente conforme E0 atualizado | 66 séries, 17 cartões, edições e somas conciliados. |
| PL-02 · preparação S3, grupo PL-02/03 | Concluído, v58/v59 verificada, E0 | Dev | Nenhuma para abertura/integração entregue | 16 times e 33 MD3 confirmados, prazo e edição preservados. |
| PL-03 · modelos S3, grupo PL-02/03 | Concluído, IA v59 verificada, E0 | Dev; Ciência forneceu edição | Nenhuma para integração; balanço científico tem dono próprio | Matriz congelada idêntica, cartão anterior preservado. |
| PL-04 · apuração suíça, grupo PL-01/04/05 | Concluído para a apuração, E0 | Dev; Ciência avalia previsões | Nenhum saldo desta apuração; reutilizar retrospectiva existente em PL-13 | Cartões/revisões/edições e acertos S1/S2 conferidos. |
| PL-05 · apuração/Geral, grupo PL-01/04/05 | Concluído para a apuração, E0 | Dev | Sem tarefa duplicada; final em PL-13 | Empates e ausência por fase conferidos; balanço estatístico separado. |
| PL-06 · fechamento S3 e recuperação; D4 | **Parcial P1**, E1/E3; lote A | Dev; SR coordena dependências | Exportar seis campos completos e testar portabilidade; observação histórica exata do lock S3 indisponível | Recuperação isolada comparável, fora do perfil original, com escritas posteriores preservadas. Duas leituras/restauração de 27 registros (um retirado), três modelos, dez participantes e 99 resultados já verificadas. |
| PL-07 · regra D1 e comunicação | Concluído no escopo regra/divulgação, v60 + E1 | Dev: regulamento; organizador: aviso | Nenhuma nova escolha D1; não repetir aviso | Publicação 01/12 18h17, 20 créditos históricos; PL-07-COM comprovado 07/12 18h53 antes da abertura. |
| PL-08 · cartão, simulação e visual playoffs; direção de Marcos | **Parcial**, núcleo e Eixo Central aprovados/testados/publicados/verificados v61; E1/E2 | Dev; Marcos decide seletor | **Saldo: seletor A/B isolado 684d5d6, A referência, sem aceite expresso ou produção**; decisão separada do lote B | Não reabrir desktop B 4b22ac8/mobile; implementação 4386875. Seletor só integra após aprovação concreta e validação. |
| PL-09 · chave, agenda e modelos | Entrega de abertura concluída v61/v62; **operação P1 ativa**, E1–E3; lote A | Dev; Ciência mantém edição | Acompanhar PGL e divergências; primeira quarta 10/12 05h, bloqueio 04h | Agenda revalidada 07/12 18h55; referências/Personalizado verificados, IA regional ativa 19h38/API 19h39. Manual/Neutro independentes. |
| PL-10 · abertura, recibo e prazo | **Parcial P1**, abertura verificada v61; primeiro cartão real confirmado v62 19h37; E1/E3/E4; lote A | Dev | Fechamento real **10/12 04h Cuiabá ainda futuro**; acompanhamento de revisões | Mesmo link/configuração do Valve revisão 1 antes/depois da IA, 28 registros/três modelos; não atesta UX do primeiro envio. Observar lock real, links e dados após prazo. |
| PL-11 · navegação/acessibilidade, revisão anterior | Parcial, QA das versões não encerra todos os percursos específicos; lote B | Dev | Aproveitar 013/007; repetir só lacunas ou superfícies alteradas | A→B→A entre cartões/fases/modelos, retorno mobile, atalhos de rodada, associação de percentuais ao leitor de tela, contraste Liquid. |
| PL-12 · correção de identificação, revisão anterior | Planejado, sem aceite específico comprovado; lote A | Dev; organizador adjudica caso real | Ensaio isolado e procedimento, vinculado a 006/009/012 | Conflito pessoa/fase, picks/edição/horário/link preservados; corrigir produção só diante de caso confirmado e autoridade aplicável. |
| PL-13 · encerramento e arquivo, D1/D4 | **P1 preparar agora; apuração/publicação final aguardam jogos**, lote D | Dev; Ciência: balanço congelado | Resultados oficiais finais; SUG-06–09 opcionais não bloqueiam arquivo | Soma das quatro fases, até 45 pontos, dez desafios separados, empates/prêmios D1; cartões/edições/regras/links/revisões e recuperação preservados. |

**Proteção e ressalvas PL-06:** as quatro agendas, a edição S2 e o registro de reconstrução foram truncados pela leitura da hospedagem. A cópia validada não é exportação nativa integral. DPAPI depende do perfil Windows. Marcos autorizou especificamente abrir no mesmo banco sem migrações com essa limitação; não autorizou restauração destrutiva, perda de escritas ou migração física. A preservação dos 28 registros na ativação da IA não elimina essas pendências.

**Evidência histórica preservada:** ensaio 2d8a9b8: 100/100 testes, 65.536 combinações, caso 9/15 + três desafios, rollback/restauração 5/5 incluindo duas revisões posteriores. v60 manteve 23 registros/três modelos idênticos na leitura pós-publicação. São cortes anteriores, não tarefas a repetir nem prova do futuro lock. Máximo: 45 pontos e dez desafios separados, nunca 55 pontos.

**Fontes e contingência:** Liquipedia recusou o uso para previsões em 30/11; PGL segue fonte esportiva. Conservar última apuração íntegra em divergência. A antiga contingência S3 era proposta condicionada ao organizador, com canal único, recibo e revisão completa antes do prazo; não foi ativada por esta fila nem autoriza recebimento tardio. Eventual contingência playoffs exige escopo e comunicação próprios antes do prazo.

### PL-07-COM · divulgação comprovada e autorização de abertura

**Comprovado:** organizador enviou o comunicado final no grupo de WhatsApp em **07/12/2026 às 18h53 Cuiabá**. A prova original permanece no chat com o organizador; [aceite-eixo-central-20261207.md](../../playoffs-d1/docs/aceite-eixo-central-20261207.md) identifica o comprovante. Registro público limitado a canal, responsável, horário e conclusão; sem print privado, identificação de membros ou conteúdo do banco. Não se presume leitura individual. A consulta preliminar anterior não foi usada como comprovante.

O envio antecedeu a publicação às 19h00 e a abertura às 19h01. O comunicado informou a regra, o terceiro lugar opcional de um ponto, o prazo e o acesso ao regulamento. Às 19h05 ainda não havia cartão de playoffs; o primeiro real foi confirmado às 19h37 na v62 (E3/E4), depois do aviso. A persistência/consulta está comprovada; a UX do primeiro envio não foi observada. Não criar outro pedido nem reenviar aviso automaticamente.

**Autorização expressa registrada:** após conhecer a limitação da leitura do banco, Marcos autorizou publicar e abrir com a recuperação da participação validada, no mesmo projeto/endereço/banco, **sem migrações**. A exportação integral dos seis campos técnicos fica pendente em PL-06; essa exceção substitui sua exigência antes desta abertura, sem declarar exportação concluída. Nenhuma autorização para restauração destrutiva ou perda de escritas novas é inferida.

**Passagem recebida e tratada:** este chat recebeu o encaminhamento por instrução direta do proprietário e atualizou fila/plano. O estado “preparado/não enviado” no documento-fonte descreve a preparação pelo remetente e fica preservado no histórico técnico; não é mais o estado deste recebimento.

## Investigações recebidas de requests.md · 01/12/2026

Origem comum: encaminhamento do proprietário [requests.md](../../../docs/strategic-revision/transition/handoffs/requests.md), sob D1–D5. Os IDs seguintes são **investigações delegadas**. Este retorno confirma coordenação com Dev e organiza os lotes C/D/E; não comprova conclusão dos diagnósticos nem recebimento por Ciência/SR. Não prometem implementação. Seus detalhes e os prompts de passagem estão nos [encaminhamentos complementares](encaminhamentos/organizacao-d1d5-20261201.md).

| ID / prioridade | Objetivo, origem e natureza | Responsável, etapa e dependências | Critério de conclusão e limite |
| --- | --- | --- | --- |
| **008 · P2** | Entender a confusão Modelos / Simulação / Sugerir relatada pelo proprietário (D3). Relato é fato; frequência e causa são hipóteses. Relaciona SUG-01/02 e PL-11, sem fundir medição de desempenho e compreensão. | Desenvolvimento do website: diagnóstico de percursos reais e observação de jogadores, coordenado com UX já em curso. Sem deslocar operação/proteção do lote A; entregas PL-07–10 já aceitas não devem ser repetidas. | Distinguir modelo e pressupostos, avaliar cartão atual, gerar outro, mixer, ajustes por equipe e edição enviada. Investigar hierarquia, seleção, navegação, estados e arquitetura. Relatar evidências, causas possíveis e alternativas desktop/celular. Ajuda contextual/interativa e divulgação progressiva são recomendações do assessor, não solução prescrita. Sem redesign integrado autorizado por este registro. |
| **009 · P2** | Explicar o ciclo de “Modelo + apelido” sem personalização intencional relatada (D3); diferente do incidente de salvamento 006. A conferência técnica da transição na v59 encontrou `newDraft` com `model: 'custom'`, `modelName` derivado do nick e API pública lendo configurações de cartões e modelos salvos separadamente. É mecanismo concreto, não prova de autoria intencional. | Desenvolvimento do website: diagnóstico em dados fictícios/base isolada, aproveitando percursos do 008 e testes do 006/PL-12. Preservar identidades e edições. | Matriz de casos: novo usuário/aparelho, edição, preset, personalização intencional, envio sem visitar Modelos, perfil seguido, reabertura de link. Distinguir rascunho, configuração padrão, modelo publicado e edição do cartão. Entregar causa, reprodução e opções; não renomear, atribuir autoria, migrar pesos/modelos históricos por inferência. |
| **010 · pós-Major sem prioridade de execução** | Competição opcional entre modelos estatísticos e previsões congeladas, inclusive estudos independentes como Melão (preferência/oportunidade do proprietário, D2/D3). Não é campeonato de agentes. | Estudo do modelo IA: comparação justa e piloto leve; Desenvolvimento: interesse dos amigos, expressão e custo de produto. Organizador concilia as entregas. Complementa `science.md`; não iniciar protocolo duplicado. Após obrigações prospectivas e interface dos playoffs. | Ciência propõe cobertura, relógios, correções, faltas, escores próprios e avaliação separada de modelo/política. Produto compara estudo estático/tabela leve com necessidades observadas. Registrar custos e incerteza. Sem plataforma, regulamento definitivo ou adoção oficial de metodologia autorizados. |
| **011 · P2 preparação agora, lote D** | Comparabilidade histórica e possibilidades de Hall (D4). Preservação é requisito PL-13; Hall é interesse do proprietário; pódio, recordes, evolução, conquistas e imagem são ideias. Normalizar pelo máximo é hipótese do assessor. | Estudo do modelo IA investiga comparabilidade; Desenvolvimento avalia apresentação/esforço em SUG-06–09. Depende de regras/formatos, oportunidades e participantes identificados; não bloqueia arquivo mínimo PL-13. | Explicitar o que pode/não pode ser comparado entre Majors e limitações de percentuais. Propor exemplos com proveniência e revisões, sem proclamar recorde injustificável. Sem galeria, ranking longitudinal ou celebração específica aprovados. |
| **012 · P2** | Engenharia e portabilidade para futuros Majors do grupo (D4). Investigar gargalos, dependências e recuperação fora da máquina original; não pressupor plataforma genérica. | Desenvolvimento do website, vinculado a PL-06/11/12/13, SUG-02–05 e ao roteiro de filesystem. Strategic Reconciliation coordena a migração física: mapa/plano prontos, ensaio, autorização e janela pendentes. Priorizar evidência operacional já necessária; investigação mais ampla não desloca prazos. | Diagnóstico medido e plano proporcional: dados isolados, migração/retorno, desempenho, preservação de URLs, modelos e escritas pós-backup, recuperação fora da máquina original com controle legítimo de chaves. Separar ensaio existente de teste ainda faltante. Mudança grande não é automaticamente adiada; migração física/reorganização ou publicação opcional não se autoriza só por este item. |

Ranking e desafios permanecem em **007 + PL-07/08/13**, sem novo ID duplicado. A coordenação agora recebida de Dev não comprova diagnósticos concluídos nem recebimento por Ciência/SR. Se alguma investigação descobrir incidente real, registrar evidência e reclassificar a urgência, preservando o ID e o histórico.

## Melhorias propostas — índice SUG-01–09

Origem: sugestões do assessor registradas em 27/11, preservadas em [propostas-de-melhoria.md](propostas-de-melhoria.md). D3 aprova a direção em camadas; D4 torna o arquivo obrigatório e registra o interesse de Marcos no Hall. **Nenhuma SUG vira implementação aprovada apenas por integrar estes lotes.** A investigação/preparação pode começar; a adoção concreta é separada.

| ID · natureza | Status / evidência | Responsável | Dependência / lote | Aceite da investigação ou proposta |
| --- | --- | --- | --- | --- |
| SUG-01 · ajuda contextual, recomendação | Em avaliação; sem implementação específica aceita | Dev | 008/PL-11, C | Jogador entende ações e encontra ajuda por foco/toque sem esconder prazo/nick; alternativa, não solução imposta. |
| SUG-02 · medir experiência móvel, recomendação | Medição delegada; resultados ainda não recebidos | Dev | 008/012, C | Mesmos aparelho/rede/cartões, primeira e segunda visita; separar fonte/servidor/cálculo. |
| SUG-03 · atualização das fontes, recomendação | Diagnóstico/proposta pendentes | Dev | PL-09/012, C | Distinguir tentativa/mudança/confirmação e gargalo observado antes de criar painel. |
| SUG-04 · cache adicional, hipótese de ganho | Implementação não autorizada; sem ganho medido | Dev | SUG-02, C | Ganho demonstrado e invalidação por cartão/revisão/edição/resultados; sem otimização especulativa. |
| SUG-05 · frequência adaptativa, hipótese de ganho | Implementação não autorizada; medição pendente | Dev | SUG-02/PL-09, C | Menos leituras sem ocultar correções nem piorar atraso relevante. |
| SUG-06 · classificação consolidada, recomendação | Preparar agora; solução opcional sem aceite | Dev | PL-13, D | Fonte final consistente e revisável para telas, ganho/custo justificado; arquivo mínimo independente. |
| SUG-07 · celebração no Geral, proposta | Preparar prévia antes do encerramento; publicação não autorizada | Dev; Marcos aprova visual | PL-13/011, D | Vencedores conjuntos, pontos e fases claros; publicar definitivo só após apuração. |
| SUG-08 · Hall por edição, interesse de Marcos + proposta do assessor | Explorar/prototipar agora; nenhuma galeria aprovada | Dev + Ciência (comparabilidade) | 011/PL-13, D | Cartões originais, revisões e limites históricos; distinguir campeão do grupo/do torneio. |
| SUG-09 · imagem compartilhável, proposta | Preparação opcional; sem adoção/publicação | Dev; Marcos escolhe proposta | Resultado final, PL-13 e composição SUG-08 se adotada, D | Identidade/link permanente, correta por revisão; nada de campeão definitivo antecipado. |

## Sequência e responsabilidades

Os lotes **A–E** são agrupamentos de execução, não novos IDs. O [planejamento](planejamento-stage-2-e-playoffs.md) contém somente o saldo; o [encaminhamento de Desenvolvimento](encaminhamentos/fechamento-major-20261207.md), preparado e conferido ao final desta revisão, usa estes mesmos lotes.

1. **A · P1 operação/proteção:** PL-06/09/10/12 e parte de 012; recibo real já confirmado, UX não inferida; próximo marco temporal é lock 10/12 às 04h Cuiabá.
2. **B · P2 correções e draft:** saldo 013 + PL-11 + 007-A; 007-B só após aceite. Preservar tabela v63. Seletor PL-08 é decisão separada.
3. **C · P2 investigação conjunta:** 008/009/012 e SUG-01–05; medir/reproduzir antes de propor implementação.
4. **D · preparar agora, P1 arquivo/P2 proposta:** PL-13, 011 e SUG-06–09. Dar atenção à celebração/Hall antes do fim; resultado definitivo somente após apuração, extras dependem de aceite.
5. **E · pós-Major sem prioridade:** 010, generalizações e possível migração física sob SR. Mapa/plano prontos; execução requer ensaio, autorização e janela.

Este recebimento confirma a coordenação com Desenvolvimento, não a execução de todos os lotes ou o recebimento por Ciência/SR. Não enviar mensagens nem duplicar os prompts que Desenvolvimento prepara.

## Como manter a fila entre chats

- **Organizar pedidos do site** é o único chat que edita a fila oficial, inclusive IDs, prioridades, responsáveis e estados. A regra também vale em branches e cópias de trabalho. Em uma transferência explícita de titularidade, apenas o titular vigente escreve.
- No lote D1–D5, a exclusividade confirmada também abrange planejamento e propostas. Desenvolvimento mantém seu histórico e encaminha ID, commit, testes, variante visual e estado de implantação; o organizador aplica o delta nos três registros sem importar versões antigas. As cópias históricas em `review/` foram preservadas: identidade de conteúdo não define sincronização, e nenhum consumidor foi migrado nesta revisão.
- Antes de implementar, ler esta fila, o planejamento e as últimas entradas do histórico; conferir a revisão atual do código e se há trabalho em andamento no mesmo componente.
- Ao receber novo pedido aqui, acrescentar o próximo ID, relacionar PL/SUG quando houver e atualizar a ordem por impacto e dependências. Reunir ajustes do mesmo componente, mas não prender uma correção urgente a uma arte ou estudo ainda pendente.
- **Desenvolvimento do website** consulta a fila, registra a evidência técnica no histórico e informa ao organizador o ID, o início ou resultado, o estado proposto e a referência disponível. **Organizar pedidos do site** confere a atualização, registra o estado nesta fila e concilia o compromisso concluído com o planejamento ativo. A evidência de publicação inclui a versão ou o recibo verificável.
- Manter as sugestões não adotadas no arquivo de propostas. Se adotadas, registrar a decisão e incluir o compromisso no planejamento; se descartadas, guardar o motivo sem deixá-las na fila de execução.
- Para cada lote, definir um aceite observável antes de editar e executar testes proporcionais. Reutilizar evidências válidas; repetir somente quando houver alteração, falha ou dúvida relevante.
- Preservar dados, IDs, versões e links publicados. Ensaios de escrita usam cópia isolada. Mudança de pontuação requer decisão prévia; mudança de texto não altera a regra de abertura/fechamento.

## Registro desta organização

- **27/11.** Pedidos 001–005 entregues na v57. Compromissos PL-01–13 e propostas SUG-01–09 vinculados ao plano.
- **01/12, registro anterior.** O incidente 006 e a proposta visual 007 foram registrados. Website Revision confirmou o defeito de interface, produziu as prévias do 007 e apurou as fases encerradas. O histórico descreve a correção, o ensaio de recuperação e o resultado do lote operacional. Naquele momento o próximo ID livre era 008.
- **01/12, ORG-D1D5-20261201-r1.** Executado `requests.md` sobre o aceite v59, preservando as três alterações locais da transição. Confirmada custódia exclusiva de fila/plano/propostas e preparação isolada dos devs. D1 incorporada; PL-07-COM centraliza divulgação ainda sem comprovante; PL-07–10 registram início informado, não entrega. 007 preserva aprovação por versão e acrescenta bronze. Criadas investigações 008–012 e passagens manuais; próximo ID 013. 001–006 e estados históricos PL/SUG preservados. Nenhuma implementação, publicação ou nova auditoria de produção executada por esta organização.

**Nota ao sucessor:** r7 prevalece para o estado atual; os registros r1–r6 abaixo são cortes históricos. v63 e tabela verificadas, IA ativa e primeiro cartão confirmado; lock futuro, exportação/portabilidade, seletor, expansão e lotes C/D/E mantêm seus limites. Próximo ID livre 014. Não reabrir decisões concluídas.

- **01/12, ORG-D1D5-20261201-r3.** Recebido aceite técnico final da rodada: main documental `628a29b`, v60 pública `dbc4229` e candidata isolada `2d8a9b8`. Relatório de 100/100 testes, 65.536 combinações, navegador/API/banco isolados e rollback/restauração 5/5 conferido no commit. Histórico confirma preservação integral dos 23 cartões e três modelos na leitura pós-v60. Aviso preparado vinculado a PL-07-COM; 007 aguarda aceite do HTML com nove imagens. Mantidos IDs e pendências reais; próximo livre 013. Nenhuma implantação, envio ao grupo ou teste repetido por esta organização.

- **01/12, ORG-D1D5-20261201-r2.** Retorno de Desenvolvimento: v60 publicada em 01/12/2026 às 18h17 Cuiabá, commit `dbc422970dfeb2d8f494c0695c932c57acb59fe3`. Regulamento público e link permanente no Geral; classificação v59 S1/S2 arquivada. QA de leitura em produção 1280/390: 10 participantes, 8/9 cartões S1/S2, 23/38 acertos e 20 créditos históricos; nenhum envio. Commit e arquivos locais conferidos nesta organização; produção e restauração são evidências atribuídas ao executor. A consulta desta organização ao regulamento via pesquisa não retornou a página, portanto não é nova auditoria pública. Cópia protegida das 18h11 (23 registros de cartões, 3 modelos) restaurada isoladamente. PL-06 pós-lock e PL-07-COM pendentes; PL-08/09/10 apenas ensaio sintético; 007 aguarda avaliação da prévia concreta. IDs preservados, próximo livre 013.

- **01/12, ORG-D1D5-20261201-r4.** Registrado 013 e atualizado 007 com os prints/decisões de Marcos: hierarquia do total, ausência compacta explicável, linguagem de participante, Saiba mais em nova guia e substituição do bloco expandido pelo histórico compacto. Criadas diretrizes de design. Retorno ca8867e conciliado em PL-08: Inicial mobile aprovada, desktop pendente, 100 testes e ensaio sintético 360–1440 px; sem produção ou fatos esportivos inferidos. Próximo ID 014.

- **07/12, ORG-VIS-20261207-r5.** Decisão expressa aplicada a PL-08/09/10: Inicial print 2, Partidas Eixo Central, referências registradas em documento próprio. Desenvolvimento segue dono da implementação/histórico; passagem preparada, sem envio automático ou aceite presumido. Distintos direção aprovada, adaptações técnicas, desenvolvimento anterior, validação atual, publicação e aceite em produção. P1 abertura preservada; nenhum novo ID, nenhuma implementação concorrente. As datas de 01/12 foram tratadas como evidências históricas, não compromissos futuros.

- **07/12, ORG-OPS-20261207-r6.** Encaminhamento recebido do proprietário, fontes lidas e commits conferidos. PL-08: Eixo Central B definitivo, implementação 4386875 publicada v61. PL-06: recuperação verificada 27 registros/3 modelos/10 participantes/99 resultados, exportação integral e observação histórica do lock ressalvadas. PL-09: PGL revalidada 18h55, Manual/Neutro independentes da IA pendente. PL-10: publicação 19h00, abertura 19h01, quatro páginas 1440/390 e consulta 19h05 sem cartões de playoffs. PL-07-COM comprovado 18h53, com autorização expressa da exceção de recuperação para abrir sem migrações. Nenhum dado privado arquivado; nenhum novo ID; apenas fila e plano editados.

- **07/12, ORG-FECHAMENTO-20261207-r7.** Reconciliação recebida de Desenvolvimento com autorização expressa de Marcos; somente fila/plano/propostas editados. Preservadas alterações locais r6 e registros anteriores. Índice explícito de 001–013, PL-01–13 e SUG-01–09; lotes comuns A–E, plano somente com saldo. Conciliados v62, IA, primeiro cartão e v63 (E1–E5); 013 parcial, tabela aprovada, expansão 007 e seletor PL-08 sem aceite. PL-06 seis campos/portabilidade e PL-10 lock 10/12 04h pendentes. Mapa/plano físico pronto, migração sob SR não autorizada. E6 preparado por Dev, lido ao final, sem envio para iniciar lotes. Nenhum novo ID, implementação, publicação, edição do histórico/worktrees, commit/push ou mensagem.
