# PL-08 · Lista de vencedores com escudos

08/12/2026, Cuiabá. Ensaio isolado em Chrome, com a chave da PGL e palpites fictícios. Capturas do menu da segunda quarta em [1440 px](seletor-1440.png), [390 px](seletor-390.png) e [320 px](seletor-320.png).

Na raiz do site, com Chrome e Playwright disponíveis pelas variáveis CHROME_PATH e PLAYWRIGHT_MODULE, execute `node scripts/qa-picker.mjs` e `node preview/playoffs/verify-home.mjs`. Para gerar capturas, passe uma pasta de saída como último argumento do primeiro comando. O servidor de ensaio atende apenas em 127.0.0.1 e usa SQLite em memória. Os testes não acessam o site competitivo.

- Em 1440, 768, 390, 360 e 320 px, as oito alturas coincidiram com as medidas do cartão anterior. O menu respeitou as duas bordas laterais e abriu acima do campo junto ao rodapé. Escudos proporcionais e sem deslocamento da página. O campo nativo continuou operante durante a falha simulada do arquivo CSS.
- Mouse e toque emulado, Enter, Tab, setas, End, Escape, retorno do foco e saída por toque externo. As opções anunciam o nome completo e o estado da escolha. O 3º lugar admite “Sem palpite”.
- Testados o efeito das trocas das semifinais na final e no terceiro, a preservação de escolhas compatíveis, a aplicação da sugestão, a confirmação do nick, o aceite e a igualdade entre o cartão recebido e o rascunho nas cinco larguras.
- A regressão da Inicial também passou em 1280, 1024, 820, 661 e 660 px, com verificação de prazo, edição, modelo tardio, falha de leitura e recuperação da revisão. O ensaio não substitui a validação humana com leitor de tela ou aparelho físico.

A alternativa B permanece apenas como referência criativa futura. Um próximo Major pode estudar um cartão esportivo mais orientado aos escudos, coerente aberto e fechado, preservando os nomes acessíveis mesmo se os nomes visíveis forem reduzidos. Esta entrega mantém a composição compacta da Inicial.
