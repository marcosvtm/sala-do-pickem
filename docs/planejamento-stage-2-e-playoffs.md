# Pick’em dos Broxinhas · Planejamento até a final

**ORG-FECHAMENTO-20261208-r8 · atualizado em 08/12/2026, Cuiabá (UTC−4).** Devolução A–D da r7 conciliada com [relatório](fechamento-abcd-20261207.md), [diagnóstico](diagnostico-fechamento-20261207.md), [arquivo/ensaio](arquivo-major-20261207.md) e [histórico](historico-do-projeto.md). [Fila e índice completo](pedidos-e-prioridades.md) · [Propostas](propostas-de-melhoria.md).

Somente saldo ativo abaixo. v64 e sincronização GitHub adaf17f registradas na fila; isso não equivale ao fechamento do prazo nem à conclusão do Major. D1–D5, Inicial, Eixo Central e tabela aprovada permanecem. Os lotes mantêm os IDs; **E não será executado e migração física não está autorizada**.

## Pendências técnicas — executar conforme meios disponíveis

| Lote / IDs / prioridade | Saldo e responsável | Dependência e aceite |
| --- | --- | --- |
| A · PL-06/012 · P1 | **Dev:** obter exportação bruta integral e ensaiar restauração independente. O recorte atual tem **oito campos truncados**: quatro agendas e edition/replay de S2 e playoffs. | Canal autorizado de exportação e equipamento/perfil legítimo. Comparar todas as colunas, vínculos, edições, resultados, links e revisões; reconciliar escritas posteriores. Recuperação DPAPI no perfil atual já ensaiada; não repetir como prova de portabilidade. Não restaurar sobre produção. |
| B · PL-11 · P2 | **Dev:** validar navegação e anúncios por leitor de voz real e em aparelho físico. | NVDA/TalkBack ou equivalente disponível, troca de formato/percentuais e ordem dos anúncios; relatar aparelho/método e falhas. Automação/árvore acessível e correções v64 já aceitas no seu recorte. |
| C · 008/SUG-01 · P2 | **Dev:** observar compreensão com jogadores em computador e celular. | Pedir avaliar cartão com outra referência, gerar sem aplicar e identificar versão salva, incluindo mistura/ajuste. Registrar hesitação/expectativa sem dados pessoais. Frequência e causa da confusão não são demonstradas pelos números do simulador. Ajuda local é proposta, não implementação autorizada. |
| C · 012/SUG-02 · P2 | **Dev:** repetir medição em telefone físico/rede observada e cartões em disputa. | Mesmos marcos, primeira/segunda visita, número de partidas abertas controlado. Separar fonte/servidor/renderização/worker. Linha de base localhost concluída; não extrapolar ganho ou regressão. |

**Diagnósticos encerrados no recorte:** 009 explicou padrão suíço custom/nick, Neutro no perfil limpo dos playoffs e distinção entre modelo avulso, configuração e revisão; não há renomeação ou migração autorizada. SUG-03 diagnosticou tentativa/leitura válida/atraso; nenhum painel novo. SUG-04/05 não justificaram ampliar cache ou alterar frequência: conservar comportamento, sem tarefa especulativa. Reabrir só diante de evidência nova consequente.

**PL-12:** procedimento e ensaio prontos. Nenhuma correção real está pendente por inferência; aplicar somente se surgir caso confirmado, com autoria e autorização específica, preservando registros e tratando colisão sem sobrescrever. A observação histórica exata do lock S3 continua indisponível e não deve ser reconstruída como fato.

## Prévias prontas — aprovação independente de Marcos

[Galeria e capturas](../preview/fechamento/README.md) · [Abrir galeria local](../preview/fechamento/index.html). Tudo isolado e demonstrativo, fora do site publicado.

