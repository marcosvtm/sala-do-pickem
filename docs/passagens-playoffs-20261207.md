# Encaminhamentos de Desenvolvimento do website · 07/12/2026

Preparados para o proprietário. Não enviados nem reconhecidos pelos destinatários nesta rodada. A aprovação das prévias e a comunicação do regulamento ao grupo são passos separados.

## Organizar pedidos do site

Anexar [validação técnica](validacao-playoffs-20261207.md). Caminho local `./docs/validacao-playoffs-20261207.md`. As [capturas da integração](../preview/playoffs/aceite-dez/index.html) estão no mesmo checkout.

### Mensagem pronta para colar

> Atualize a fila oficial e o planejamento nos IDs já registrados com a evidência de Desenvolvimento do website de 07/12, commit local 4ed1846 sobre 48eea24. Registre PL-08 implementado e validado em ambiente isolado, aguardando aceite das telas e da adaptação mobile. PL-09 teve as 33 séries e os oito classificados reconciliados com a PGL. PL-10 foi ensaiado com inscrição manual e Neutro, sem publicação ou abertura real. Em PL-06, registre a restauração dos 26 cartões ativos, um retirado, três modelos pessoais e vínculos dos dez participantes. Preserve a lacuna de observação direta do fechamento e o limite da exportação integral do D1. Mantenha PL-07-COM pendente de comprovante real de Marcos. A v60 continuava ativa. Não marque aceite em produção nem duplique itens. Confirme as alterações nos documentos sob sua responsabilidade sem modificar o código ou o histórico técnico.

## Estudo do modelo IA

Anexar [validação técnica](validacao-playoffs-20261207.md) e [chave PGL](../preview/playoffs/fontes/pgl.json). Pasta local `./`. Fontes públicas em `preview/playoffs/fontes`. Consultar `server/playoff-edition.js`, `server/playoff-release.js` e `dist/js/playoffs.js`. Não há permissão para alterar o site nesta passagem.

### Mensagem pronta para colar

> Execute o estudo científico dos playoffs de Singapura sob o protocolo vigente e D2. Verifique primeiro se já há entrega congelada compatível com a chave da PGL de 07/12. Reconcilie as 33 séries do S3 e as oito equipes, preserve os cortes temporais e documente qualquer mudança metodológica material para decisão do proprietário. Entregue a Desenvolvimento do website o arquivo operacional validado, o guia, as versões, os hashes e as limitações antes do fechamento previsto em 10/12 às 04h de Cuiabá. Se houver risco de atraso, avise com o impacto. A inscrição manual não depende desse estudo. Não altere o site de competição, não ative modelos e não envie mensagens ao grupo.

### Contrato de importação

Objeto JSON com `id` igual a `study`, nome público em `name`, `stage` igual a `sg26-playoffs`, `editionVersion` igual a `sg26-playoffs.v1`, `version` imutável e curta, `source` com URL HTTPS do estudo e `cutoff` em milissegundos Unix. Identificar a configuração científica em `configuration`. Fornecer `teamIds` na ordem das duas matrizes e, preferencialmente, da chave.

```json
["g2_esports","ninjas_in_pyjamas","fut_esports","natus_vincere","vitality","1win","furia","spirit"]
```

A equipe The One usa `1win` no site. Em `probabilities`, as chaves `3` e `5` representam vitória **da série** MD3 e MD5. Matrizes 8 × 8, linha contra coluna, diagonal 0,5 e probabilidades recíprocas em [0, 1]. Informar as duas mesmo quando a final ainda não tem participantes. Qualquer divergência no calendário ou nas posições exige nova conciliação. Separar os estudos alternativos da edição operacional. A ativação requer validação pelo site e não modifica os cartões anteriores.
