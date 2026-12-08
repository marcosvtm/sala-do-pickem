# Histórico do Pick’em dos Broxinhas

Singapura 2026 · Entregas verificadas até 27 de novembro de 2026 · Horários de Cuiabá (UTC−4).

Este registro acompanha o site do grupo. A data de cada entrada é a da entrega ou conferência. Quando uma etapa passar nos critérios de aceite em produção, acrescentar aqui a data, a mudança observada e a evidência, e retirá-la do [planejamento ativo](planejamento-stage-2-e-playoffs.md).

## Até 23/11 · Primeiro cartão do Major

- Entrou no ar o cartão suíço do Stage 1, com duas vagas para 3–0, seis para 3–1 ou 3–2 e duas para 0–3. O grupo passou a poder salvar, consultar e compartilhar cartões. O servidor passou a aplicar o prazo de edição. Novos visitantes começaram com um cartão vazio. [Primeiro sistema de cartões](https://github.com/marcosvtm/sala-do-pickem/commit/c56aec6) · [Estado inicial de um novo visitante](https://github.com/marcosvtm/sala-do-pickem/commit/b4f9463)
- O simulador passou a estimar a chance de acertar pelo menos cinco picks, comparar modelos e sugerir cartões. Entraram Neutro, Ranking Valve, Ranking HLTV, Forma recente, o estudo de IA do S1 e o modelo personalizado com pesos e ajustes por equipe. Cartões e modelos publicados ganharam links próprios. [Mistura dos modelos](https://github.com/marcosvtm/sala-do-pickem/commit/73929e9) · [Estudo do Stage 1](https://singapore-major-pickem-2026-br.marcosvtm.chatgpt.site)
- A identidade visual passou a reunir o banner do FalleN, fotos do grupo, o escudo do leão e a imagem de compartilhamento. [Banners](https://github.com/marcosvtm/sala-do-pickem/commit/27e0028) · [Prévia dos links](https://github.com/marcosvtm/sala-do-pickem/commit/44c8b27)

## 24/11 · Agenda, chaveamento e participação entre fases

- A agenda passou a distinguir o placar de rounds do placar em mapas. As MD3 ganharam histórico expansível por mapa. O placar ao vivo usa CT/TR quando há evidência do lado, acompanha a troca de lados e identifica a atualização. Ao encerrar, o vencedor ganha destaque. O chaveamento distingue resultados oficiais, projeções e partidas ao vivo. Links da HLTV abrem em outra aba. [Lados por mapa](https://github.com/marcosvtm/sala-do-pickem/commit/557f398) · [Agenda MD3](https://github.com/marcosvtm/sala-do-pickem/commit/8693533) · [Chaveamento](https://github.com/marcosvtm/sala-do-pickem/commit/e39aab8)
- Cartões e Ranking se uniram em **Ranking Broxas**, com classificação geral, visão por fase e acesso ao cartão e modelo de cada pessoa. A consulta de nicks ao Chopp saiu desse percurso. Os links antigos de cartões continuaram funcionando. O ranking conservou a sua foto, e a foto do grupo no bar passou para Partidas. [Unificação](https://github.com/marcosvtm/sala-do-pickem/commit/8e75a18)
- Depois do prazo, um visitante pode escolher um cartão público para acompanhar e simular no celular ou em outro navegador. Para salvar em uma nova fase, escolhe o participante e confirma o nick antes do envio. O vínculo permite somar as fases no Geral. O ensaio em cópia isolada cobriu segundo aparelho, edição e repetição do envio. [Acompanhar cartão](https://github.com/marcosvtm/sala-do-pickem/commit/adb390a) · [Confirmação de nick](https://github.com/marcosvtm/sala-do-pickem/commit/9dd665c)
- Os seletores entraram nos banners da Inicial, Modelos, Partidas e Ranking. As fases disponíveis alternam o conteúdo na própria página. Na Inicial, cada fase tem cartão, simulação, agenda e prazo próprios. A versão visual escolhida para Modelos foi a da primeira entrega integrada. [Navegação da Inicial](https://github.com/marcosvtm/sala-do-pickem/commit/34eeeb8) · [Demais abas](https://github.com/marcosvtm/sala-do-pickem/commit/e4b90a0) · [Restauração do banner](https://github.com/marcosvtm/sala-do-pickem/commit/2738511)

## 25/11 · Preparação do Stage 2 e acompanhamento dos cartões

- A preparação cobriu os oito convidados e os 16 possíveis promovidos. A abertura do S2 passou a conferir a hora mínima, os classificados oficiais e os oito confrontos da primeira rodada. A prontidão de cada modelo passou a ser tratada separadamente. O editor permite copiar explicitamente um modelo anterior, reaproveitando ajustes das equipes em comum. A agenda passou a buscar sinais de partidas próximas mesmo com atraso na atualização do calendário. [Preparação da edição](https://github.com/marcosvtm/sala-do-pickem/commit/a2ac4ec) · [Abertura e placares](https://github.com/marcosvtm/sala-do-pickem/commit/8c67172)
- O ranking da fase ganhou **Vivos**, **Acertos** e uma faixa compacta com os dez escudos por categoria. A chance de 5+ é calculada com os resultados disponíveis. É possível expandir vários participantes, comparar os picks e abrir o modelo salvo por uma ação secundária. [Cartões compactos](https://github.com/marcosvtm/sala-do-pickem/commit/7530ae2) · [Ação Ver modelo](https://github.com/marcosvtm/sala-do-pickem/commit/23afcae)

## 27/11 · Resultado do Stage 1 e abertura do Stage 2

As 33 séries oficiais do S1 foram conciliadas com a apuração do grupo. **LighT. venceu o Stage 1 com 5/10.** Na conferência da virada, os oito cartões e nove modelos do S1 preservaram o conteúdo, o Geral reproduziu os acertos e um link de cartão anterior abriu o participante correto. [Ranking do Stage 1](https://pickem-dos-broxinhas.marcosvtm.chatgpt.site/ranking?fase=stage-1)

A versão 56 reconheceu os identificadores de Nemiga Gaming e The One usados pela PGL. Após a confirmação dos oito promovidos e dos oito confrontos, o S2 abriu às **11h27**, com fechamento programado para **27/11 às 23h**. A Inicial passou a abrir nessa fase. A edição disponibilizou Neutro, Valve (ranking de 02/11), HLTV (23/11), Forma recente atualizada com as séries do S1 e Personalizado. A IA entrou na versão seguinte, no mesmo dia. [Virada para S2](https://github.com/marcosvtm/sala-do-pickem/commit/00bfd6c) · [Agenda oficial](https://news.pglesports.com/api/groupStageEndpoint?stage=2)

### Versão 57 · Cinco entregas conferidas

| ID | Entrega publicada | Conferência registrada |
| --- | --- | --- |
| 005 | Modelo IA do S2 integrado. Edição `sg26-s2-regional-v2-20261127`, corte em 27/11 às 11h30. | Os 16 IDs e os 120 pares em cada formato coincidiram com o estudo. A MD3 usou a probabilidade da série diretamente. A seleção em Modelos, a comparação, a chance de passar, a sugestão e a mistura usaram a mesma edição. Uma aba já aberta recebeu a IA e manteve o peso zero. O salvamento com a identificação da edição foi conferido em cópia isolada. |
| 001 | Foto final dos sete integrantes aplicada a Partidas. | Arquivo conferido com a entrega do editor. Enquadramento e legibilidade verificados no celular e no computador. |
| 002 | Subtítulo “Acompanhe os jogos e explore os próximos confrontos.” e alinhamento dos banners de Partidas e Ranking. | Altura e alinhamento conferidos em 11 larguras entre 280 e 1280 px, inclusive com aviso de fase indisponível. |
| 003 | “Aberto” nos seletores das quatro páginas. | Texto conferido em 390 e 1280 px e prazo conferido no servidor. |
| 004 | Proporção do escudo da FUT corrigida. | No cartão expandido, escudos e siglas ficaram alinhados em 390 e 1280 px. A proporção também foi conferida no chaveamento. |

Na entrega da v57, passaram 74 testes automatizados. A conferência após a publicação comparou cartões, picks e configurações das duas fases e a soma do Geral. O estudo S1 continuou vinculado à sua fase. [Publicação da v57](https://github.com/marcosvtm/sala-do-pickem/commit/8eb3e1ca85afa47791e06803b001c09ef870fbfb) · [Estudo do Stage 2](https://singapore-major-pickem-2026-br.marcosvtm.chatgpt.site/stage-2)

Na revisão documental de 27/11, o catálogo público indicava S1 encerrado, S2 aberto como fase padrão e S3 e playoffs em preparação. As agendas futuras já têm leitura da PGL. A conferência encontrou 33 MD3 para o S3 e oito séries nos playoffs, incluindo o terceiro lugar e a final MD5. [Catálogo do site](https://pickem-dos-broxinhas.marcosvtm.chatgpt.site/api/stages) · [Agenda do S3](https://news.pglesports.com/api/groupStageEndpoint?stage=3) · [Agenda dos playoffs](https://news.pglesports.com/api/playoffsEndpoint)

## 01/12 · Correções após Website Revision

A revisão registrou o S3 em preparação na v57, uma falsa confirmação de salvamento e uma troca de resultados que o controle por quantidade poderia deixar passar. A operação confirmou as três condições. As sugestões de arquitetura, design do Geral, posicionamento e metodologia seguem para avaliação estratégica.

- **Abertura S3.** A PGL confirmou os oito pares iniciais e as 33 MD3. A edição congelada usa oito convidados e oito classificados, referência Valve de 02/11, HLTV de 30/11 e Forma recente com as 66 séries encerradas. A IA aguarda estudo próprio. O fechamento aplicado pelo servidor é 01/12 às 23h de Cuiabá. O ensaio com relógio controlado cobre o instante do limite. [Agenda oficial](https://news.pglesports.com/api/groupStageEndpoint?stage=3)
- **006.** O cliente passou a distinguir rascunho, envio, falha, conflito, confirmação e prazo encerrado. O aceite usa ID, revisão, conteúdo e autoria retornados na releitura. Testes com navegador em 1280 e 390 px cobriram duas abas, recarga, sessão de leitura independente, interrupção e atraso de rede, atualização concorrente, alteração durante envio e a preservação do link. O histórico guarda apenas o cartão que foi efetivamente recebido.
- **Apuração e fontes.** A leitura pública reproduziu a apuração independente do Website Revision. S1 teve oito cartões e 23 acertos somados. S2 teve nove cartões e 38 acertos. LighT. venceu as duas fases, com 5/10 e 8/10. O Geral tinha dez participantes e quatro participantes empatados na quarta posição. Cada fase teve 33 resultados. A Liquipedia confirmou em 30/11 a recusa de acesso para o uso de previsões. A continuidade da PGL passou a verificar os confrontos encerrados mesmo se o total de resultados permanecer igual.
- **Recuperação.** A cópia cifrada das 13h23 de Cuiabá inclui dezoito linhas de cartões, das quais dezessete ativas. A recuperação em memória reproduziu os dez totais do Geral, os vínculos, as revisões, as edições e os 66 resultados. Uma cópia esportiva com um resultado alterado foi recusada no ensaio. O procedimento e os limites estão no README.

**Publicação e aceite.** A v58 entrou no ar no mesmo endereço em **01/12/2026 às 13h38 de Cuiabá**. Às 13h39 o catálogo e a consulta da fase retornaram S3 aberto, com edição `sg26-s3-20261201.1`. A comparação integral do JSON confirmou todos os campos da edição. As 81 verificações automatizadas passaram, sem testes pulados. O site serviu os mesmos arquivos de salvamento, controle de edição, navegação e cálculo suíço usados nos testes. [Alterações da v58](https://github.com/marcosvtm/sala-do-pickem/commit/dfcd4bcfd7bd10cb0c86404911b197586012ce26)

Em Chrome, a **1280 e 390 px**, a Inicial apresentou dez vagas e sugeriu dez equipes distintas com o Ranking Valve. A simulação retornou a chance. Cancelar a confirmação de nick e IA pendente preservou o rascunho. Modelos exibiu cinco opções disponíveis, Partidas mostrou oito MD3 na primeira rodada com detalhes por mapa, e Ranking abriu o S3, o Geral e cartões antigos. A verificação pública foi de leitura, incluindo o diálogo até o cancelamento. O teste de criação e atualização com o mesmo ID foi executado contra o mesmo código em banco isolado.

Uma aba da v57 permaneceu em preparação mesmo após receber o catálogo novo. Seu primeiro recarregamento ocorreu durante a propagação. Dois acessos posteriores carregaram a versão nova corretamente. Para quem deixou a v57 aberta, a orientação é atualizar a página. A verificação pública dos Stages 1 e 2 após a publicação reproduziu os totais **13, 8, 7, 6, 6, 6, 6, 4, 3 e 2**. O prazo real das 23h ainda estava no futuro no momento do aceite.

**Para Strategic Reconciliation.** A apuração esportiva foi conciliada, o risco de regressão em respostas parciais da PGL recebeu teste e proteção, o 006 foi corrigido e a abertura do S3 foi verificada. Continua pendente a edição IA do S3, a confirmação posterior ao fechamento e a cópia integral da plataforma. O grupo ainda precisa aprovar as regras do mata-mata e o desenho do 007. Os ensaios e dados privados de recuperação ficam sob controle do organizador.

## 01/12 · Modelo IA do Stage 3

A **v59** foi publicada em **01/12/2026 às 14h30 de Cuiabá**, antes do fechamento das **23h**. O catálogo e a edição pública confirmaram o estudo `sg26-s3-regional-v1-20261201` associado ao elenco `sg26-s3-20261201.1`. O identificador da edição servida e gravada em novos cartões é `sg26-s3-20261201.1.sg26-s3-regional-v1-20261201`. [Commit da publicação](https://github.com/marcosvtm/sala-do-pickem/commit/13fb14e7fa38d55bf252df3dd3b6afac1fa8f0eb) · [Guia do estudo](https://singapore-major-pickem-2026-br.marcosvtm.chatgpt.site/stage-3.html)

**Integridade científica.** Os 41 arquivos do registro congelado passaram na verificação dos hashes, inclusive as previsões dos desafiantes. O arquivo local, o servido pelo guia e o servido pelo Pick’em têm SHA-256 `2372da1475097942437c59c568d81c8d4c724649e36659543516fda35d22d4d4`. O corte informacional foi 13h46min59s de Cuiabá e a matriz foi congelada às 13h47min26s. Conferidos os 16 IDs em ordem de seed, 120 pares nos dois sentidos, a diagonal 0,5 e as 33 séries em MD3. O simulador usa a chance da série diretamente na IA pura, na mistura e na sugestão. [Matriz pública](https://singapore-major-pickem-2026-br.marcosvtm.chatgpt.site/stage-3/estudo-s3.json)

**Como ler os números.** Com os dez picks recomendados e sem resultados fixados, o estudo obteve 31,34% de chance de cinco ou mais acertos e média de 3,82 acertos em 240 mil fases. O simulador obteve 3.769 êxitos em sua prévia de 12 mil fases (31,41%). As amostras são diferentes. Para o mesmo cartão, as avaliações congeladas dos desafiantes foram 10,24% com Elo, 19,43% com Valve e 8,44% com neutro. Elas continuam disponíveis no acervo científico.

**Aceite.** Os 85 testes passaram, sem falhas ou testes pulados. O ensaio de salvamento em navegador cobriu criação, revisão, releitura, edição concorrente, perda de conexão, pausa e prazo. Em base isolada, confirmei a gravação da versão científica no cartão e no modelo pessoal vinculado, a equivalência da mistura com 100% de IA e a preservação de pesos zero anteriores.

Em produção, o cartão do S3 que já existia manteve o conteúdo e a revisão. A auditoria por ID também conferiu os 17 cartões, os modelos e a apuração dos Stages 1 e 2. Em abas v58 deixadas abertas a IA só ficou disponível após uma recarga normal. Os dez picks, os ajustes pessoais e o peso de IA igual a zero foram preservados nos dois tamanhos de tela.

Em Chrome, a 1280 e 390 px, a Inicial calculou as chances e sugeriu dez picks distintos. Em Modelos, “Usar no cartão” selecionou a IA, o link abriu o guia e a mistura com 100% de IA reproduziu a chance da IA pura na mesma amostra. Partidas exibiu as oito MD3 da rodada inicial. Ranking abriu a classificação do S3, a chance do cartão e o Geral. A confirmação de nick apareceu uma única vez, com a mensagem adequada à IA disponível. O teste público terminou no cancelamento e o teste de gravação foi realizado em base isolada. O servidor continuou aceitando envios até o limite configurado de 01/12 às 23h de Cuiabá, ainda futuro no momento da conferência.

## 01/12 · Regulamento D1 e Geral do Major

A v60 entrou no endereço habitual às **18h17 de Cuiabá** (commit `dbc422970dfeb2d8f494c0695c932c57acb59fe3`). A classificação Geral aplica pontos, depois desafios concluídos e atribui a mesma colocação a quem empata nos dois. O regulamento e a tabela histórica divulgada após o Stage 2 estão acessíveis pelo Geral. [Regulamento D1 e histórico S1–S2](https://pickem-dos-broxinhas.marcosvtm.chatgpt.site/regulamento.html)

A restauração isolada e a conferência por ID e revisão reproduziram 8 cartões válidos, 23 acertos e 1 passe no S1, e 9 cartões, 38 acertos e 2 passes no S2. Os dez participantes somam 17 participações comprovadas e 3 desafios de cinco acertos. Comparamos os segundos de criação do servidor com cada prazo em milissegundos e verificamos a unicidade e as dez escolhas válidas. A revisão coincide com os hashes da apuração independente. Edições são protegidas pelo relógio do banco. O banco registra o instante de criação e o número da revisão, sem uma data por edição.

A cópia protegida das 18h11 foi restaurada em banco isolado. Continha 23 registros de cartões, incluindo um excluído e cinco ativos do S3, e três registros de modelos avulsos. Essa cópia cobre as três tabelas de participação até a leitura. Uma cópia posterior ao fechamento e a verificação dos envios recebidos depois dela permanecem em PL-06.

Passaram os 88 testes da revisão publicada. Em produção, Chrome a 1280 e 390 px reproduziu as duas apurações históricas e o desempate dos dez participantes, abriu o detalhe do cartão e o histórico, sem rolagem horizontal nem envios de teste. Na consulta, o S3 permanecia aberto e o catálogo marcava 01/12 às 23h (UTC−4). O calendário da PGL, ainda sem os quatro pares definidos, indicava início dos playoffs em 10/12 às 05h de Cuiabá e fechamento previsto às 04h. Divulgação no canal do grupo aguarda comprovante do organizador. A prévia 007 e o backend dos playoffs estão em preparação isolada.

Após a publicação, uma segunda leitura das tabelas mostrou que os 23 registros de cartões e os três de modelos avulsos eram idênticos, campo a campo, aos da cópia das 18h11. O ensaio da confirmação de salvamento em Chrome a 1280 e 390 px cobriu criação, releitura, revisão, perda de resposta, concorrência, pausa e prazo em banco isolado. O [aviso para encaminhar ao grupo](aviso-grupo-playoffs-d1.md) acompanha o regulamento.

## 07/12 · Playoffs em ambiente isolado, sem publicação

A candidata local `4ed1846` integra a Inicial compacta, o Eixo Central de Partidas, Modelos e Ranking à chave conferida da PGL. A v60 continuava ativa. Os 111 testes, as três verificações de navegador e o ensaio de reversão passaram. A cópia protegida pós-S3 restaurou 26 cartões ativos e um retirado, três modelos e os vínculos de dez participantes. A exportação integral dos dados internos da hospedagem continua pendente.

[Registro técnico e limites](validacao-playoffs-20261207.md) · [Prévias](../preview/playoffs/aceite-dez/index.html) · [Passagens preparadas](passagens-playoffs-20261207.md). Aceite visual, divulgação comprovada, publicação, abertura, fechamento e conferência em produção são etapas distintas. Nenhuma foi presumida nesta entrega.

## 07/12 · Aceite do Eixo Central e ensaio final dos playoffs

Marcos aprovou definitivamente a versão B de desktop e manteve o celular com pódio na base. Implementação local `4386875` conforme a referência `4b22ac8`. Ver [decisão, validação e limites da recuperação](aceite-eixo-central-20261207.md) e [passagem para a fila oficial](encaminhamento-organizar-eixo-20261207.md). Nenhuma publicação nesta etapa. A conversa de WhatsApp precedeu a decisão final de pontuação. A abertura segue condicionada à divulgação do regulamento definitivo e do prazo antes da primeira inscrição.

## 07/12 · Comunicado e autorização da virada

Marcos comprovou o [aviso D1](aviso-grupo-playoffs-d1.md) às 18h53 no grupo de WhatsApp. O prazo e o regulamento foram reconferidos às 18h55. O proprietário autorizou expressamente publicar e abrir com a cópia testada, mantendo o mesmo banco, sem migrações e com a [exportação integral ainda pendente](aceite-eixo-central-20261207.md). A autorização antecede a efetiva abertura.

## 07/12 · Playoffs abertos na v61

Publicação às 19h00 de Cuiabá, commit `6e148d9`. Às 19h01 o [site](https://pickem-dos-broxinhas.marcosvtm.chatgpt.site/) confirmou a edição `sg26-playoffs.v1` aberta com D1, manual e Neutro 50/50. Prazo configurado para 10/12 às 04h de Cuiabá. Mesmo banco sem migração, participação anterior conferida e quatro páginas verificadas no desktop e no celular sem criar inscrição. [Evidências e pendências](aceite-eixo-central-20261207.md) · [Encaminhamento preparado para a fila](encaminhamento-organizar-eixo-20261207.md).

## 07/12 · Referências e modelo personalizado dos playoffs

Às 19h23 de Cuiabá, v62 publicada no mesmo projeto, commit 7d2813e. Neutro, Valve, HLTV, Forma recente e Personalizado verificados no site. Estudo de IA dos playoffs pendente. Mantidos D1, registros e prazo. [Fontes, cálculos, ensaios e produção](modelos-playoffs-20261207.md). [Duas opções do seletor](../preview/playoffs/seletor/index.html) apenas em prévia local.

## 07/12 · IA dos playoffs ativada

Às 19h38 de Cuiabá, a v62 recebeu a edição regional sg26-playoffs-regional-v1-20261207. API reconferida às 19h39min58s, sugestão e probabilidades reproduzidas no computador e no celular. Preservados D1, prazo, modelos, 28 cartões incluindo o primeiro dos playoffs e três modelos pessoais. [Aceite, hashes, comparação e retorno seletivo](ia-playoffs-20261207.md).

## 07/12 · Ranking Geral publicado na v63

Às 20h12min59s de Cuiabá, a hospedagem publicou o [Geral](https://pickem-dos-broxinhas.marcosvtm.chatgpt.site/ranking) com a configuração 2. Fonte Sites `4645bea3f5ed0c4af11c4a233bddac5ee3c95ff2`, implantação `appgdep_6b174b7f1fa48191b6e042afc7840793`. A árvore dist coincide com a do commit de desenvolvimento `455f773`. A mudança se limita a dist/style.css e dist/js/ranking.js. O proprietário aprovou o destaque e a centralização de Pontos, Desafios em segundo plano e a substituição de “Sem cartão” nas células de pontuação por — com explicação “Cartão não enviado”.

O ensaio isolado passou em 16 larguras de 320 a 1440 px e nos 114 testes de regressão. A primeira leitura pública não localizou o indicador. Na repetição às **20h13min51s**, os dois arquivos novos responderam 200. As dez linhas coincidiram com a API, inclusive 13 ausências e um cartão com zero. Conferidos foco, teclado, mouse, toque emulado, detalhe no celular e quatro larguras sem rolagem horizontal. O catálogo mantinha a IA e as inscrições abertas. A contagem descreve essa leitura.

**013 parcial.** Comprovada a parte visual da tabela recolhida. Continuam fora da entrega o texto “Reapuração D1”, a revisão dos links, “Saiba mais” em nova guia e as miniaturas da expansão de 007. A expressão “Sem cartão” no detalhe textual é distinta do pedido sobre as células. O aceite não abrange o seletor de vencedores da Inicial.

## 07/12 · Baixas conciliadas para o fechamento da fila

| Origem | Entrega comprovada | Limite da evidência |
|---|---|---|
| 001–005 | Foto e subtítulo de Partidas, status Aberto, FUT e IA S2 conferidos na v57 em 27/11. | Ver o registro da v57 acima. |
| 006 | Correção da falsa confirmação na v58. Releitura por ID, autoria, revisão e conteúdo. Regressões posteriores na v60. | Escritas e falhas em base isolada, consulta e cancelamento em produção. O relato antigo não autoriza reconstruir picks. |
| PL-01/04/05 | S2 encerrado e apurado. As 66 séries de S1 e S2 e seus 17 cartões ativos foram conciliados. A retrospectiva do S2 existe em `Stage 3/revisao/RETROSPECTIVA-STAGE-2.md`. | Encerrar a apuração. Não inferir a experiência exata no prazo antigo, cada minuto ao vivo ou uma mensagem entre chats. |
| PL-02/03 | S3 com 16 equipes e 33 MD3 na v58, IA na v59. | Edições próprias das fases preservadas. |
| PL-06/09 | S3 encerrado, 99 séries suíças, 26 cartões ativos e um retirado, três modelos, dez participantes, 23/38/37 acertos somados. Chave oficial dos oito confirmada. Retrospectiva em `Playoffs/retrospectiva/RELATORIO.md`. | Momento exato do bloqueio S3 não observado. Recuperação parcial testada no mesmo perfil. Seis campos técnicos e portabilidade permanecem em aberto. |
| PL-07 e PL-07-COM | Regulamento v60 e comunicação comprovada às 18h53, antes da abertura. | Não presume leitura individual. O bronze opcional vale um ponto e zero desafios. |
| PL-08/09/10 | Inicial compacta, Eixo Central B e pódio aprovados e conferidos na v61. Referências e IA verificadas na v62. Primeiro cartão real identificado antes da ativação da IA às 19h37, Valve, revisão 1, mesmo link e configuração após a ativação. | 19h37 é hora de consulta. Não se observou o diálogo do jogador. A leitura das 19h05 com zero inscrições foi superada. Lock de 10/12 às 04h, jogos e resultado final continuam futuros. |

A implantação v61, as duas etapas da v62 e a v63 têm registros próprios. O seletor A/B de `684d5d6` tem testes isolados, sem aprovação definitiva ou inclusão no pacote v63. A preferência por A permanece uma referência. A proposta de desempatar sugestões pela média de pontos não foi adotada. Os objetivos D1 permanecem inalterados.

### Conferência documental e pública · 07/12 às 21h02 de Cuiabá

Nova leitura das quatro páginas com gravações do navegador bloqueadas. A Inicial exibia oito seletores nativos. As propostas A e B continuam fora da publicação. O catálogo mostrava sg26-playoffs.v1 aberta, fechamento configurado em 10/12 às 04h de Cuiabá e cinco modelos de base, incluindo o regional. Modelos oferecia seis cartões com a mistura personalizada. Partidas ordenava pódio, final e terceiro em 1440 px, e final, terceiro e pódio em 390 px. No Geral foram vistos 13 travessões e a coluna de pontos em 20 px no desktop. Ainda havia “Reapuração D1”, dois links de regulamento na mesma guia, sem “Saiba mais”, e uma expansão textual sem escudos no primeiro participante.

A hospedagem confirmou publicações bem-sucedidas v61, v62 e v63. Os objetos Git dist e server da fonte v63 coincidiram com os do desenvolvimento em 455f773. Após consultar o GitHub, origin/main estava em 628a29b, com histórico até a v60. A branch remota feature/playoffs-d1 estava em 48eea24, treze commits atrás da implementação local 455f773 no momento da comparação. A revisão documental r6 já tinha edições locais fora de origin/main. Essa comparação não representa uma sincronização. Nenhum código, configuração, inscrição ou resultado foi alterado nesta rodada.

## 07/12/2026 · Fechamento A–D e v64

Publicado às 21h19 de Cuiabá e conferido em produção às 21h20. O 013 simplifica o Geral e abre regulamento e histórico em nova guia. PL-11 restaura o foco ao voltar ao cartão, informa confronto e formato na árvore de acessibilidade e mantém o contraste da Liquid na agenda. Os registros e resultados comparados permaneceram intactos. Configuração 2 e prazo de 10/12 às 04h preservados.

A regressão passou em 118 testes. Restauração local de 28 registros e três modelos conferida, incluindo nova escrita e conflito em cópia. Oito campos técnicos seguem sem exportação integral. A validação em outro perfil e o uso com leitor de voz real continuam pendentes. A galeria e os ensaios de apuração ficaram isolados. Nenhum fechamento real ou vencedor foi antecipado. [Entrega, reprodução, referências públicas e limites](fechamento-abcd-20261207.md) · [Galeria](../preview/fechamento/README.md).

## 08/12/2026 · v65 e aceites posteriores à r8

Às 03h26min58s de Cuiabá, publicação da lista A (PL-08), miniaturas por fase (007-A/B) e otimização da expansão (012). Implementação 60a7242, fonte Sites 7053a9d. Leitura pública até 03h27min52s em três larguras e quatro páginas, uma consulta reutilizada para o participante, nenhum cálculo na expansão. 123 testes aprovados. Os 28 registros, três modelos e resultados conferidos após publicação incluem a revisão recebida entre as duas cópias. Prazo mantido em 10/12 às 04h. Oito campos técnicos e restauração independente seguem pendentes.

A celebração, o Hall com pódio geral e por fase e o PNG foram implementados isoladamente com base no PL-13 e validados em cenários fictícios. Ativação somente após apuração definitiva. 013 continua encerrado. [Aceites, testes, limites e devolução ao organizador](devolucao-r8-20261208.md) · [Encerramento](../encerramento/README.md).

## 08/12/2026 · v66 · Modelos dos playoffs

Publicada às 04h01min54s de Cuiabá, implementação 226c101 e fonte Sites 6cdeed5. Recuperados catálogo responsivo, seleção sem navegação, guias independentes, editor recolhível, escolha na Inicial e comparação de previsões com resultados oficiais. As diferenças científicas MD3/MD5 continuam preservadas. Leitura pública até 04h04min04s com desktop e toque emulado, seis modelos e retorno pelos três Stages. 123 testes, preservação dos 28 registros, três modelos, revisões, IA e resultados. 008 permanece em observação, 009 sem alteração de política e 014 com aceite localizado. [Evidências e devolução](modelos-paridade-v66-20261208.md).

## 08/12/2026 · v67 · pesos padrão dos playoffs

A pedido do proprietário, o Modelo IA disponível participa do padrão nas mesmas condições das demais referências. A exceção que atribuía zero mesmo após a habilitação saiu de newMix. Cada base disponível recebe 20 pontos, ou 20% com as cinco ativas. Uma referência indisponível continua com zero. A mudança alcança misturas novas e “Restaurar padrão”. Configurações existentes são preservadas, inclusive as idênticas ao padrão anterior, pois um zero explícito não pode ser distinguido com segurança de uma cópia daquele padrão.

Publicação às 04h11min50s de Cuiabá. Código 45c312b, fonte Sites a39dd4c, configuração 2, servidor inalterado. 123 testes aprovados, incluindo média das matrizes MD3 e MD5 e preservação de recibos anteriores à IA. Em ambiente isolado (1440/390/320) e público (1440/390, toque emulado), conferidos os cinco pesos e percentuais, zero manual após recarregar, restauração, oito palpites e sincronização com a Inicial. Cópia protegida e restaurada em memória, com os limites técnicos de PL-06. Comparação entre 04h09min39s e 04h12min36s sem diferença nos 28 registros de cartões, três modelos pessoais, revisões, resultados e IA. Sem escrita de teste em produção. Prazo de 10/12 às 04h preservado.

## 08/12/2026 · v68 · 015 · Integridade competitiva

Ativada às 04h28min37s de Cuiabá. Código 484800a e fonte Sites aaf5e0c, configuração 2. Por decisão permanente do proprietário, os cartões e seus derivados permanecem sigilosos até o fechamento efetivo de cada fase. A chave privada do recibo dá acesso ao titular. Avulsos publicados e fases anteriores continuam públicos. D1, prazos e banco preservados. A versão anterior expunha conteúdo sem credencial. A proteção começa nesta publicação e não recolhe cópias anteriores.

125 testes aprovados. Recuperação em memória e virada automática com abas abertas ensaiadas. Leitura em produção até 04h29min37s, 1280/390 px, sem envio real de teste. Uma inscrição protegida nos playoffs e 26 cartões suíços públicos. PL-10 mantém a verificação real às 04h de 10/12 e PL-06 mantém os limites da exportação administrativa. [Evidências e devolução do 015](devolucao-015-v68-20261208.md).

## 08/12/2026 · v69 · U1–U6 e sugestão D1.3

Publicação às 04h49min54s de Cuiabá. Código 32668aa, fonte Sites b4d52f5 e configuração 2. Servidor da v68 preservado. Contraste da fase selecionada, transparência da confirmação, origem e ajustes da mistura, comparação e desfazer local. A expectativa de pontos escolhe NAVI sobre G2 somente após empate exato em chance conjunta e bronze. Nenhuma alteração nos cartões, critérios do ranking ou estudo congelado.

128 testes aprovados e 458.752 pares de cartões e desfechos na conferência independente. Em produção, somente leituras, uma inscrição protegida e 26 cartões históricos públicos. Preservar a verificação real de 10/12 às 04h em PL-10 e a recuperação independente em PL-06. U7 continua apenas em prévia local. U8 preserva 007. Validação humana de 008 e 009 ainda pendente. [Evidências e encaminhamentos](devolucao-ux-v69-20261208.md).

## 08/12/2026 · v70 · Partidas e agenda

U7 de PL-11 aprovado, publicado às 05h12min18s de Cuiabá e verificado. Código f0f666a, fonte Sites 2cc35da, mesmo servidor e configuração 2. Atalho, foco e retorno nas quatro fases, escudo claro da Spirit na agenda. 128 testes de regressão, 15 percursos locais e 15 públicos. Sigilo e prazo mantidos. PL-06 e PL-10 conservam os saldos.

PL-08 tem prévia interativa isolada em e797f8c com os dez grupos de aceite exercitados e 896 casos de geometria. O aceite de Marcos para integrar e publicar os conectores permanece pendente. [Evidências, limites e encaminhamento](devolucao-u7-v70-pl08-20261208.md).

## 08/12/2026 · v71 · Inicial e nova direção do PL-08

Às 05h33min59s de Cuiabá, agendas em ordem de relevância publicadas e verificadas na Inicial. Código 8d60962 e fonte Sites a7016a3. 130 testes aprovados, U7 e sigilo preservados. Transições e encerramento simulados em isolamento.

O handoff posterior à r16 substitui as exigências rígidas anteriores. A prévia 107a10f simplifica o título, recupera o bronze inferior e adota geometria fixa no celular. O ensaio reproduziu a ausência de click após gesto abrupto também em controle sem motor. Aceite visual de Marcos pendente antes da integração dos conectores. [Evidências e devolução](devolucao-inicial-v71-pl08-20261208.md).

## 08/12/2026 · v72 · PL-08 · Conectores do Eixo Central

Marcos aprovou a prévia revisada 107a10f em desktop e celular. Integração 11e2488, fonte Sites 6c9ec98, publicação às 05h48min03s de Cuiabá. Os 130 testes passaram. A geometria coincidiu com a prévia em 22 cenários isolados e 20 públicos. Mantidos sigilo, prazo, agendas e dados comparáveis. A validação em aparelhos físicos continua complementar e separada, assim como os saldos de PL-06 e PL-10. [Evidências e devolução](devolucao-pl08-v72-20261208.md).
