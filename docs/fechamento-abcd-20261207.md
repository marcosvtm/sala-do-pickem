# Fechamento do Major · entrega dos lotes A a D

Desenvolvimento do website · 07/12/2026 · horários de Cuiabá · [mandato r7](encaminhamentos/fechamento-major-20261207.md). A etapa de publicação autorizada foi limitada ao 013 e às falhas comprovadas de PL-11. Os demais arquivos são procedimentos, ensaios e prévias. Nenhuma alteração de D1, critério de otimização, esquema, prazo ou credenciais.

## Publicação e verificação

| Registro | Evidência |
| --- | --- |
| Base | v63, Sites 4645bea3, dist e server conferidos contra o código de desenvolvimento. |
| [v64](https://pickem-dos-broxinhas.marcosvtm.chatgpt.site/ranking) | Publicação concluída às 21h19min47s. Sites 254f36d15ba63039193a2cf9e17589502e05ecc9. Configuração ativa 2, mesmo banco e endereço. GitHub 6e9213c. |
| Correspondência | Árvore dist aa28fb8430792d5e55b42d0d9352ee72329f1dd0 e server 5e9b364d1e686945e42258be0512c0a5db9335e2 iguais no código e no pacote de origem. Só mudaram ranking.html, style.css e três módulos de interface. Quatro recursos JS/CSS idênticos byte a byte em produção. No HTML o servidor preenche metadados de compartilhamento e a hospedagem injeta um script. O conteúdo da página conferiu sem essas inserções. |
| Leitura às 21h20 | Quatro páginas acessíveis, catálogo com três suíços concluídos e playoffs abertos. Seis opções em Modelos incluindo Personalizado, IA sg26-playoffs-regional-v1-20261207. Oito seletores originais na Inicial. Pódio acima em 1440 e abaixo em 390. Geral com dez participantes, 13 ausências e um zero válido. Nenhum envio de teste público. |
| Retorno | Se a interface falhar, reimplantar v63 no mesmo projeto com configuração 2, sem reverter dados. Conferir edição, prazo, revisões e novas escritas antes e depois. |

## A · Participação, prazo e recuperação

- **PL-09 e PL-10.** A leitura da [PGL](https://news.pglesports.com/api/playoffsEndpoint) às 21h12 reproduziu [a fonte usada no ensaio](../preview/playoffs/fontes/pgl.json), SHA-256 04d5d06d68d0bd697e5f2fc575d8979887d265e6ba47799cb4b09072037c0a44. Edição sg26-playoffs.v1. Em 10/12, G2 × NiP e FUT × NAVI. Em 11/12, Vitality × 1win e FURIA × Spirit. Quartas e semifinais às 05h e 08h, semifinais em 12/12. Terceiro em 13/12 às 02h30 e final às 06h. Sete MD3, apenas a final MD5. Fechamento em 10/12 às 04h, UTC 08h. Revalidar a fonte antes do corte. Mudança exige conciliação antes de mexer em prazo ou aviso.
- **PL-06 e 012.** Captura das 21h10min34s protegida com DPAPI na pasta local privada do checkout de desenvolvimento, checkpoint-r64-a.dpapi. SHA-256 75fa191a79261b061be3972543b6c1d80f80ea022e8f2738b9db7053d3a7c2a3. 28 registros de cartões incluindo um removido, três modelos pessoais, vínculos nos cartões e zero entradas no cadastro legado. Uma configuração longa dos playoffs foi completada pelo recibo público após conferir ID, revisão, nick e todo o prefixo disponível. A segunda leitura antes da publicação e a leitura às 21h20min12s após a publicação foram idênticas nos registros, inclusive revisões e vínculos, e nas decisões esportivas. Novas escritas posteriores ao corte da leitura exigem outra captura.
- **Restauração verificada.** O ensaio compara todas as colunas por ID em SQLite em memória. Foram validados 26 links suíços, um dos playoffs, três modelos avulsos, 99 séries, 23/38/37 acertos agregados e 35 desafios suíços. Reabertura simulada com a chave revista, aviso de teste e estudo congelado. Uma escrita a 1 ms do prazo foi aceita (201), repetição reconhecida (200), colisão rejeitada (409) e gravação no instante do limite rejeitada (409). Recibos anteriores intactos. A conferência esportiva é própria deste corte pré-jogos.
- **Limite.** A leitura autorizada da hospedagem só fornece projeções. Hoje estão truncados oito campos técnicos, as quatro agendas e os campos edition e replay de S2 e playoffs. A cópia inclui as decisões de resultado das quatro fases. As agendas suíças e a edição S2 usadas no ensaio procedem do registro esportivo separado. A recuperação é funcional no perfil atual. Exportação bruta integral e restauração em outro perfil seguem pendentes de canal de exportação e equipamento autorizado. Nenhum endpoint de extração foi exposto.
- **PL-12.** [Procedimento e ensaio de vínculo, colisão e retorno](arquivo-major-20261207.md). Exigir caso confirmado, autoria e autorização específica para qualquer alteração real.

Para repetir no perfil autorizado, a partir de sites/playoffs-d1, com os dois arquivos privados presentes, usar `node scripts/participation-backup.js verify .local/checkpoint-r64-a.dpapi .local/competicao-s1-s3-20261207.json`. O verificador cria a base em memória. Nunca restaurar sobre o original. Para nova captura, ler com paginação e proteger a entrada oculta usando capture com destino inédito. Conferir a integridade de todo campo truncado antes de incluí-lo. A propriedade beforePlayoffs do ensaio leva results com stage, locks, checked e attempted das quatro fases e study da edição pública. Não reutilizar o ensaio pré-jogos como apuração final.

## B · Interface

- **013 publicado.** Saiu o código técnico do cabeçalho do Geral. “Saiba mais” junto de “Atualizar” e o histórico abrem em guia separada com aviso acessível. O ensaio cobriu expansão, posição, fase, foco, armazenamento local, ligações, ausências, zero e fase futura, em 16 larguras de 320 a 1440 px. Leitura pública com mouse, teclado e toque emulado.
- **PL-11 publicado e verificado por automação.** Retorno ao link exato do cartão, leitura contextual do formato e dos adversários e contraste da Liquid derrotada na agenda. O máximo no interior do escudo passou de 1,08 para 8,09 em relação ao fundo. Não há certificação de leitor de voz ou aparelho físico. [Método e resultados](diagnostico-fechamento-20261207.md).
- **007-A e seletor em avaliação.** [Galeria com capturas](../preview/fechamento/README.md). 007-B aguarda decisão expressa, assim como o seletor. Recomendo A, a lista com escudos. Na eventual integração, testar novamente foco, bordas, dependências, bronze, sugestão e recibo.

## C · Diagnóstico

[008, 009, 012 e SUG-01–05](diagnostico-fechamento-20261207.md). Selecionar recalcula, sugerir prepara e aplicar muda o rascunho. O nome derivado do nick pode vir do padrão suíço. Na amostra local, não houve evidência suficiente para ampliar cache ou alterar consultas. Permanecem a observação com jogadores e a validação assistiva real. Repetição com Chrome e Playwright configurados, estudo congelado local e histórico Git da v63 disponível, via `node scripts/qa-fechamento-c.mjs`.

## D · Arquivo e encerramento

[PL-13 e 011](arquivo-major-20261207.md). Ensaio de 107 séries fictícias com cinco participantes e 15 cartões. A apuração independente conferiu com as cinco classificações. Empates, ausência, bronze omitido, zero, versão corrigida e retorno testados. [SUG-06–09](../preview/fechamento/index.html) usam a mesma demonstração, fora da aplicação. A integração visual depende do proprietário. O arquivo obrigatório independe da aprovação estética.

## Próximos marcos de operação

1. Antes de 10/12 às 04h, renovar a cópia, comparar revisões e manter uma aba aberta. Ao atingir o limite, conferir por leitura o estado do servidor, a aba antiga, um celular novo, os últimos registros aceitos e os links. Repetir a cópia e conciliar novas escritas por ID e revisão.
2. A cada rodada, conferir posições, séries, horários e atualidade da PGL. Preservar o último estado íntegro diante de divergência, registrar a fonte e só incorporar correções confirmadas.
3. Após as oito séries, arquivar evidências e reconciliar cartões, desafios e empates. Validar restauração e links em computador e celular antes de proclamar ou publicar o resultado. Manter revisões anteriores. A retrospectiva científica tem trilha própria.
4. Organizar pedidos do site mantém fila, plano e propostas. Registrar o estado separado de cada entrega acima. Lote E e movimentação física continuam fora do escopo.

## Git e referências

As revisões privadas originais e os documentos anteriores à retirada dos identificadores de chats e caminhos pessoais permanecem em referências locais de arquivo. A linhagem pública descende da ponta remota, sem envio forçado. Correspondência de commits de desenvolvimento e seus equivalentes públicos, na ordem das entregas.

| Local original | Público |
| --- | --- |
| 4ed1846 | 4ed1846 |
| 3603048 | 8465f93 |
| 3b2f782 | 9e01857 |
| 4b22ac8 | a5b70eb |
| 4386875 | 823e516 |
| 4c1d1ff | 1793098 |
| 6e148d9 | b36b016 |
| 9fe8554 | 3a93eb4 |
| 9baa91c | 40946bb |
| 7d2813e | 85925f7 |
| 684d5d6 | 2dd185c |
| 6b7aac9 | edcc143 |
| 455f773 | 86d9626 |
| 234ded2 | ced3a01 |
| c01ed08 | 6e9213c |
