# Aceite do Eixo Central e verificação prévia de 07/12/2026

Desenvolvimento do website · Cuiabá (UTC−4) · branch local `feature/playoffs-d1`.

## PL-08 · Decisão encerrada

Marcos aprovou definitivamente o desktop B do commit `4b22ac8` e manteve o celular já aprovado. Na tela ampla o pódio único fica acima, a Grande Final no mesmo eixo das semifinais e a disputa pelo terceiro lugar centralizada abaixo. No celular o pódio fecha a chave. Preservar o acabamento dos componentes. [Referência desktop](../preview/playoffs/podio-desktop/acima.png) e [referência mobile](../preview/playoffs/podio/axis-base-390.png).

A implementação `4386875` incorpora a geometria e os conectores da prévia à renderização de Partidas. A comparação RGB das capturas com os mesmos palpites deu zero pixels divergentes a 1440 e 390 px. Referências históricas mantidas. O aceite cobre o Eixo Central. Não se estende ao Ranking Geral 007/013 ou à aprovação em produção.

## PL-06 · Proteção e retorno

- O projeto da v60 permaneceu ativo, publicação `dbc4229` bem-sucedida, sem segredo de ativação dos playoffs. Em duas passagens pelas cinco tabelas as projeções coincidiram. As três tabelas de participação foram lidas integralmente. Nenhum registro real de teste foi criado ou alterado.
- Nova cópia local protegida por DPAPI às 18h47, fora do Git e do pacote. Arquivo `.local/participacoes-pos-aceite-B-20261207.dpapi`, SHA-256 `6bddc98d45ef2e11ec93f2cf31ff34840efe903a2deeb42294ca95a48852ac38`. Conferência campo a campo por ID contra a cópia das 18h04 sem divergências. Restauração em memória das duas cópias com `scripts/participation-backup.js verify` e `.local/competicao-s1-s3-20261207.json`. Integridade e revisões verificadas. 27 registros, 26 ativos, um retirado, três modelos pessoais e vínculos de dez participantes. A tabela legada de recuperação continua vazia. Acertos 23, 38 e 37, com 35 desafios confirmados no Geral.
- Os 99 resultados suíços do banco conferem com o arquivo esportivo. Os três stages constam encerrados. Nenhum resultado registrado nos playoffs. A observação histórica do instante exato do fechamento do S3 segue indisponível.
- Limitação técnica mantida. A leitura da hospedagem trunca quatro agendas, o documento da edição S2 e seu registro de reconstrução. Esta recuperação usa fontes esportivas verificadas. Não é uma exportação nativa integral do banco. O conector disponível não fornece exportação D1. Preservar o banco em uso, sem migração, sem restauração destrutiva e sem substituição de escritas novas. Manter a ação técnica de obter e testar a cópia integral antes da virada. As cópias locais dependem do mesmo perfil Windows.
- Reversão ensaiada em base sintética, v60 → candidata → v60 → candidata. Preservados os cinco cartões de ensaio, duas revisões posteriores, autoria, vínculos e modelo. Antes da implantação, reconferir todo incremento. Se houver incidente de escrita, pausar somente a fase e preservar as revisões mais recentes.

## PL-09 e PL-10 · Agenda e operação

