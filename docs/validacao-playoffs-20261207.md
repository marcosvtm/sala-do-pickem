# Playoffs · Registro técnico de 07/12/2026

Desenvolvimento do website · Horários de Cuiabá · Base isolada `feature/playoffs-d1`, implementação local `4ed1846` sobre `48eea24`. [Prévias](../preview/playoffs/aceite-dez/index.html). [Encaminhamentos prontos](passagens-playoffs-20261207.md). Este registro complementa o [ensaio anterior](ensaio-playoffs-d1.md). Não substitui a fila de Organizar pedidos do site.

## O que foi verificado

A hospedagem permaneceu ativa na v60. O trabalho abaixo está no checkout de desenvolvimento. Não houve publicação, ativação, alteração de configuração, envio ao grupo ou gravação de inscrições em produção.

- **PL-06.** Cópia criptografada com a conta Windows às 18h04 de 07/12. Leitura integral das três tabelas de participação em duas passagens idênticas. A tabela legada de recuperação de participantes está vazia. Os vínculos atuais foram reconstruídos a partir dos cartões. Na restauração em memória, a comparação de todas as colunas e revisões, a integridade SQLite, a leitura de cada cartão ativo por ID, os modelos e as classificações passaram sem acesso externo. Foram 27 registros de cartão, incluindo um retirado, 3 modelos pessoais e 10 participantes. A apuração conferiu 8, 9 e 9 cartões ativos, 23, 38 e 37 acertos e 1, 2 e 6 aprovações nos três estágios. O Geral somou 35 desafios antes dos playoffs. A comparação independente usou os placares finais, o diretório público e os IDs dos cartões. A releitura posterior confirma que os envios estão dentro do prazo. Não recupera observação direta do instante do fechamento de 01/12.
- **Limite da recuperação.** O leitor da hospedagem trunca valores longos de `stage_results` e `stage_editions`. A reconstrução usou o arquivo esportivo e as edições verificadas. Não equivale à exportação integral de D1 com dados internos da ativação. Obter uma exportação nativa da hospedagem e validar em destino novo antes da virada. A cópia primária e sua duplicata local usam o mesmo perfil Windows, sem redundância fora desta máquina.
- **PL-08.** Inicial com oito seletores nativos, quatro quartas em duas linhas, duas semis, campeão e bronze opcional, escudo, adversário e formato. O botão de salvar abre identificação, revisão e aceite. No celular os nomes longos recebem forma curta, com os nomes completos nas opções. Partidas usa o Eixo Central, com título acima, bronze abaixo e conectores vetoriais. No celular os pares de quartas ficam em duas colunas, cada semi sob sua metade e as decisões ao centro. O painel do laboratório deu lugar ao cabeçalho, legenda e controles do site. Existem clique, toque, teclado, arraste, caminho prévio, avanço, fixação, desfazer, limpeza, projeção quando houver favorito e leitura separada do cartão. A agenda e a chave usam uma leitura comum. Um resultado oficial prevalece sobre as hipóteses. Nenhum controle da chave registra um palpite.
- **PL-09.** Comparação da [PGL S3](https://news.pglesports.com/api/groupStageEndpoint?stage=3) com os 33 horários, confrontos, formatos, séries encerradas e vencedores da API. Os oito classificados coincidem com a [chave PGL](https://news.pglesports.com/api/playoffsEndpoint). Dados públicos de 07/12 em [fontes](../preview/playoffs/fontes/). A edição prevista é `sg26-playoffs.v1`. A prévia usa uma edição de ensaio distinta.
- **PL-10.** Validação local da edição, bloqueio por relógio de servidor e banco, verificação de revisão, conflitos, confirmação por releitura, edição, pausa, sugestão, Ranking dos Playoffs e Geral. Foi reaproveitado o motor D1, incluindo 2 pontos por posição de título, 1 pelo bronze opcional, 45 totais, 10 desafios independentes e posição compartilhada. O bronze não conta no desempate. As previsões de uma série entram diretamente em MD3/MD5. A sugestão maximiza a probabilidade conjunta de acertar duas ou mais quartas, pelo menos uma semi e campeão. A chance de bronze só ordena sugestões empatadas nesse alvo. Em Neutro, todas as chaves completas empatam, com 28/256 e 32/256 respectivamente. Não há favoritos em Neutro.
- **Modelos.** Manual e Neutro funcionam sem o estudo. Há comparação por série e uso no cartão. A última entrega científica localizada era do S3. O estudo dos playoffs permanece indisponível. O ensaio de chegada tardia usou uma matriz sintética e preservou a seleção anterior. Sem reaproveitamento de modelos suíços.

## Calendário conferido

| Posição | Confronto | Início | Formato |
| --- | --- | --- | --- |
| Q1 | G2 Esports × Ninjas in Pyjamas | 10/12 05h | MD3 |
| Q2 | FUT Esports × Natus Vincere | 10/12 08h | MD3 |
| Q3 | Team Vitality × The One | 11/12 05h | MD3 |
| Q4 | FURIA × Team Spirit | 11/12 08h | MD3 |
| S1 e S2 | Q1 × Q2 e Q3 × Q4 | 12/12 05h e 08h | MD3 |
| Bronze | Perdedores das semis | 13/12 02h30 | MD3 |
| Final | Vencedores das semis | 13/12 06h | MD5 |

Fechamento conforme a chave atual em **10/12 às 04h**. Revalidar a agenda antes de habilitar. Nenhuma partida dos playoffs foi declarada encerrada. O exemplo NIP 2 × 1 G2 apenas exercita a apresentação de um resultado oficial no navegador de teste.

## Evidências reproduzíveis

| Ensaio | Resultado local |
|---|---|
| `node scripts/build.js` e `node --test --test-reporter=spec` | Compilação concluída, 111 de 111 testes aprovados, sem pulos. Inclui 256 desfechos e 65.536 pares cartão × resultado, desempate, alterações, prazo SQL, modelo posterior, conflito e preservação dos suíços. |
| `node preview/playoffs/verify-home.mjs preview/playoffs/aceite-dez` | 9 larguras de 320 a 1440 px. Controles de 44 px ou mais, 8 posições, teclado, escolha manual, estudo tardio, bronze, troca de etapa, aceite, falha de leitura, revisões 1 e 2, fechamento. |
| `node preview/playoffs/verify-axis.mjs preview/playoffs/aceite-dez` | 14 larguras de 320 a 2560 px. Arraste, toque emulado, teclado, atalhos, conectores, caminho do bronze, fixação, placar invertido e escudos transparentes. |
| `node preview/playoffs/verify-pages.mjs preview/playoffs/aceite-dez` | Quatro páginas, quatro fases, 10 larguras, sem erros de página ou excesso horizontal. Uma inscrição fictícia, sugestão aplicada ao rascunho, cenários sem novas escritas, leitura atrasada após resultado, link público e edição. Cerca de 0,26 s da navegação até a chave na Inicial local, sem extrapolar para produção. |
| `node scripts/rehearse-playoff-rollback.mjs` | v60 → candidata → v60 → candidata com banco sintético. A cópia renovada preservou cinco cartões, duas revisões posteriores, autoria, modelos e vínculos. |
| `node scripts/participation-backup.js verify .local/participacoes-pos-s3-20261207.dpapi .local/competicao-s1-s3-20261207.json` | Restaurado em memória, 99 séries e 26 cartões ativos. SHA-256 do arquivo protegido `671cb494a7c20d85f5ad268a41a80783c22df70c5c301b11253e0dd90ae0b6b9`. Arquivos fora do Git e de dist. |

O navegador usado foi Chrome em Windows via Playwright, com toque e dimensões móveis emulados. As telas não representam aceite em aparelhos físicos. Os scripts de interface aceitam PLAYWRIGHT_MODULE e CHROME_PATH. O servidor de ensaio inicia com `node preview/playoffs/serve-home.mjs 4753` em 127.0.0.1, sem acesso ao banco da hospedagem. O relógio repete uma janela de duas horas e o rascunho inicial é ilustrativo. Só a prévia inclui esse preenchimento.

## Antes de abrir

1. Obter o aceite da implementação e da adaptação mobile. Confirmar a comunicação PL-07-COM no canal do grupo, com texto, data, hora e referência do comprovante. O regulamento publicado e o aviso preparado não atestam envio.
2. Revalidar a cópia e as escritas mais recentes, a PGL e o prazo. Na implantação autorizada usar o mesmo projeto, URL e banco. O segredo privado `PLAYOFF_RELEASE_JSON` exige edição, horários de verificação e aprovação, os 33 resultados, regulamento e aviso D1 comprovado. Ver [validador](../server/playoff-release.js). Não usar exemplos de testes. Se a chave ou a hora mudar, interromper e revisar antes da abertura. `PAUSE_PLAYOFF_PICKS=1` suspende novas gravações da fase. Uma volta de código não deve substituir o banco por uma cópia antiga.
3. Conferir a edição efetivamente aberta, páginas, prazos, links e revisões em produção. Testar o bloqueio real quando ocorrer. Informar versão, horário e evidências ao responsável pela fila. A ciência pode ser integrada depois por `PLAYOFF_MODEL_JSON` validado antes do prazo, sem troca automática dos registros.
