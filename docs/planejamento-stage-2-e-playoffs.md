# Pick’em dos Broxinhas · Planejamento até a final

**ORG-GOV-20261208-r11 · atualizado em 08/12/2026, Cuiabá (UTC−4).** Delta pós-r8 recebido em [devolucao-r8-20261208.md](devolucao-r8-20261208.md), com aceites e entrega v65; preservadas as fontes anteriores: [relatório](fechamento-abcd-20261207.md), [diagnóstico](diagnostico-fechamento-20261207.md), [arquivo/ensaio](arquivo-major-20261207.md) e [histórico](historico-do-projeto.md). [Fila e índice completo](pedidos-e-prioridades.md) · [Propostas](propostas-de-melhoria.md).

Somente saldo ativo abaixo. [Correção localizada de Modelos v66](modelos-paridade-v66-20261208.md) publicada/verificada, r10 preservada em 211be7a e evidências sincronizadas em db77557; estados anteriores mantidos; isso não equivale ao fechamento do prazo nem à conclusão do Major. D1–D5, Inicial, Eixo Central e tabela aprovada permanecem. Os lotes mantêm os IDs; **E não será executado e migração física não está autorizada**.

## Pendências técnicas — executar conforme meios disponíveis

| Lote / IDs / prioridade | Saldo e responsável | Dependência e aceite |
| --- | --- | --- |
| A · PL-06/012 · P1 | **Dev:** obter exportação bruta integral e ensaiar restauração independente. O recorte atual tem **oito campos truncados**: quatro agendas e edition/replay de S2 e playoffs. | Canal autorizado de exportação e equipamento/perfil legítimo. Comparar todas as colunas, vínculos, edições, resultados, links e revisões; reconciliar escritas posteriores. Recuperação DPAPI no perfil atual já ensaiada; não repetir como prova de portabilidade. Não restaurar sobre produção. |
| B · PL-11 · P2 | **Dev:** validar navegação e anúncios por leitor de voz real e em aparelho físico. | NVDA/TalkBack ou equivalente disponível, troca de formato/percentuais e ordem dos anúncios; relatar aparelho/método e falhas. Automação/árvore acessível e correções v64 já aceitas no seu recorte. |
| C · 008/SUG-01 · P2 | **Dev:** observar compreensão com jogadores em computador e celular. | Pedir avaliar cartão com outra referência, gerar sem aplicar e identificar versão salva, incluindo mistura/ajuste. Registrar hesitação/expectativa sem dados pessoais. Frequência e causa da confusão não são demonstradas pelos números do simulador. Ajuda local é proposta, não implementação autorizada. |
| C · 012/SUG-02 · P2 | **Dev:** repetir medição em telefone físico/rede observada e cartões em disputa. | Mesmos marcos, primeira/segunda visita, número de partidas abertas controlado. Separar fonte/servidor/renderização/worker. Custo da expansão tratado na v65, sem worker automático; chance inicial só sob demanda. Linha de base localhost e emulação não atestam desempenho físico. |

**Diagnósticos encerrados no recorte:** 009 explicou padrão suíço custom/nick, Neutro no perfil limpo dos playoffs e distinção entre modelo avulso, configuração e revisão; não há renomeação ou migração autorizada. SUG-03 diagnosticou tentativa/leitura válida/atraso; nenhum painel novo. SUG-04/05 não justificaram ampliar cache ou alterar frequência: conservar comportamento, sem tarefa especulativa. Reabrir só diante de evidência nova consequente. O reuso localizado e cálculo sob demanda aprovados/entregues em 012/SUG-02 não autorizam ampliação geral de cache ou mudanças de frequência.

**PL-12:** procedimento e ensaio prontos. Nenhuma correção real está pendente por inferência; aplicar somente se surgir caso confirmado, com autoria e autorização específica, preservando registros e tratando colisão sem sobrescrever. A observação histórica exata do lock S3 continua indisponível e não deve ser reconstruída como fato.

## Encerramento aprovado — ativação condicionada aos resultados

[Implementação isolada e instruções de ativação](../encerramento/README.md). Marcos aprovou SUG-07, primeira estrutura evolutiva SUG-08/011 e base PNG substituível SUG-09. Componentes implementados/testados em isolamento com projeção SUG-06 e arquivo PL-13, fora de dist; nenhuma proclamação na v65.

**Saldo de Dev após oito séries oficiais:** resolver divergências, reconciliar classificação/desafios/empates, conferir hash e cadeia de revisões, validar restauração e links desktop/mobile, registrar aceite definitivo dos dados, gerar candidata isolada e testar antes de publicar. A aprovação visual já existe; não pedir novamente o mesmo conceito. Pódio geral e quatro pódios de fase, classificação completa, campeão esportivo separado e cartões originais integram o escopo aprovado. O PNG local tem 1080 px e altura adaptável; não há envio automático nem teste pelo WhatsApp.

007-A foi aprovado e 007-B publicado/verificado na v65; PL-08 lista A aprovada/entregue; 013 permanece encerrado. Esses itens saem do saldo ativo. Alternativa B e personalizações futuras ficam somente nas [propostas](propostas-de-melhoria.md), sem compromisso ou coleta de fotos.

## 014 · Governança transversal — P2

