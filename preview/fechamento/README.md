# Galeria de avaliação · 007-A, seletor, 011 e SUG-06–09

**Somente ensaio local.** Abra [a galeria](index.html) no navegador. A galeria lê arquivos estáticos do projeto. Nenhum apelido, cartão, vencedor ou resultado exibido aqui representa uma inscrição ou apuração reais. O teste roda sem rede. Esses arquivos ficam fora da pasta publicada.

## Decisões independentes

| Prévia | Computador | Celular | Recomendação |
| --- | --- | --- | --- |
| [007-A · Geral](index.html#geral) | [1280](geral-1280.png) | [390](geral-390.png) · [360](geral-360.png) | Aprovar uma faixa por fase, mantendo a coluna Pontos. O detalhe abre pelo valor à direita. |
| [007-A · três fases](index.html#geral) | [1280](tres-1280.png) | [360](tres-360.png) | Omitir a faixa da fase futura. Mostrar ausência e zero separadamente. |
| [Seletor da Inicial](index.html#seletor) | [A](../playoffs/seletor/A-1440.png) · [B](../playoffs/seletor/B-1440.png) | [A](../playoffs/seletor/A-390.png) · [B](../playoffs/seletor/B-390.png) | A conserva escudo e nome juntos e acomoda nomes longos. As duas prévias originais continuam disponíveis. |
| [SUG-07 · Celebração](index.html#celebracao) | [1280](celebracao-1280.png) | [390](celebracao-390.png) | Um bloco no Geral após apuração com todos os vencedores, pontos, desafios e cartões. |
| [011 e SUG-08 · Hall por edição](index.html#hall) | [1280](hall-1280.png) | [390](hall-390.png) | Separar o campeão esportivo das pessoas premiadas. Permitir consultar todos os cartões dos vencedores e cada pódio de fase. |
| Hall provisório | [1280](provisorio-1280.png) | [390](provisorio-390.png) | Identificar a liderança e aguardar o resultado oficial antes dos parabéns. |
| Hall corrigido | [1280](corrigido-1280.png) | [390](corrigido-390.png) | Expor o motivo da revisão e acesso à anterior. |
| [SUG-09 · Imagem opcional](index.html#imagem) | [1280](imagem-1280.png) | [390](imagem-390.png) | Derivar o material da revisão aprovada. Adiar exportação e compartilhamento até haver demanda. |

Os cenários **3 fases**, **Abertura**, **4 fases** e **Lacuna** exercitam fase futura, pendência, acerto, erro, palpite possível, bronze omitido e falta de evidência. O último retém a pontuação e suprime os detalhes indisponíveis. Os símbolos e as informações dos escudos estão disponíveis por foco, toque e mouse. O teclado abre o cartão, troca a fase e volta ao controle de origem ao fechar. Atualizar é uma operação simulada sobre o mesmo recorte local. Integrar a expansão ao site, buscar cartões sob demanda e reaproveitar respostas pertencem a 007-B, após aceite.

## Origem e revisão

- 007-A usa palpites sintéticos, equipes do projeto e históricos suíços de ensaio. O gerador usa os avaliadores de suíço, playoffs e Geral do site. A interface recebe números prontos. Lótus e Nilo dividem a posição, Vento tem a mesma pontuação e um desafio a menos. Em Neblina há um zero e uma fase sem cartão.
- SUG-06 é uma projeção do [ensaio PL-13](../../scripts/arquivo-major-ensaio.js), validado por [verifyArchive](../../scripts/arquivo-major.js). Celebração, Hall e imagem consomem a mesma revisão. O exemplo parcial deixa apenas as quartas confirmadas nos playoffs e usa os avaliadores D1 para a classificação provisória. Na revisão 1, Alfa e Beta dividem a vitória com 45 pontos e 10 desafios. No ensaio de correção, o cartão de Beta na revisão 3 não inclui palpite de terceiro lugar. A revisão 2 do arquivo mantém Alfa com 45 e apresenta Beta com 44. O vínculo à revisão original é validado antes de gerar a prévia. Apenas o banco descartável do ensaio sofre alteração.
- Em produção, recomenda-se gerar uma projeção somente de leitura a cada revisão validada, com referência à edição e à versão D1. Preservar os links e cartões originais no arquivo protegido. Regenerar a apresentação após cada correção e invalidar apenas o cache daquela edição. Custo moderado para publicar uma visão segura e testá-la contra o arquivo. Benefício direto para todas as telas que exibem o mesmo resultado. PL-13 permanece independente das decisões visuais.
- SUG-09 usa a mesma projeção. Se aprovada, a imagem deve exibir edição, estado e revisão, contemplar todos os vencedores, ter descrição textual e identificar versões substituídas na página de origem. O custo adicional vem principalmente dos testes com empates numerosos e apelidos extensos. A prévia não contém envio, exportador ou persistência.
- **011.** Pontos, colocação, desafios e presença são legíveis dentro da edição com o regulamento registrado. Também é possível listar por edição a participação e os títulos efetivamente conquistados. Entre formatos distintos, pontuação bruta, fração do máximo e quantidade de acertos não estabelecem dificuldade equivalente. Um recorde transversal ou indicador de evolução exige avaliação pelo Estudo do modelo IA das oportunidades, regras, ausências, tamanho e composição dos grupos, chave, dificuldade de previsão e incerteza. A galeria mantém o recorte por edição.

## Reprodução

Na raiz do site, com Node 24, execute `node preview/fechamento/gerar.mjs`. O gerador lê apenas insumos do repositório e a base sintética em memória. O arquivo estático de demonstração exclui UUIDs, links de inscrição, credenciais e dados de participantes reais. Duas gerações consecutivas produziram o mesmo SHA-256.

Execute `node preview/fechamento/verificar.cjs` com Playwright disponível localmente. Opcionalmente use PLAYWRIGHT_MODULE e CHROME_PATH para indicar o módulo e o navegador locais. A verificação renova as capturas.

Em Chrome, 1280, 390, 360 e 320 px passaram no ensaio sem acesso à rede. Verificados expansão simultânea, retorno de foco, abertura pelo teclado, Escape, toque em escudo, alternância de fases e revisões, empate, ausência, zero, pendência, bronze omitido, imagens e largura da página. Dez escudos couberam a partir de 360 px. Em 320 px, o foco no último escudo deslocou somente a faixa. O ensaio usa emulação de toque, sem aparelho físico ou leitor de tela. O seletor é apresentado pelas capturas originais. A galeria não mede o desempenho de APIs reais.
