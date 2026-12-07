# Modelo IA dos playoffs · aceite de 07/12/2026

## Produção

O [site competitivo](https://pickem-dos-broxinhas.marcosvtm.chatgpt.site/?fase=playoffs) recebeu a configuração de produção 2 às 19h38min24s de Cuiabá. A versão de código permaneceu v62, commit `7d2813ebe75a0b256fc19b7931fcd62786cc48ee`. Implantação `appgdep_6b1743638c588191b64527ac0c0e5494`. Mantido PLAYOFF_RELEASE_JSON e adicionado apenas o artefato compacto em PLAYOFF_MODEL_JSON. A edição aberta não tinha outra IA antes da instalação. Mesmo banco, sem migração, sem pausa solicitada e sem mudança visual ou de algoritmo.

A [API](https://pickem-dos-broxinhas.marcosvtm.chatgpt.site/api/playoffs/edition) às 19h38 e novamente às 19h39min58s confirmou D1, sg26-playoffs.v1, inscrições abertas e fechamento programado para 10/12 às 04h de Cuiabá. O fechamento real ainda é futuro. Em models, study tem a versão `sg26-playoffs-regional-v1-20261207`. As entradas neutral.v1, vrs.refs.20261207.1, hltv.refs.20261207.1 e elo.refs.20261207.1 permaneceram idênticas. A interface acrescenta o Personalizado e mantém peso inicial da IA em zero.

## Origem e contrato

[Guia v5](https://singapore-major-pickem-2026-br.marcosvtm.chatgpt.site/playoffs.html) · [Matriz](https://singapore-major-pickem-2026-br.marcosvtm.chatgpt.site/playoffs/estudo-playoffs.json) · [PGL](https://news.pglesports.com/api/playoffsEndpoint). Corte em 07/12 às 23h15min56s UTC. Congelamento às 23h18min07s UTC. Continuidade de apEX na Vitality assumida. A MD5 do estudo é uma extrapolação por mapa equivalente. O site consome ambas as matrizes diretamente como probabilidades de série.

| Arquivo comparado | SHA-256 |
|---|---|
| estudo-playoffs.json, 2.339 bytes | 19cfb856e1d954230d4b20085f936c951a1fc4fc4e0cec835320bb1970c15fa6 |
| previsoes.zip | 68c28dbd77a43cfef9470e17906af587d708d8bb1a98c7341bffdffd6d7ad7b2 |
| decisao.json | af87486cf51b85ba6dd78fb536a2ac5fed05dedac54722d686b37837ccc2e29c |
| registro.json | 4d55e96cc5eceef60ba3e93dc788be3b7bd1141413a5573c0eb04d8aefdb7a56 |
| Resposta PGL e chave arquivada | 04d5d06d68d0bd697e5f2fc575d8979887d265e6ba47799cb4b09072037c0a44 |

Conferência byte a byte por SHA-256 entre a entrega e os arquivos públicos. A leitura de study na API coincide em todos os campos com o JSON interpretado. Ordem das quartas confirmada na PGL antes da ativação, inclusive a correspondência de The One com 1win.

| Quartas MD3 | Sugestão |
|---|---|
| g2_esports × ninjas_in_pyjamas | G2 |
| fut_esports × natus_vincere | NAVI |
| vitality × 1win | Vitality |
| furia × spirit | FURIA |

Semifinais MD3 com G2 e FURIA vencedoras. FURIA campeã na MD5 e Vitality terceira na MD3. As 128 células passaram nas verificações de dimensão, intervalo, diagonal e reciprocidade. Enumeração independente dos 256 desfechos com massa total 1, conferência das 32 marginais de colocação e da recomendação com tolerância 1e-12.

| Primeira semifinal | Conjunta | Terceiro lugar | Média de pontos |
|---|---:|---:|---:|
| G2, sugestão vigente | 26,173467% | 21,212654% | 6,476777 |
| NAVI, alternativa | 26,173467% | 21,212654% | 6,684349 |

O empate preserva a ordem vigente. A expectativa de pontos continua fora dos critérios de otimização.

## Verificação e proteção

- 114 testes de regressão passaram. Em SQLite isolado, ensaiados instalação, rejeição de matriz incompleta, edição e corte inválidos, preservação de cartão anterior, inscrição com IA, reenvio idempotente, recusa no limite e proteção contra outra edição. Mistura antiga inalterada e IA pura equivalente à matriz nos dois formatos.
- Produção em Chrome com 1440 e 390 px e escritas do navegador bloqueadas. Modelos, link científico, comparação MD5, uso no cartão, aplicação da sugestão, 26,2% e 21,2%, confirmação cancelada, Partidas, agenda, posição do pódio, Ranking geral e da fase. A consulta de um rascunho sem envio retornou 404, como previsto. Nenhuma inscrição de teste em produção.
- Antes e depois, 28 registros de cartões e três modelos pessoais coincidiram nos campos retornados pelo banco. O único cartão dos playoffs era Valve, revisão 1. Como a hospedagem abreviou seu campo de configuração, o link público foi consultado separadamente nas duas leituras. Mesmo SHA-256 da configuração completa reserializada em JSON compacto (516fb317e29e025f7b31cac04ebfc7880165af05f55cfd51737f1e06d05c127b). A comparação não equivale a uma exportação integral.

## Retorno seletivo ensaiado

A matriz persiste em stage_editions. Remover só a variável ou republicar a mesma versão não desativa o estudo. Se for necessário suspender esta edição, retirar a variável do próximo lançamento e, em uma cópia da versão vigente, em server/playoff-edition.js, logo após a leitura de edition?.model em availablePlayoffModel, aplicar a condição abaixo. Validar antes da publicação.

```js
if (model?.version === 'sg26-playoffs-regional-v1-20261207') return null;
```

No ensaio isolado da v62 a condição ocultou apenas a IA, recusou nova inscrição com o modelo retirado, manteve a consulta de cartão com IA e permitiu novo cartão neutro. Ao voltar ao código original, os três registros permaneceram legíveis. Manter a edição gravada, os recibos e os registros posteriores à ativação. Não restaurar uma fotografia antiga do banco. Nenhuma retirada foi feita em produção.
