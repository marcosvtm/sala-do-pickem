# Inicial e Eixo Central · 08/12/2026

Desenvolvimento do website · Horários de Cuiabá. O handoff de Marcos posterior à ORG-POS-AUDITORIA-20261208-r16 substitui a orientação anterior sobre ordenação e geometria. A publicação da Inicial foi autorizada separadamente.

## Inicial · v71 publicada e verificada

[Site público](https://pickem-dos-broxinhas.marcosvtm.chatgpt.site/) · 05h33min59s. Código 8d609629b35a6fea5563ff1512dd6180d4daa060, fonte Sites a7016a308286ea8a96c53d31ba17723bad3df20b, configuração 2. Conferidas as árvores dist e2b33582d7cccee47ccd20a11c96558fd357f9d1 e server 349989ee93c3db2df91683a3b44d78d2b6706a19. Possível retorno à v70 com o mesmo banco, sem reverter escritas.

- Alterados apenas home-phases.js e phase-agendas.js no pacote. A Inicial reutiliza o catálogo oficial e os painéis existentes. Sem nova consulta de ordenação ou novo temporizador. A primeira agenda abre por padrão. A troca de fase ainda abre a agenda selecionada, sem reordenar o campeonato, e a atualização do catálogo respeita a consulta manual.
- A fase em curso vem primeiro. Seguem as futuras em ordem crescente e os históricos do mais recente ao mais antigo. Entre fases, a próxima programação fica à frente. Ao terminar o Major, todos os títulos levam “Histórico”, começando pelos playoffs. O estado de conclusão oficial é independente do fechamento dos picks.
- [Testes de ordenação](../tests/home-agendas.test.js) e [ensaio de navegador](../scripts/qa-home-agendas.mjs). Passaram 130/130 testes, transições com catálogo simulado, históricos finais, foco, rodada, mapa aberto e trocas de fase. Em isolamento também passaram os testes de UX da v69, sigilo e U7. O encerramento definitivo foi simulado.
- Em produção, acessos somente por leitura confirmaram Playoffs abertos acima dos históricos 3, 2 e 1, troca de fase e mapas em 1440 e 390 px. Capturas na cópia local de Desenvolvimento em .local/inicial-publicada/1440.png e 390.png. U7 verificado em 15 percursos nas quatro fases, incluindo 360 px. Sigilo anônimo conferido em 1280 e 390 px. Uma inscrição protegida, 26 cartões suíços públicos e acesso indevido por chave inválida recusado com 403. Às 05h34min18s, edição sg26-playoffs.v1, Modelo IA igual ao controle, fechamento em 10/12 às 04h.
- Pré e pós sem mudança nos campos comparáveis dos 28 registros de cartões, 3 modelos avulsos, vínculos, edições e resultados fixados. Restauração da cópia protegida testada em memória, incluindo recibos e rejeição no limite. Mantém-se a limitação de PL-06 sobre a projeção de quatro agendas, quatro campos de edição/reprodução e uma configuração longa. PL-10 aguarda o evento real.

## PL-08 · Nova direção vigente, geometria em avaliação

[Prévia revisada offline](../preview/conectores/revisada.html) · 107a10fe5f21d244a8b522b8e5a26b1094acdb48 · [Primeira prévia preservada para comparação](../preview/conectores/index.html). O servidor local iniciado por `node preview/conectores/serve.mjs` entrega somente a revisada. Os onze exemplos reutilizam a chave pública, a matriz congelada e o motor original. As escolhas e os resultados demonstrativos ficam isolados em memória.

**Decisão que substitui E21/E22.** A leitura e a estética prevalecem sobre a ancoragem exata. Não exigir que o bronze siga a linha do derrotado nem que o celular reproduza o desktop. As tolerâncias da primeira prévia, a interrupção do bronze e os corredores no centro do celular são registros históricos, sem força de critério para a integração futura.

- No desktop, o título acompanha as equipes. Diferenças até 18 px são absorvidas numa horizontal na altura média, com deslocamento máximo de 9 px por ponta. As maiores usam uma dobra ortogonal. O bronze retoma a saída inferior em L da v70, sem interrupções.
- No celular, os caminhos são fixos. A primeira quarta de cada coluna contorna a lateral externa e a segunda aproveita o pequeno intervalo direto até a semifinal. As saídas inferiores separam título e bronze. Nenhum feixe de linhas ocupa o centro. O pódio permanece na base.
- O título vai do cinza ao verde com traço contínuo. O bronze vai do marrom dessaturado ao laranja, tracejado. Oito ligações, legenda, pódio, estados e composição preservados.

| Cenário | Desktop | Celular |
| --- | --- | --- |
| Sem escolhas | [1440](../preview/conectores/revisada/1440-empty.png) | [390](../preview/conectores/revisada/390-empty.png) |
| G2 e FURIA | [1440](../preview/conectores/revisada/1440-ex1.png) | [390](../preview/conectores/revisada/390-ex1.png) |
| FUT e Vitality | [1440](../preview/conectores/revisada/1440-ex2.png) | [390](../preview/conectores/revisada/390-ex2.png) |
| Oficial simulado e escolhas | [1440](../preview/conectores/revisada/1440-mixed.png) | [390](../preview/conectores/revisada/390-mixed.png) |
| Pódio completo | [1440](../preview/conectores/revisada/1440-full.png) | [390](../preview/conectores/revisada/390-full.png) |

[Verificação visual e estrutural](../preview/conectores/check.mjs) · [Interação](../preview/conectores/interaction.mjs) · [22 capturas](../preview/conectores/revisada). Passaram as quatro combinações de semis, cenários vazio, parcial e completo, projeção, fixação, movimento por teclado, arraste com mouse e toque, desfazer, limpar, invalidação e atualização oficial simulada. Redimensionamento em 320, 600, 880, 881, 1024, 1440, 1920 e retorno a 390 px. Verificados traços, cores, estabilidade móvel e do bronze, ausência de microdegraus, interseções de segmentos, invasão de cartões e rolagem lateral nos casos exercitados.

### Arraste rápido e Desfazer

O [ensaio comparativo](../preview/conectores/gesture-check.mjs) em Chrome 158.0.8127.108 reproduziu o sintoma na geometria v70, na revisada e em HTML com um botão nativo sem motor ou manipulador de arraste. Com dois movimentos abruptos e soltura imediata, o toque 550 ms depois emitiu pointerup e touchend sem click nos três casos. Sem espera, o resultado variou. Com pausa de 140 ms antes de soltar, os três controles receberam click. O arraste contínuo de 15 movimentos também passou nos três. O teste conferiu a reversão da escolha sempre que o navegador gerou o clique.

O resultado indica supressão do clique na sequência sintética e não demonstra regressão do Eixo Central. Não se adicionou outro acionador que pudesse desfazer duas vezes. Repetir o gesto em aparelho físico continua recomendado.

**Aceite.** Direção revisada registrada. Prévia implementada e testada. Marcos avalia a geometria antes da integração e publicação. Nenhuma mudança de conectores em produção.

## Organizar pedidos do site

Documento · sites/playoffs-d1/docs/devolucao-inicial-v71-pl08-20261208.md

```text
Concilie C:/Users/marcospc/Documents/CS2 Major/sites/playoffs-d1/docs/devolucao-inicial-v71-pl08-20261208.md com a r16 ou sucessora. Atualize agora a fila, planejamento e propostas sob sua custódia. Registre a ordenação temporal da Inicial publicada e verificada na v71 (8d60962). Em PL-08, marque como superados os requisitos rígidos de ancoragem de E21/E22. Prevalecem clareza, simplicidade, título dinâmico sem microdegraus no desktop, bronze estrutural inferior e celular fixo. A prévia revisada 107a10f está testada e aguarda o aceite visual de Marcos. Mantenha separadas as etapas de aceite, integração e publicação. Preserve o histórico, o limite da emulação de toque, U7, 014, 015, PL-06 e a observação real de PL-10. Devolva a revisão e os estados registrados. Não altere código, produção, dados ou previsões e não execute lote E nem migração.
```
