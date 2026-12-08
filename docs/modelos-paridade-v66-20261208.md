# Modelos dos playoffs · correção localizada vinculada a 008

08/12/2026 · Cuiabá. Referência documental de entrada ORG-FECHAMENTO-20261208-r9. O proprietário autorizou a restauração do comportamento suíço. Mantidos D1, 013, o banner e o Eixo Central. A [entrega anterior dos modelos](modelos-playoffs-20261207.md) e o [aceite científico](ia-playoffs-20261207.md) permanecem como registros da época.

## O que mudou

Na versão 65 a grade exclusiva dos playoffs impunha três colunas a partir de 900 px e os cartões eram links para a Inicial. O editor ficava exposto e a descrição geral não continha os seis guias independentes. A correção compartilha os botões do catálogo, a ordenação dos guias e o CSS dos Stages. Acima de 1120 px são seis colunas, de 851 a 1120 são três e até 850 são duas. O banner não mudou.

A escolha destaca o botão, atualiza “Em uso no cartão” e move o guia para o topo. É possível consultar outros guias independentemente. O editor preserva os pesos, a confiança e o ajuste das oito equipes, incluindo ao alternar fases. O botão no editor também permanece na página. A preferência para a próxima visita à Inicial é local à aba e à edição. Links explícitos mantêm precedência, a edição de um registro mantém seu próprio contexto e nenhum clique no catálogo envia um cartão. A Inicial conserva o mecanismo de rascunho e o salvamento mediante confirmação. Sem armazenamento da aba, a página avisa quando é preciso selecionar de novo na Inicial.

## Particularidades preservadas