Em 07/12 às 18h45, as respostas da [PGL para o S3](https://news.pglesports.com/api/groupStageEndpoint?stage=3) e [para os playoffs](https://news.pglesports.com/api/playoffsEndpoint) coincidiram byte a byte com as [fontes já conciliadas](../preview/playoffs/fontes/). Oito classificados, quatro pares, semis e duas decisões conferidos. Sete MD3 e final MD5. A primeira quarta segue em 10/12 às 05h, com bloqueio em **10/12 às 04h de Cuiabá**. O [regulamento publicado](https://pickem-dos-broxinhas.marcosvtm.chatgpt.site/regulamento.html) confere com o conteúdo local. A conexão do estudo continua independente da abertura manual e do Neutro. Nenhuma entrega congelada de playoffs localizada no chat científico consultado nesta revisão.

- Build do Worker `d58838ddfb6698acfab0d7b8fc45ed64985e12ba310dabe32a03dd0cbb171db6` (SHA-256). 111/111 testes passaram, inclusive prazo, pontuação, desafios, recibos e falhas de gravação. O ensaio `node preview/playoffs/verify-worker.mjs` no pacote compilado conferiu rotas, arquivos incorporados, agenda e bloqueio sem liberação válida. Ele aguarda também o trabalho em segundo plano antes de fechar o banco.
- Chrome local, testes `verify-axis.mjs` em 14 larguras, `verify-home.mjs` em nove, `verify-pages.mjs` nas quatro páginas e fases em dez larguras. Toque emulado, arraste, teclado, inversão da final, correção do terceiro lugar, sugestão, confirmação, edição, revisão e prazo passaram. Sem escrita em produção.
- Revalidar no momento de ativar a mesma edição `sg26-playoffs.v1`, a agenda, o relógio e os dados. Manter o projeto, o endereço, o banco e os links. Não declarar publicação, disponibilidade, primeiro recibo ou fechamento real antes de conferir cada evento.

## PL-07-COM · Comprovado antes da abertura

O quarto print de 07/12 comprova o envio pelo organizador no grupo de WhatsApp às **18h53 de Cuiabá**. A [mensagem](aviso-grupo-playoffs-d1.md) informa o terceiro lugar opcional de um ponto, os dois pontos por vencedor no caminho do título, os 45 pontos, o desempate, o prazo e o link da regra D1. A consulta preliminar da terça não foi utilizada como recibo. A prova original continua no chat com o organizador. Não se presume leitura individual.

Às 18h55 a PGL devolveu novamente as duas fontes idênticas às arquivadas e o site ainda registrava a fase em preparação. Após a explicação da limitação da leitura do banco, Marcos autorizou explicitamente publicar e abrir no mesmo projeto e banco, sem migrações, com a recuperação da participação já validada. A exportação integral dos seis campos truncados fica pendente, por decisão expressa. Essa exceção substitui a exigência de fazê-la antes desta virada. Não atesta implantação nem recebimento de cartões.

[Passagem de responsabilidade](encaminhamento-organizar-eixo-20261207.md).

## Publicação e aceite operacional da v61

Em 07/12/2026 às 19h00 de Cuiabá, a hospedagem confirmou a publicação da [v61 no endereço existente](https://pickem-dos-broxinhas.marcosvtm.chatgpt.site/). Commit `6e148d98c7039c2d1cff709c3a4b874b97ada9bf`, implantação `appgdep_6b173a7e9a6881919534dd2244e1d7cb`, Worker SHA-256 `cb189c57a899c4218450d6f2717e509e0e67b5fc0bcdbce8a932c79878fae03b`. A diferença para o build de ensaio se limita aos caminhos das dependências. Mesmo banco, sem migração ou restauração em produção.

- Às 19h01, após a propagação, `/api/stages` e `/api/playoffs/edition` confirmaram os playoffs abertos como fase inicial, edição `sg26-playoffs.v1`, regra D1, oito equipes e bloqueio configurado para **10/12 às 04h de Cuiabá**. Escolha manual e Neutro 50/50 disponíveis. A IA específica continua pendente.
- Na conferência após a publicação, os 27 registros de cartões, os três modelos e a tabela legada de recuperação coincidiram campo a campo com a leitura anterior. Preservados os vínculos de dez participantes e os 99 resultados suíços. A exceção autorizada em PL-06 mantém pendente a exportação completa dos seis campos técnicos.
- Chrome em produção a 1440 e 390 px, com toque emulado na largura menor. Inicial, Partidas, Modelos, Ranking Geral e Ranking dos Playoffs abriram sem transbordamento horizontal. Conferidos sugestão e aplicação ao rascunho, identificação, aceite e diálogo de confirmação, quatro quartas na agenda, chave interativa e posição do pódio nas duas composições. O ensaio cancelou o diálogo antes do envio e bloqueou escritas. Ao consultar em Partidas o cartão ainda não enviado, cada navegador recebeu 404 e exibiu a chave sem cartão vinculado.
- A gravação e a recuperação foram testadas em isolamento. Não se atesta aqui o primeiro recibo real nem o fechamento futuro. Conferir esses eventos quando ocorrerem, preservando todas as revisões posteriores à abertura.
