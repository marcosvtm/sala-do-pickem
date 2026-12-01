# Pedidos e prioridades — Pick'em dos Broxinhas

Atualizado em 01/12/2026. Horários de Cuiabá (UTC-4).

## Finalidade e fontes

Esta é a fila central de pedidos recebidos no chat organizador, cruzada com os compromissos existentes e as propostas de melhoria. Define prioridade, dependências e agrupamento de execução; o detalhamento técnico permanece nas fontes abaixo.

- [Planejamento até a final](planejamento-stage-2-e-playoffs.md): compromissos, regras de abertura e critérios de aceite.
- [Histórico do projeto](historico-do-projeto.md): entregas publicadas e evidências de conclusão.
- [Propostas de melhoria](propostas-de-melhoria.md): ideias ainda sujeitas a avaliação ou decisão.

A versão 57 é a referência anterior. A conferência de 01/12 cruza o site público, os dados da PGL, a apuração independente do Website Revision e a restauração isolada. O histórico identifica a publicação de cada lote.

Este arquivo é mantido no repositório `sites/sala-do-pickem/docs/`. Evitar outra lista independente em `review/` ou nos chats: encaminhar este arquivo e complementar o item existente. A ordenação abaixo é uma decisão de organização; não cria alarmes, automações nem promete execução em segundo plano.

## Regras da fila

### Prioridade

- **P0 — Incidente confirmado:** falha que impeça participar, permita gravar fora do prazo, altere picks salvos, associe pessoa/fase errada ou corrompa a apuração. Interrompe a fila. O 006 foi reproduzido como falsa confirmação de salvamento.
- **P1 — Compromisso do campeonato:** fechamento, dados, modelos, transição de fase, pontuação e preservação do histórico. Executar segundo a janela e as dependências.
- **P2 — Qualidade e usabilidade:** aceites pendentes e melhorias que reduzam dificuldade de uso, desde que não atrasem P1. Uma falha descoberta pode justificar promoção a P0/P1.
- **P3 — Evolução posterior:** recursos de celebração, arquivo ampliado e compartilhamento. Preparação possível antes; entrega conforme decisão e disponibilidade.

### Estados e evidência

Registrar o grau de entrega de cada item como **Solicitado**, **Planejado**, **Em execução**, **Implementado**, **Testado**, **Publicado** ou **Verificado em produção**. Usar **Suspenso** quando o trabalho foi adiado e **Dependente de aprovação** quando falta uma decisão. Especificar o que foi lido em produção e o que foi ensaiado em cópia isolada.

Concluir com data, versão ou commit e evidência proporcional ao pedido. O histórico guarda o relato detalhado; esta fila conserva uma linha de referência. Uma regressão deve ser um novo pedido relacionado ao anterior, preservando o registro da entrega original.

Os pedidos **006 e 007** foram registrados em 01/12; o próximo é **008**. Nunca renumerar os pedidos existentes. Itens `PL-` são compromissos importados do planejamento, e `SUG-` são propostas importadas. Se um novo pedido corresponder a um deles, registrar a associação em vez de abrir duas tarefas de implementação. Mudanças de escopo ficam registradas no mesmo item.

Para cada pedido novo: registrar data, objetivo observável, origem, prioridade e motivo, estado, etapa, dependências, responsável pela execução e critério de aceite. Anotar qual entrega seria deslocada se entrar à frente. Propostas não se tornam compromissos de implementação apenas por aparecerem nesta fila.

## Pedidos recebidos neste chat

Os pedidos 001–005 foram registrados como publicados e conferidos em **27/11, v57**, no [histórico](historico-do-projeto.md). Não reexecutar.

| ID | Pedido e escopo final | Estado | Evidência registrada |
| --- | --- | --- | --- |
| 005 | Habilitar o estudo IA S2 nos componentes existentes: card de Modelos, explicação e link, simulação, sugestão e mistura. Produção/publicação do estudo pertencem ao chat de modelagem. | Verificado em produção · v57 | Edição `sg26-s2-regional-v2-20261127`; 16 IDs e 120 pares por formato conferidos; MD3 direta; aba já aberta recebeu IA sem mudar peso zero; salvamento versionado ensaiado em cópia isolada. |
| 001 | Aplicar a foto final de Partidas com as meninas removidas. | Verificado em produção · v57 | Foto dos sete integrantes conferida com a entrega do editor; enquadramento em celular e computador. |
| 002 | Acrescentar “Acompanhe os jogos e explore os próximos confrontos.” e alinhar dimensões do banner de Partidas às de Ranking. | Verificado em produção · v57 | Altura e alinhamento conferidos em 11 larguras de 280 a 1280 px, inclusive com aviso de fase indisponível. |
| 003 | Trocar “Picks abertos” por “Aberto” nos seletores compartilhados. | Verificado em produção · v57 | Quatro páginas conferidas em 390 e 1280 px; regra de prazo preservada. |
| 004 | Corrigir a proporção da FUT e o alinhamento do nome no cartão expandido. | Verificado em produção · v57 | Conferido em 390 e 1280 px, também no chaveamento. |

