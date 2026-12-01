# Sugestões para o Pick’em dos Broxinhas

Propostas para decisão do grupo em 27/11/2026. A ordem abaixo considera o que ajuda já durante o Stage 2 e o que ganha valor depois da final. O [planejamento do campeonato](planejamento-stage-2-e-playoffs.md) reúne os compromissos de entrega.


**Decisão de 01/12.** As melhorias opcionais de interface, desempenho e celebração aguardam a reconciliação estratégica. Os drafts de miniaturas do Geral já estão disponíveis para avaliação pelo organizador. A ajuda contextual e a medição de desempenho continuam como sugestões independentes. [Fila central e critérios do 007](https://github.com/marcosvtm/sala-do-pickem/blob/main/docs/pedidos-e-prioridades.md#pedido-ativo-007---miniaturas-dos-cartões-no-ranking-geral)

## Para o Stage 2 · Mais espaço para o que o jogador veio fazer

| Onde | Mudança sugerida | Como avaliar |
| --- | --- | --- |
| Partidas | Manter as ações principais da chave visíveis e mover as instruções sobre projetar, fixar e desfazer resultados para um **(?) Como usar a chave**. Posicionar o controle junto ao título. | Em 360–390 px, o primeiro confronto fica visível mais cedo. Uma pessoa encontra a ajuda e consegue desfazer a própria projeção. |
| Ranking da fase | Usar um único **(?) Sobre a pontuação** junto aos cabeçalhos. Explicar com um cartão que tem 2 acertos e 7 vivos. Os dois acertos já fazem parte dos sete vivos, e até cinco outros picks ainda podem pontuar. “Chance de 5+” é a estimativa de alcançar cinco acertos com o modelo salvo. | Quem consulta a classificação consegue distinguir o que já pontuou, o máximo ainda alcançável e a probabilidade de passar. Os rótulos e números ficam visíveis para comparação. |
| Modelos | Deixar uma frase em cada modelo dizendo o que o diferencia e manter a ação “Usar no cartão” à vista. Reunir método, data dos dados e link para o estudo na explicação expansível já existente. | Uma pessoa identifica qual modelo está usando e consegue descobrir de quando são os dados sem precisar percorrer várias telas no celular. |

**Comportamento do (?).** Dar ao botão um nome que faça sentido ao leitor de tela, como “Como usar o chaveamento”. No computador, abrir a explicação curta por foco ou ao passar o mouse. No celular, abrir por toque. O usuário pode mover o ponteiro até o texto, fechar com Escape ou toque fora e continuar de onde estava. Para explicações longas com links, preferir o painel expansível por clique. Manter visíveis informações que mudam uma decisão, como prazo, nick confirmado e atraso do placar. [Orientação de acessibilidade do W3C](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html)

## Para a final · Celebrar e guardar a história do grupo

1. **Parabéns no Ranking Geral.** Depois da conferência do resultado definitivo, mostrar no topo do Geral o nick do vencedor, a pontuação e a contribuição das quatro fases. Dar acesso ao cartão de cada fase. Se houver empate em primeiro, exibir os vencedores juntos. Um link “Ver resultado final” pode levar até esse bloco quem entra pela Inicial. O jogador escolhe quando abri-lo.
2. **Hall da Fama por edição.** Criar um mural permanente com “Singapura 2026”, campeão ou campeões do grupo, pódios de cada fase e links para os cartões originais. O primeiro registro disponível já conta uma história concreta, a vitória de LighT. com 5/10 no S1. Identificar separadamente o time campeão de CS2. Guardar a classificação publicada e a revisão de qualquer correção posterior. Um link no Ranking e no rodapé dá acesso ao mural nas próximas edições.
3. **Retrospectiva para compartilhar.** Depois do mural, avaliar uma imagem leve com o pódio, a pontuação e o link permanente da edição, usando o escudo do site e a tipografia existente. A imagem pode ser gerada uma vez por resultado definitivo e reutilizada no WhatsApp e no Discord.

## Organização e desempenho · Medir antes de escolher a mudança

| Prioridade sugerida | Onde vale investir | Como saber se valeu a pena |
| --- | --- | --- |
| Primeiro | **Medir o Ranking e a agenda em celular.** Comparar a primeira visita e uma segunda abertura. Registrar tempo até ler a classificação, tempo até aparecerem as chances, dados transferidos e intervalo entre um round confirmado na fonte e sua exibição. | Usar o mesmo conjunto de cartões, rede e aparelho na comparação. Isso permite distinguir espera pela fonte, processamento do servidor e cálculo no telefone. |
| Se a lista de participantes crescer | **Reaproveitar o trabalho entre visitas.** O ranking já usa cálculo fora da interface principal e cache local em memória. Se a medição indicar repetição relevante, experimentar guardar a chance por cartão, revisão, edição do modelo e conjunto de resultados oficiais. Mostrar os acertos enquanto as chances carregam. | Duas visitas com os mesmos dados reaproveitam o cálculo. Uma edição de cartão ou correção de resultado invalida a estimativa anterior. A medição deve mostrar ganho de tempo ou redução de processamento. |
| Entre rodadas e depois da final | **Ajustar o ritmo das consultas ao calendário.** Medir quantas leituras realmente trazem novidade. Concentrar consultas rápidas perto dos jogos e ao vivo. Para fases encerradas, servir o resultado conferido e prever nova leitura quando houver correção oficial. | Reduzir consultas repetidas ao banco e aos provedores por visitante. Comparar o atraso de atualização em partidas simultâneas antes e depois. |
| Antes da próxima virada | **Mostrar ao organizador quando as fontes foram atualizadas.** Distinguir a última tentativa de consulta, a última mudança observada e a última confirmação oficial. Na abertura de uma fase, indicar qual time ou confronto ainda aguarda confirmação. | Diante de um placar parado ou fase ainda bloqueada, o organizador identifica qual dado falta sem precisar abrir cada partida. |
| Para o arquivo da edição | **Servir o resultado final a partir de uma classificação consolidada.** Usar o mesmo registro para o Geral, a comemoração e o mural. Manter o caminho de correção e identificar a revisão exibida. | As três telas mostram os mesmos pontos e empates. Visitar um Major encerrado dispensa refazer a classificação inteira a cada leitura. |

Minha ordem seria testar a ajuda contextual no Chaveamento, medir o Ranking no celular e combinar com o grupo como celebrar empates. O desenho do mural pode avançar com o resultado real do S1 enquanto a equipe prepara os cartões das próximas fases.