**Aplicação imediata aprovada por Marcos em 08/12.** Dev deve preservar por padrão funções, interações, estados e padrões visuais entre fases/edições/formatos, reaproveitando componentes quando adequado e verificando paridade quando houver implementação específica. Mudança esportiva/estatística/técnica não autoriza perda funcional não relacionada. Durante o Major, familiaridade e continuidade prevalecem sobre simplificação abstrata, salvo necessidade técnica, melhoria com evidência ou decisão expressa. [Princípios completos, hierarquia e origem](pedidos-e-prioridades.md#pedido-014--governança-continuidade-funcional-e-consistência-entre-fases).

**Saldo documental:** Strategic Reconciliation coordena com Dev e Organizar pedidos a consolidação nos documentos permanentes, preferencialmente após conclusão de CS2 Major — UX & Usability Audit, numa única atualização com os aprendizados. Aplicação prática não aguarda essa consolidação. Registrar critérios proporcionais de paridade, exceções e referências; não reabrir integralmente D1–D5. Encaminhamento preparado, sem recebimento presumido.

**Independência:** não alterar escopo da auditoria nem enviar estes achados/hipóteses ao auditor antes de concluir sua primeira utilização independente. A consolidação preferencialmente aguarda o relatório final, não apenas o fim dessa etapa.

**Evidência motivadora:** regressão Modelos dos playoffs relatada por Marcos. Divergência de catálogo/interação corrigida em 226c101, publicada na v66 e verificada por Dev conforme devolução: seis escolhas sem redirecionamento, grade/guias/editor/comparações e retorno à Inicial com oito palpites em 1440/390, incluindo Stages históricos. A restauração técnica sai do saldo; 014 conserva a consolidação documental e 008 a observação com jogadores. 009 permanece independente, sem alteração de política. Brier aguarda jogos; validação numérica somente no ensaio. Influência de documentos estratégicos, simplificação excessiva ou critérios insuficientes são hipóteses processuais. Não duplicar a implementação nem encerrar 014 com a correção pontual. P2 não desloca proteção/prazos P1; demais compromissos da r9 preservados.

## Eventos futuros — operação e encerramento

**Responsável operacional: Desenvolvimento do website.** Estes marcos dependem do relógio e dos resultados, não de uma nova escolha visual.

| Quando / IDs | Próxima ação | Evidência para encerrar |
| --- | --- | --- |
| Antes de 10/12 às 04h · PL-06/09/10 · P1 | Revalidar fonte PGL e prazo, renovar cópia de inscrições/modelos/revisões e conciliar novos envios. | A leitura de 07/12 às 21h12 confirmou primeira quarta 10/12 às 05h; sete MD3 e final MD5. Mudança de fonte exige conciliação antes de alterar prazo/aviso. Cópia renovada em 08/12 às 03h23 incorporou a revisão nova e foi conferida após v65; não cobre escritas posteriores automaticamente. |
| **10/12 às 04h Cuiabá** · PL-10/06 · P1 | Observar fechamento real por leitura no servidor, aba anteriormente aberta e celular novo; conferir últimos registros/links e renovar cópia após corte. | Registrar horário realmente observado e preservação de revisões. O ensaio a 1 ms do prazo, idempotência e conflito não atestam evento real futuro. Não criar inscrição de teste público. |
| Durante os jogos · PL-09 · P1 | Conferir posições, formatos, horários e correções oficiais; conservar último estado íntegro em divergência. | Fonte e instante de consulta identificados. Agenda registrada: quartas 10–11/12, semis 12/12, bronze 13/12 02h30 e final 06h; revalidar mudanças. |
| Depois das oito séries e divergências resolvidas · PL-13 · P1 | Usar o procedimento já ensaiado para apuração real, arquivo, restauração e conferência dos links desktop/celular; publicar definitivo só após aceite dos dados. | Comparar Geral e quatro fases, 45 pontos máximos e dez desafios separados, empates D1, ausências/zero/bronze omitido; preservar versões/correções. Ensaio de 107 séries fictícias não substitui esta apuração nem o backup operacional. |
| Após oito séries, apuração e validações definitivas · SUG-06–09/011 | Dev ativa os componentes já aprovados e implementados isoladamente, por candidata validada e procedimento de publicação. | Confirmar hash/cadeia e aceite dos dados, restauração e links; pódio geral/quatro fases e PNG derivados da mesma revisão. Não reabrir aprovação visual nem proclamar campeão antecipadamente. |
| Após resultados · saldo científico PL-13 | **Ciência:** avaliar playoffs com previsões congeladas; reutilizar retrospectivas existentes de S2/S3 e distinguir estudo original/revisão S1. | Cobertura, orientação/formato, perdas, pontos e desafios; exploração separada do prospectivo. Coordenação pelo procedimento existente, sem presumir recebimento de novo encaminhamento. |

## Limites e custódia

Preservar novas escritas, URLs, banco, configuração 2, regras e cortes. Retorno de interface deve conservar dados correntes. Incidente confirmado que afete participação/apuração ganha prioridade P0; aprovação visual não impede corrigir falha comprovada dentro do mandato.

Mapa e plano de arquivos prontos sob Strategic Reconciliation; **nenhum movimento físico autorizado**. 010 e demais generalizações do lote E ficam fora desta execução.

Organizar pedidos mantém somente fila/plano/propostas; Dev mantém histórico e implementação. Este delta registra os aceites expressos já dados por Marcos; não autoriza extras exploratórios, migração, mudança metodológica ou envio a outro chat. Evidências atribuídas ao executor; QA de aplicação não foi repetido pelo organizador.
