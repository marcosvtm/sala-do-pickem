# Encerramento de Singapura 2026 · SUG-06 a SUG-09 e PL-13

**08/12/2026 · implementação isolada.** O proprietário aprovou o conceito da celebração, a estrutura inicial do Hall e uma primeira arte simples. A ativação continua condicionada à apuração final. Todas as capturas abaixo usam os cinco participantes fictícios do ensaio PL-13. Nenhum resultado futuro foi consultado nem proclamado.

| Cenário | Computador | Celular | PNG para compartilhar |
| --- | --- | --- | --- |
| Dois participantes em primeiro lugar | [1280 px](compartilhado-1280.png) | [390 px](compartilhado-390.png) | [Arte de ensaio](arte-1.png) |
| Correção documentada, primeiro lugar individual | [1280 px](individual-1280.png) | [390 px](individual-390.png) | [Arte de ensaio](arte-2.png) |

## Funcionamento

- **SUG-06.** [Projeção pública](../scripts/hall-edicao.js) derivada do arquivo reconciliado. O cálculo permanece no [PL-13](../scripts/arquivo-major.js). O navegador recebe apenas edição, versão, data de conferência, equipe campeã, fases, nicks, colocações, pontos, desafios e links públicos com suas revisões. As versões anteriores mantêm a pontuação da época. Cada link continua levando ao cartão original do site, cuja exibição acompanha as correções vigentes.
- **SUG-07.** A celebração só aparece no Geral. Mostra todos os campeões conjuntos, seus cartões, pontuação e desafios. Conserva o troféu, louros e tratamento dourado. A navegação pelas fases mantém o componente fora de vista nas classificações específicas.
- **SUG-08 e 011.** O Hall expansível contém o pódio geral, a equipe campeã do Major separada, os quatro pódios por fase, a classificação completa e o histórico de correções. As posições repetidas são preservadas. O histórico fica em segundo plano. A projeção é por edição, com apresentação independente da apuração. Novas edições exigirão fonte, identidade e regras próprias.
- **SUG-09.** A [arte](poster.js) é gerada no navegador, sob demanda, em PNG de 1080 px de largura e altura adaptável. Cada revisão tem seu nome de arquivo. A imagem não inclui códigos técnicos, fotos ou dados internos. Após o primeiro pedido fica disponível um link direto para novo download. Nenhuma mensagem é enviada automaticamente.

## Ativação futura no Ranking

1. Aguarde as oito séries oficiais. Resolva divergências, reconcilie D1, participantes, desafios e empates e confira o [procedimento PL-13](../docs/arquivo-major-20261207.md). Teste restauração, links, computador e celular. Se o horário oficial da final mudar, confira a fonte congelada usada pelo exportador antes de prosseguir.
2. Preserve o arquivo privado íntegro. O PL-13 produz um documento provisório mesmo quando já está completo. A decisão de torná-lo definitivo é registrada separadamente pelo responsável após verificar os dados. O arquivo de entrada privado é uma lista em ordem de revisão. Cada elemento tem `snapshot` com o retorno exato de `archiveMajor` e `acceptance` com `sha256` daquele retorno, `status` definitivo, `acceptedAt` em ISO 8601 e os seis campos booleanos `officialResults`, `noDisputes`, `standings`, `restoration`, `linksDesktop` e `linksMobile`. Só registre verdadeiro para verificações efetivamente concluídas. Esse registro operacional não é uma assinatura digital nem substitui as evidências privadas. Não edite o snapshot para simular aceite.
3. Em cópia local protegida e isolada, com a pasta .local disponível, execute `node scripts/hall-preparar.js .local/aceites-hall.json`. O [gerador](../scripts/hall-preparar.js) exige a cadeia completa, a edição e os confrontos conferidos, a data mínima da final, o resultado de cada partida e o aceite correspondente a cada hash. Recusa ensaios, arquivos incompletos ou alterados e recibos futuros. Gera uma pasta inédita .local/hall-rN com ranking.html e quatro arquivos sob hall/. Nenhum conteúdo privado de origem deve ser copiado para a aplicação.
4. Compare esses cinco arquivos com a versão efetivamente publicada. Integre a candidata em ambiente isolado e valide novamente links, ausência versus zero, revisão ativa, imagens, responsividade, fases e a leitura do Ranking. O módulo não deve aparecer nas classificações por fase. Só então publique pelo procedimento do site. O gerador não instala, publica ou grava no banco. Para correções, preserve a versão anterior e repita com a cadeia ampliada. Se houver inconsistência, retire o bloco comemorativo e mantenha o arquivo e as escritas intactas.

## Ensaios reproduzíveis

Na raiz do checkout, execute `node --test tests/arquivo-major.test.js tests/hall-edicao.test.js`. A bateria registra sete testes, incluindo a recusa de apuração incompleta, evidência ausente, adulteração, data impossível e quebra da cadeia. O caminho positivo do gerador usa contrato e relógio simulados. A demonstração não é uma apuração real.

Com Playwright e Chrome disponíveis, defina PLAYWRIGHT_MODULE e CHROME_PATH quando necessário e execute `node encerramento/verificar.mjs`. O teste usa exclusivamente arquivos locais, intercepta a rede e regenera capturas e PNGs fictícios. Exercita 1280, 390, 360 e 320 px, teclado, toque emulado, quinze links, nomes longos, histórico, resultado compartilhado e individual e troca de visibilidade do Geral. Nenhum ensaio em telefone físico, aplicativo de mensagens ou leitor de voz foi realizado.

## Direções exploratórias

A identidade do Hall poderá evoluir com pódios personalizados, avatares ilustrados ou animados, fotos com consentimento individual, montagens humorísticas e comparações históricas adequadas à regra de cada edição. A imagem pode evoluir como anúncio esportivo dos vencedores. Não há compromisso de implementação, coleta de fotos nem criação de avatares nesta etapa.