- Neutro, Valve, HLTV, Forma recente e IA usam as edições congeladas da API. Os guias usam as fontes e cortes de cada modelo. Referências de 07/12 às 19h12 e estudo regional de 07/12 às 19h15min56s. O [guia publicado](https://singapore-major-pickem-2026-br.marcosvtm.chatgpt.site/playoffs.html) respondeu HTTP 200. As matrizes já representam séries. Preservadas as sete MD3 e a MD5 da final, sem mexer no otimizador.
- O comparador de equipes segue mostrando as cinco referências e a mistura em MD3 ou MD5. A seção Comparação dos modelos consulta resultados somente ao abrir e usa a mesma função de Brier dos Stages. Considera as referências congeladas e os dois adversários reais de cada série confirmada. Não atribui nota à mistura editável. Sem jogos aguarda a primeira confirmação. Fonte desatualizada, edição incompatível ou ramo incompleto não geram pontuação. É um diagnóstico de previsão, sem influência no ranking.
- Modelos da galera mantém a consulta de publicações da fase e a cópia explícita de misturas compatíveis. A mistura suíça de 16 times e os ajustes dos playoffs de oito equipes têm contratos distintos. Não há importação automática nem alteração de identidade, nome, versionamento ou publicação. A observação com participantes de 008 e a auditoria sobre 009 continuam independentes.

## Ensaios isolados

- 123 testes aprovados em `node --test`. `node preview/playoffs/verify-home.mjs` verificou a Inicial em nove larguras, revisão, prazo e recuperação em falha de leitura. `node preview/playoffs/verify-models.mjs` ensaiou também uma edição sem IA, personalização, consulta do modelo publicado, salvamento de cartão, Partidas e Ranking. `node scripts/qa-fechamento-c.mjs` usou a matriz regional, confirmou modelo avulso, cartão personalizado na revisão 1, troca para HLTV na revisão 2 e link permanente.
- Com as variáveis locais de Chrome, Playwright e o estudo, executar `node scripts/qa-fechamento-c.mjs --preview`. Passar o endereço local exibido como argumento a `node scripts/qa-modelos-playoffs.mjs`. O ensaio percorre a grade de 320 a 1440 px, alterna cada modelo, verifica foco por teclado, toque emulado, controles internos, guias, oito palpites, nota de um cenário fictício de oito séries calculada por via independente e recusa de chave incompleta.
- Capturas com palpites fictícios. [IA no computador](../preview/aceite-modelos-playoffs/study-1440.png) · [IA no celular](../preview/aceite-modelos-playoffs/study-390.png) · [Editor no celular](../preview/aceite-modelos-playoffs/custom-390.png) · [Editor em 320 px](../preview/aceite-modelos-playoffs/custom-320.png).

## Proteção e retorno

Cópia protegida às 03h58min10s. SHA-256 89e8d19b9fbe6038a1d36518d20e9df01013d6eab7e6717c58da0696b1dc1bee. Restauração em memória no perfil autorizado com 28 registros, três modelos pessoais e recibos íntegros. Criação 201, repetição 200, conflito 409 e corte 409. Nova leitura às 04h00min59s sem diferença. Permanecem as limitações conhecidas de exportação de oito campos técnicos e restauração em outro perfil. Se necessário, reimplantar o código da v65 mantendo o banco atual e qualquer escrita posterior. Sem alteração de esquema, serviço de cálculo ou configuração da competição.

## Produção e aceite 014

[Modelos dos playoffs](https://pickem-dos-broxinhas.marcosvtm.chatgpt.site/modelos?fase=playoffs) · v66 publicada em 08/12/2026 às 04h01min54s de Cuiabá. Implementação 226c1017f55c1e79f44d2eaa2b47c5e18ee64407, fonte Sites 6cdeed5833374832c3d51148381a7389068a0d45, implantação appgdep_6b17b965fa508191bf5c102cd8b1493c, configuração 2. Objetos dist 8129710f4543fabee71729d351fd7b57c33c5ba1 e server f968460f7943da211cd96e48804c8bd67ec686d6 iguais nas duas origens. O servidor permaneceu o da v65.

A leitura às 04h02min40s confirmou igualdade com o corte anterior nos 28 registros de cartões, revisões, vínculos, três modelos pessoais, resultados e IA. Conferidos os recibos dos playoffs, sg26-playoffs.v1 aberta e fechamento em 10/12 às 04h de Cuiabá. A leitura protege a comparação até esse instante. O fechamento real segue futuro.

| Referência suíça | Verificação da v66 |
| --- | --- |
| Grade e ação dos cartões | Chrome 1440 e 390 px, seis e duas colunas. Seis seleções no mesmo documento, texto e destaque corretos, guia aberto primeiro. |
| Consulta independente | Abertura e fechamento de outro guia mantiveram a escolha. Editor recolhido fora do Personalizado e ajustes persistentes ao alternar fases. |
| Inicial | Os seis percursos até a Inicial preservaram oito palpites. Verificadas a mistura ajustada e a volta de uma troca para HLTV na Inicial. |
| Encerradas | Nos Stages 1, 2 e 3, seis cartões, grade responsiva, destaque e guias da Valve e da IA. Retorno ao Personalizado dos playoffs preservado. |
| Comparações | Seis linhas no comparador. Brier aguardando partidas. A confirmação numérica de séries futuras restringe-se ao ensaio fictício. |

Ensaio público final até 04h04min04s com contextos descartáveis e todos os envios bloqueados. A primeira asserção de ausência de escritas incluiu solicitações da hospedagem fora da API. O teste passou a distingui-las, mantendo o bloqueio integral. Nenhuma tentativa de gravar na API da aplicação, nenhuma inscrição de teste pública. Celular emulado, sem validação física ou conclusão sobre compreensão humana.

## Devolução ao Organizar pedidos do site

> Concilie a correção da v66 à revisão ORG-GOV-20261208-r10 ou à sucessora, sem duplicar pedido. Registre o aceite técnico de paridade desta página no contexto 014 e a relação com 008. Mantenha a observação de 008, o escopo independente de 009 e a consolidação permanente de 014 em seus estados próprios. Não envie conclusões ao auditor nem altere código, histórico ou prazos. Preserve 013 encerrado e as entregas anteriores. Confirme a revisão e os arquivos alterados.
