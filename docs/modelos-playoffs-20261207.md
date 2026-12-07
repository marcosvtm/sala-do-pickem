# Modelos de referência dos playoffs · Singapura 2026

## Escopo e fontes

A v61 tinha somente o Neutro e a possibilidade de anexar o estudo. A rota de modelos pessoais devolvia uma lista vazia e recusava gravações nos playoffs. O otimizador já aceitava matrizes distintas de MD3 e MD5.

Corte de entrada em 07/12/2026 às 19h12 de Cuiabá (23h12 UTC), antes das quartas. Edição esportiva `sg26-playoffs.v1`. Edições de previsão `vrs.refs.20261207.1`, `hltv.refs.20261207.1` e `elo.refs.20261207.1`. O neutro mantém `neutral.v1`. A composição `mix.v1` guarda as versões efetivamente usadas, os pesos, os ajustes, a ordem dos times e as probabilidades por série. A pontuação independe do modelo.

- [VRS global de convites](https://github.com/ValveSoftware/counter-strike_regional_standings/blob/main/invitation/2026/standings_global_2026_12_07.md), arquivo de 07/12, blob Git `097b3f23477ad4c5de3d48763538960a47ccf198`. Pontos encontrados pelo núcleo dos jogadores da PGL. A edição inclui os oito elencos.
- [Ranking mundial da HLTV de 07/12](https://www.hltv.org/ranking/teams/2026/december/7), posições mundiais da HLTV. A identificação de The One na PGL é `1win` no site e nos rankings.
- Forma recente v2. Histórico congelado do S1 e 33 resultados oficiais de cada suíço no [arquivo esportivo](../preview/playoffs/fontes/suicos.json). [S1](https://news.pglesports.com/api/groupStageEndpoint?stage=1), [S2](https://news.pglesports.com/api/groupStageEndpoint?stage=2), [S3](https://news.pglesports.com/api/groupStageEndpoint?stage=3) e [quartas](https://news.pglesports.com/api/playoffsEndpoint). Mesma redução por reencontros e exposição inter-regional e decaimento de força em 160 dias. Sem recalibrar parâmetros nem inserir partidas externas após o congelamento inicial. Reproduzidos os 16 Elo do S3 com 66 séries antes de incorporar as últimas 33.
- [Insumos](../research/playoff-rankings-20261207.json) e [valores por time e hashes SHA-256](../server/playoff-ratings.json). Reproduzir com `node scripts/prepare-playoff-ratings.js ../../event/pgl-stage.js` e Python 3 indicado por STAGE2_PYTHON. Usar a ordem das quartas e preservar a edição anterior em caso de mudança de chave.

## Cálculo por série

Para A contra B, a sigmoide da diferença de pontos dividida por 255 (Valve) ou 170 (Forma) é a chance da MD3. A função p²(3−2p) é invertida por bisseção em [0,1] para obter p equivalente por mapa. A HLTV já estima p pela sigmoide de 0,306262 × ln(posição B / posição A). A MD5 usa p³(10−15p+6p²). A validação independente usa a inversa trigonométrica. Hipótese de mapas independentes, força constante e sem informação de veto. É uma extrapolação para MD5, sem ajuste empírico próprio para finais. A IA futura fornecerá diretamente chances de série para os dois formatos.

Confiança encolhe o sinal até a média das oito equipes. O ajuste desloca as chances em log-odds por confronto. No estudo, a confiança usa a força média contra as demais equipes. Mistura linear por série, preservando o peso neutro. Pesos zerados resultam em 50/50. IA inicia em zero e continua assim quando o estudo entrar. Cartões manuais permanecem manuais. O servidor reconstrói os cálculos e o recibo distingue configurações pessoais diferentes.

## Validação isolada

114 testes, sem falhas ou saltos. Conferência dos 28 pares por referência nos dois formatos, mistura de um só componente, simulação e sugestão contra 256 resultados com bronze subordinado, recusa de pesos inválidos, recibo e reenvio após a entrada da IA. Worker compilado testado em isolamento. Chrome local com banco em memória em 1440 e 390 px, controle de largura até 320 px, modelo pessoal salvo e relido, cartão confirmado, Partidas e Ranking. Regressão das quatro páginas em dez larguras. As propostas do seletor não fazem parte dos arquivos servidos.