| Lote / IDs | Decisão e sequência após aceite |
| --- | --- |
| B · 007-A / 007-B · P2 | Avaliar nova expansão compacta em 1280/390/360, cenários de três/quatro fases, ausência, zero, bronze omitido e lacuna. **007-A entregue; 007-B aguarda aceite.** Se aprovada, Dev integra detalhes sob demanda/reuso de respostas, sem simulação em massa, e revalida picks, foco, toque e estados. Em 320 a proposta usa rolagem apenas da faixa. |
| B · PL-08 · P2 | Escolher seletor A ou B; A é recomendação/referência, não aprovação. Decisão separada de 007. Após aceite, validar foco/bordas, dependências entre rodadas, bronze, sugestão e recibo antes da publicação. Não reabrir Eixo Central nem Inicial compacta. |
| D · 011/SUG-06–09 · opcionais | Avaliar celebração, Hall por edição e imagem, com variantes provisória/corrigida. Aprovação de uma não aprova as demais. Projeção comum SUG-06 está testada apenas no ensaio; adoção pública depende de escopo escolhido. Imagem não tem exportador/envio. Arquivo PL-13 independe de qualquer aprovação estética. |

013 não tem mais correção fechada a executar: jargão e Saiba mais concluídos na v64. A expansão continua exclusivamente no 007. Comparações transversais/recordes de 011 permanecem fora da entrega por edição e não iniciam lote E.

## Eventos futuros — operação e encerramento

**Responsável operacional: Desenvolvimento do website.** Estes marcos dependem do relógio e dos resultados, não de uma nova escolha visual.

| Quando / IDs | Próxima ação | Evidência para encerrar |
| --- | --- | --- |
| Antes de 10/12 às 04h · PL-06/09/10 · P1 | Revalidar fonte PGL e prazo, renovar cópia de inscrições/modelos/revisões e conciliar novos envios. | A leitura de 07/12 às 21h12 confirmou primeira quarta 10/12 às 05h; sete MD3 e final MD5. Mudança de fonte exige conciliação antes de alterar prazo/aviso. Cópia das 21h10 não cobre escritas posteriores automaticamente. |
| **10/12 às 04h Cuiabá** · PL-10/06 · P1 | Observar fechamento real por leitura no servidor, aba anteriormente aberta e celular novo; conferir últimos registros/links e renovar cópia após corte. | Registrar horário realmente observado e preservação de revisões. O ensaio a 1 ms do prazo, idempotência e conflito não atestam evento real futuro. Não criar inscrição de teste público. |
| Durante os jogos · PL-09 · P1 | Conferir posições, formatos, horários e correções oficiais; conservar último estado íntegro em divergência. | Fonte e instante de consulta identificados. Agenda registrada: quartas 10–11/12, semis 12/12, bronze 13/12 02h30 e final 06h; revalidar mudanças. |
| Depois das oito séries e divergências resolvidas · PL-13 · P1 | Usar o procedimento já ensaiado para apuração real, arquivo, restauração e conferência dos links desktop/celular; publicar definitivo só após aceite dos dados. | Comparar Geral e quatro fases, 45 pontos máximos e dez desafios separados, empates D1, ausências/zero/bronze omitido; preservar versões/correções. Ensaio de 107 séries fictícias não substitui esta apuração nem o backup operacional. |
| Após resultados e aprovação específica · SUG-06–09 | Dev integra/publica somente os extras escolhidos e prontos. | Nenhum campeão definitivo antecipado; mesma revisão validada, todos os vencedores conjuntos, campeão esportivo separado. |
| Após resultados · saldo científico PL-13 | **Ciência:** avaliar playoffs com previsões congeladas; reutilizar retrospectivas existentes de S2/S3 e distinguir estudo original/revisão S1. | Cobertura, orientação/formato, perdas, pontos e desafios; exploração separada do prospectivo. Coordenação pelo procedimento existente, sem presumir recebimento de novo encaminhamento. |

## Limites e custódia

Preservar novas escritas, URLs, banco, configuração 2, regras e cortes. Retorno de interface deve conservar dados correntes. Incidente confirmado que afete participação/apuração ganha prioridade P0; aprovação visual não impede corrigir falha comprovada dentro do mandato.

Mapa e plano de arquivos prontos sob Strategic Reconciliation; **nenhum movimento físico autorizado**. 010 e demais generalizações do lote E ficam fora desta execução.

Organizar pedidos mantém somente fila/plano/propostas; Dev mantém histórico e implementação. Registro desta devolução não é nova aprovação de prévia, migração, mudança metodológica ou envio a outro chat. Evidências atribuídas ao executor; QA de aplicação não foi repetido pelo organizador.