Evidência comum: commit `8eb3e1ca85afa47791e06803b001c09ef870fbfb`, 74 testes registrados e conferência de preservação dos cartões/modelos e do Geral.

[Estudo do Modelo IA do Stage 2](https://singapore-major-pickem-2026-br.marcosvtm.chatgpt.site/stage-2).

## Pedido ativo 006 - Revisar salvamento e edição dos cartões

**P0 · Publicado na v58.** Website Revision reproduziu a falsa confirmação após uma alteração no simulador. A interface conservava a indicação de uma gravação anterior. Agora, editar picks ou parâmetros torna o cartão um rascunho. Uma gravação só recebe confirmação após reler o ID, verificar a autoria e comparar a revisão e o conteúdo. Perda de conexão, resposta perdida, alterações durante o envio, conflito e fechamento têm comportamentos próprios.

O ensaio `node scripts/verify-card-saving.mjs` utiliza uma base isolada. Em 1280 e 390 px cobre criação, revisão no mesmo link, conflito entre abas, recarga com rascunho, falha ou perda da resposta, encerramento, pausa e edição do modelo sem gravar o cartão. Há uma conferência separada dos links e revisões reais das fases encerradas. O relato individual sobre o S2 não permite determinar quais alterações foram enviadas ao servidor. O registro histórico segue a revisão efetivamente recebida.

## Pedido ativo 007 - Miniaturas dos cartões no Ranking Geral

**P2 · Dependente de aprovação.** Website Revision produziu as prévias do Geral em 1280, 390 e 360 px. A aprovação do organizador sobre a apresentação é o próximo passo de 007-A. A implementação 007-B está suspensa. Vinculado a PL-11, SUG-01 e SUG-02.

**Objetivo:** ao expandir um participante na aba Geral, mostrar seus cartões de todas as fases em andamento ou encerradas em uma lista compacta. O print 1 define a densidade desejada, uma linha por fase; o print 2 fornece a referência de escudos e acertos de uma fase. Não empilhar cópias completas do cartão detalhado.

### Requisitos do draft

- **Uma única linha por fase**, escudos pequenos e proporcionais, pouco espaço entre fases. Manter reconhecimento das equipes; não distorcer nem cortar logos.
- No suíço, dez escudos em grupos 2 / 6 / 2 com separação discreta ou fundos sutis. **Sem títulos de categorias acima, sem nomes/siglas abaixo e sem textos acima ou abaixo da miniatura.** Nome da fase fica ao lado. Categoria/equipe/estado continuam acessíveis por inspeção, foco ou toque, sem depender exclusivamente de hover ou cor.
- Conservar acerto, erro e em aberto com marcas discretas distinguíveis. Usar picks e resultados oficiais já associados ao cartão; não calcular outra pontuação.
- Proposta inicial: fase à esquerda, miniatura no centro e acertos/acesso ao detalhe discretos na mesma linha quando couber. Modelo, probabilidades, horário e explicações ficam na consulta completa, sem repetir esses textos no resumo. Preservar Ver cartão ou ação equivalente e a visão por fase.
- Miniaturas apenas de fases **em andamento ou encerradas**, com cartão salvo. Fase futura, inclusive picks abertos antes da estreia, não ganha miniatura por inferência. Propor omitir suas linhas no detalhe e conservar status na tabela principal. Para fase elegível sem participação, usar Sem cartão, distinguindo ausência de zero acertos.
- Preservar soma, posições, empates, múltiplos participantes expandidos, foco e rolagem durante atualizações.
- Prever playoffs em 4 / 2 / 1, com sete escolhas, quando o cartão dessa fase existir; não aplicar 2 / 6 / 2 ao mata-mata nem bloquear a primeira entrega esperando os playoffs.

### Entregas e aprovação obrigatória

1. **007-A — prévia isolada:** apresentar mockup ou protótipo local descartável, sem integrar ao site ou publicar em produção. Mostrar desktop a 1280 px e celular a 360/390 px, com pelo menos dois participantes expandidos e S1/S2. Incluir exemplos de fase em andamento, ausência e densidade com três/quatro fases; identificar dados demonstrativos e não inventar picks reais.
2. Manter uma linha por fase também na proposta mobile. Se os dez escudos não couberem legivelmente, mostrar no draft a alternativa e seu efeito (por exemplo, rolagem horizontal restrita à faixa). Não decidir silenciosamente por quebra em várias linhas ou escudos ilegíveis. Uma segunda variante só é necessária para resolver um conflito concreto.
3. **Aguardar aprovação explícita do usuário sobre o draft concreto.** Inclusão na fila ou aprovação do planejamento não aprova o desenho. O usuário pediu essa etapa antes da implementação.
4. **007-B — implementação após aprovação:** usar componente/dados/IDs/apuração existentes. Buscar detalhes ao expandir e reaproveitar respostas; as miniaturas não devem disparar simulações para todas as pessoas/fases. Revalidar PL-11 no mesmo componente e preservar consulta completa.
5. **Aceite:** entrega corresponde ao desenho aprovado; miniaturas reproduzem picks/estados; layout compacto legível no desktop/mobile, sem regressão da FUT; links, teclado/toque e expansão funcionam; nenhuma mudança de pontos/modelos/cartões. Registrar separadamente prévia apresentada, aprovação e publicação.

**Evidência local da prévia** · `docs/strategic-revision/drafts/` na pasta do projeto. A variante para quatro fases contém dados demonstrativos.

## Fila ativa - ordem revista após o S2

| ID | Estado | Próxima ação ou evidência |
| --- | --- | --- |
| 006 | Publicado · v58 | A página pública carregou o mesmo código de salvamento testado, exibiu a confirmação e permitiu cancelá-la em computador e celular. Criação, regravação, falhas e disputas de revisão foram testadas com o servidor em base isolada. |
| PL-01 / PL-04 / PL-05 | Verificado em produção para a apuração | 66 séries, 17 cartões, edições, empates e ausência por fase conferidos. Entregar os dados ao estudo para o balanço estatístico do S2. |
| PL-02 / PL-03 | Verificado em produção · v59 | Os 16 times e as 33 MD3 da v58 receberam o Modelo IA S3. O cartão já registrado preservou picks, ajustes e revisão. [Aceite da integração](historico-do-projeto.md#0112--modelo-ia-do-stage-3) |
| PL-06 | Abertura verificada em produção · v58 | S3 aberto às 13h39, horário de Cuiabá, com encerramento às 23h de 01/12. Bloqueio no instante exato testado em ambiente isolado. A observação posterior ao prazo permanece planejada. |
| PL-07 | Dependente de aprovação | Decidir pontuação, bronze e objetivo da sugestão dos playoffs antes de receber cartões. |
| PL-08 | Planejado | Cartão de sete escolhas e simulação de mata-mata. Ensaiar 128 caminhos antes das quartas. |
| PL-09 / PL-10 | Planejado | Apurar S3, validar os oito classificados e a ordem da chave, preparar os modelos e abrir playoffs no prazo confirmado. |
| PL-11 / PL-12 | Planejado | Testar navegação e acessibilidade pendentes, ensaiar correção de autoria em cópia. |
| PL-13 | Planejado | Consolidar a soma das quatro fases, conferir empates e publicar o registro definitivo. |
| 007-A / 007-B | Dependente de aprovação / Suspenso | Prévia disponível para revisão. Integrar somente quando houver aprovação explícita. |

A solicitação da API Liquipedia para previsões recebeu resposta negativa em 30/11. A fonte oficial de resultados continua sendo a PGL. Divergência com uma série já encerrada faz o site conservar a última apuração íntegra enquanto aguarda confirmação. A estratégia de recuperação está no README e a contingência de recebimento está no planejamento.

## Melhorias propostas — não confundir com entregas aprovadas

As nove propostas abaixo estão suspensas para implementação enquanto se aguarda a reconciliação estratégica. As prioridades são recomendações de encaixe. Confirmar a decisão aplicável antes de transformar uma proposta em compromisso. Os critérios completos continuam no [arquivo de propostas](propostas-de-melhoria.md).

| Ordem / ID | Prioridade sugerida e estado | Proposta | Encaixe para reduzir retrabalho |
| --- | --- | --- | --- |
| 1 · SUG-01 | P2 · Suspenso | Ajuda contextual na chave e pontuação; descrições curtas em Modelos. | Após percurso crítico do S3 estar assegurado; combinar com PL-11. Reusar painel acessível, testar toque/foco/Escape e manter prazo, nick e atraso do placar visíveis. |
| 2 · SUG-02 | P2 · Suspenso | Medir carregamento do Ranking, cálculo de chances e atraso da agenda no celular. | Ao retomar a proposta, antes de escolher otimizações. Comparar primeira/segunda visita com mesmo aparelho, rede e cartões; distinguir fonte, servidor e cálculo local. |
| 3 · SUG-03 | P2 · Suspenso | Mostrar ao organizador atualização das fontes e dados que impedem abertura. | Desenhar junto da generalização de ativação em PL-02; incluir se não atrasar S3. Separar última tentativa, última mudança e confirmação oficial. |
| 4 · SUG-04 | P2 · Suspenso | Reaproveitar estimativas entre visitas se houver custo relevante. | Depende de SUG-02. Chave deve considerar cartão/revisão, modelo/edição e resultados oficiais; testar invalidação por edição e correção. Não implementar cache adicional sem ganho medido. |
| 5 · SUG-05 | P2 · Suspenso | Ajustar frequência de consultas conforme calendário e estado da fase. | Depende de SUG-02; ensaiar entre rodadas e consolidar no encerramento. Reduzir consultas sem aumentar indevidamente atraso nem ocultar correções. |
| 6 · SUG-06 | P3 · Suspenso | Servir uma classificação final consolidada às telas de arquivo. | Preparar com o registro obrigatório PL-13. Resultado revisado único alimenta Geral, celebração e mural; manter caminho de correção. A otimização não bloqueia o arquivo mínimo obrigatório. |
| 7 · SUG-07 | P3 · Suspenso | Bloco de parabéns no Geral, incluindo todos os empatados. | Consumir a apuração validada de PL-13 e o registro compartilhado se SUG-06 for adotada. Definir apresentação antes, publicar após confirmação. |
| 8 · SUG-08 | P3 · Suspenso | Hall da Fama por edição, com pódios e cartões originais. | Reusar o mesmo registro final. Protótipo pode usar S1 real, distinguindo campeão do grupo e campeão de CS2; evitar banco paralelo de resultados. |
| 9 · SUG-09 | P3 · Suspenso | Imagem de retrospectiva para compartilhar. | Depois de SUG-08 e do resultado definitivo; gerar por revisão e reusar link permanente e identidade visual existentes. |

## Sequência e responsabilidades

1. Operação e QA acompanham a janela do S3, o fechamento real e a atualização da cópia recuperável com os novos cartões.
2. A equipe do estudo acompanha as previsões congeladas e realizará a avaliação após os resultados oficiais do S3.
3. O grupo decide as regras dos playoffs. A equipe do site prepara o cartão e o ensaio independente do mata-mata antes da divulgação da chave.
4. Após os resultados oficiais, a operação encerra o S3, abre os playoffs e apura o Geral pela regra aprovada.
5. O organizador avalia os drafts do 007 e a revisão estratégica conjunta orienta a retomada das propostas opcionais.

## Como manter a fila entre chats

- Antes de implementar, ler esta fila, o planejamento e as últimas entradas do histórico; conferir a revisão atual do código e se há trabalho em andamento no mesmo componente.
- Ao receber novo pedido aqui, acrescentar o próximo ID, relacionar PL/SUG quando houver e atualizar a ordem por impacto e dependências. Reunir ajustes do mesmo componente, mas não prender uma correção urgente a uma arte ou estudo ainda pendente.
- Ao iniciar, registrar responsável/chat e estado. Ao concluir, anexar evidência no histórico, retirar o compromisso concluído do planejamento ativo e atualizar o estado aqui. Não usar apenas uma mensagem de chat como única evidência de publicação.
- Manter as sugestões não adotadas no arquivo de propostas. Se adotadas, registrar a decisão e incluir o compromisso no planejamento; se descartadas, guardar o motivo sem deixá-las na fila de execução.
- Para cada lote, definir um aceite observável antes de editar e executar testes proporcionais. Reutilizar evidências válidas; repetir somente quando houver alteração, falha ou dúvida relevante.
- Preservar dados, IDs, versões e links publicados. Ensaios de escrita usam cópia isolada. Mudança de pontuação requer decisão prévia; mudança de texto não altera a regra de abertura/fechamento.

## Registro desta organização

- **27/11.** Pedidos 001–005 entregues na v57. Compromissos PL-01–13 e propostas SUG-01–09 vinculados ao plano.
- **01/12.** O incidente 006 e a proposta visual 007 foram registrados. Website Revision confirmou o defeito de interface, produziu as prévias do 007 e apurou as fases encerradas. O histórico descreve a correção, o ensaio de recuperação e o resultado do lote operacional. O próximo ID livre é **008**.
