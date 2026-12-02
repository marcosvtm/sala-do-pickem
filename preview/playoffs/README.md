# Prévia interativa dos playoffs D1

O diretório produz uma demonstração autônoma para avaliação visual. Ele usa os estilos, os escudos e as fotografias do projeto e importa o motor D1 de `dist/js/playoffs.js`. Os confrontos, participantes, calendários relativos e probabilidades da demonstração são fictícios.

Abra o arquivo `playoffs-d1.html` na pasta compartilhada `docs/strategic-revision/transition/previews`. Também é possível servir a raiz do checkout e abrir `/preview/playoffs/`. A versão autônoma funciona localmente, inclusive sem rede.

## Roteiro de revisão

A revisão da Inicial usa o banner do FalleN e os dois painéis reais. Execute `node preview/playoffs/serve-home.mjs` e abra o endereço local mostrado. Os confrontos e as probabilidades são de exemplo. Cada execução usa um banco novo em memória.

No computador, a chave converge das duas laterais para a Final. Em telas estreitas, as duas metades descem em paralelo. Clique no vencedor de cada confronto ou arraste um escudo até uma fase para preencher o caminho da equipe. Soltar no confronto da Final define um finalista. Soltar na taça escolhe o campeão. No computador, o espaço entre os louros também aceita esse arraste. No celular, os louros aparecem no botão do campeão e o 3º Lugar vem logo em seguida. O 3º Lugar recebe os perdedores das semifinais. Para encaminhar uma equipe diretamente ao 3º Lugar, é preciso já ter escolhido o vencedor da outra quarta da mesma metade.

Para reproduzir o ensaio da Inicial e as capturas, use `node preview/playoffs/verify-home.mjs preview/playoffs/revisao-d1`.

1. Em **Cartão**, escolha os vencedores ou carregue o exemplo. Marque Aurora na segunda semifinal. O bronze anteriormente escolhido, Aurora, sai das opções e o campeão FURIA continua selecionado. O bronze pode ficar em branco quando as sete posições do título estiverem preenchidas.
2. Salve a escolha, confirme o nick e confira o recibo. Recarregue a página ou use **Reler recibo**. O armazenamento desta demonstração pertence ao navegador em que ela foi aberta.
3. Em **Simulação**, compare o seu cartão com **Sugerir cartão**. A sugestão só substitui escolhas ao usar **Aplicar ao rascunho**. Experimente a edição sem MD5 e o modelo Neutro 50/50.
4. Em **Ranking Broxas**, inspecione os escudos por foco, toque ou mouse, consulte os dez desafios e abra o cartão de uma fase usando a seta. A faixa de escudos rola horizontalmente no celular. A posição, o total e o link continuam no lugar.
5. Alterne o cenário do ranking entre torneio encerrado, playoffs em andamento e antes das quartas. Eco e Mira dividem a liderança do exemplo encerrado. Vela tem os mesmos pontos e um desafio a menos. Brisa mostra ausência no Stage 1 e cartão entregue com zero no Stage 2.

## Reprodução

Na raiz do checkout, execute:

```powershell
node preview/playoffs/build.mjs "../../docs/strategic-revision/transition/previews/playoffs-d1.html"
node preview/playoffs/verify.mjs "../../docs/strategic-revision/transition/previews/playoffs-d1.html"
```

O segundo comando usa Playwright. O caminho de instalação pode ser informado em `PLAYWRIGHT_MODULE` e o executável do Chrome em `CHROME_PATH`. O teste usa contextos temporários de 1280, 390 e 360 px, captura as telas e escreve as medidas no JSON de evidência. As latências são medições desse navegador e dessa máquina. O celular é emulado com toque.

## Ensaio com a API e duas abas

Execute `node preview/playoffs/verify-api.mjs` para servir o formulário em uma porta temporária de `127.0.0.1` com a API do checkout e um banco SQLite em memória. O servidor local instala o adaptador de recibo e fornece as quartas da edição sintética. O HTML entregue para aprovação visual continua funcionando por arquivo com seu recibo local.

O ensaio abre o mesmo cartão em duas abas a 1280 e 390 px. Ele compara o resultado por ID com o registro do banco após um envio sem bronze, uma resposta perdida, nova tentativa, uma revisão válida, conflito de revisões e uma tentativa no horário do fechamento. Em outro perfil, o mesmo link serve para consultar o cartão. O ensaio usa participantes de teste, relógio controlado e geração local de chaves de edição.
