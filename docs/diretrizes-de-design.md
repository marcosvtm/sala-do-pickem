# Diretrizes de design do Pick'em dos Broxinhas

**DESIGN-20261207-r2.** Mantidas por Organizar pedidos. Preservam as correções do Geral em 007/013 e incorporam a decisão expressa de 07/12 para Inicial/Partidas em PL-08/09/10. Direção visual pode estar aprovada sem implementação, validação, publicação ou aceite final. Referências e estados em [decisao-visual-playoffs-20261207.md](decisao-visual-playoffs-20261207.md).

## Inicial e Partidas nos playoffs · direção aprovada em 07/12

- **Inicial:** usar o seletor compacto do print 2, que pode ser reproduzido exatamente com a chave oficial. Quatro quartas em duas colunas, duas semis, campeão e bronze próximos, salvar visível. Seleção e simulação lado a lado no desktop; adaptação compacta no celular. Manter identidade/banner. Não transferir para cá um chaveamento amplo e complexo.
- **Partidas:** usar Eixo Central do Playoffs Design Lab, com convergência dos caminhos, final/campeão e terceiro lugar, interação e exploração mais ricas. Preservar clique/arraste e alternativas acessíveis, sem importar marca do laboratório, dados fictícios ou rótulos internos.
- **Sistema visual comum:** cores, tipografia, escudos, estados e significado das ações coerentes; densidades diferentes conforme função. As análises avançadas permanecem disponíveis sem dificultar participar.
- **Adaptações técnicas:** conectar estado, edição, IDs, dados/formatos oficiais e persistência existentes; separar exploração de resultado oficial e de cartão salvo. Ensaiar toque/teclado, telas pequenas, desempenho e preservação de escolhas. Não confundir protótipo com backend pronto.
- **Autoridade:** a escolha entre layouts está encerrada para essas duas páginas; não pedir nova aprovação abstrata. Apenas desvio material exige nova decisão. Validar aderência à referência e registrar publicação/aceite final posteriormente. Execução específica chegará ao site por encaminhamento separado.

## Hierarquia do Geral

- **Requisito aprovado:** posição, participante e total precisam ser reconhecíveis imediatamente. A pontuação total é o resultado principal; desafios são desempate secundário. Não terminar a linha com uma coluna de desafios que roube o destaque do total, como no print rejeitado. Não mudar contagem ou ordenação para resolver a apresentação.
- **Direção recomendada:** total como principal referência numérica e último resultado destacado da linha; desafios com menor peso, em detalhe acessível ou tratamento secundário próximo ao total. Demonstrar posição/interação na prévia; nenhuma alternativa concreta foi aprovada ainda.
- Evitar repetir explicações no cabeçalho, na linha e na expansão. Comparação rápida primeiro; aprofundamento por ação clara.

## Ausência, zero e fase futura

- **Requisito aprovado:** substituir “Sem cartão” repetido na tabela por marcador compacto que abra explicação contextual. Marcos admitiu **travessão (—) ou X**. **Recomendação:** — evita confusão com pick errado, exclusão ou falha; não registrar essa recomendação como escolha explícita do proprietário.
- Clique, toque e teclado devem abrir a explicação. Nome acessível identifica participante e fase. Texto sugerido: “Este participante não tem cartão registrado nesta fase.” Enquanto a fase estiver aberta, não afirmar que perdeu o prazo.
- Usar painel/popover contextual simples, sem depender de hover ou menu nativo de clique direito; foco visível, fechamento por Escape e retorno de foco. Se houver hover/foco, o conteúdo também precisa ser acessível ao ponteiro e por toque.
- Zero válido continua **0**. Fase futura continua distinguível. Desafio indefinido não equivale a ausência ou falha.

## Cabeçalho, linguagem e Saiba mais

- **Requisito aprovado:** **Saiba mais** ao lado de **Atualizar**, com acesso ao regulamento em **nova guia**, sem recarregar/substituir o ranking nem perder fase, rolagem, expansões ou rascunhos.
- Recomendação mais simples: link com aparência de botão diretamente para o regulamento. Se a proposta reunir mais destinos, cada link também abre nova guia; não acrescentar menu sem necessidade. Informar a abertura de nova guia de forma acessível.
- Retirar a sequência de links técnicos do cabeçalho. Usar nomes compreensíveis, como “Regulamento do grupo” e “Histórico do ranking”, sem “D1”. Preservar URLs e a classificação arquivada.
- **Requisito aprovado:** não exibir “Reapuração D1”, códigos de decisões, commits, status de implantação ou justificativas de migração na interface cotidiana. Essas informações ficam nos documentos técnicos. Se houver consequência real para participantes, explicá-la em linguagem comum, sem esconder uma correção relevante.
- Texto de produto possível, se necessário: “A classificação considera os pontos. Em caso de empate, os desafios concluídos.” É sugestão, não obrigação de adicionar outra explicação à tela.

## Expansão do participante: cumprir 007

- **Requisito aprovado:** substituir o bloco textual empilhado pelo histórico compacto. Uma linha por fase elegível, escudos pequenos proporcionais e pouco espaçamento entre fases. Não apenas acrescentar miniaturas ao bloco atual.
- Suíço: dez escudos em grupos discretos 2/6/2, sem títulos acima, nomes/siglas abaixo ou texto sobre/abaixo da miniatura. Playoffs: 4/2/1 + bronze distinguível.
- Na linha, somente fase, miniatura e pontuação/acesso discreto ao cartão quando couber. Modelo, “envio concluído”, desafios detalhados, probabilidades e horários ficam no cartão completo ou em detalhe secundário acionado, sem texto permanentemente empilhado no resumo.
- Fases futuras não geram miniaturas; manter estado na tabela principal. Fase elegível sem cartão usa marcador e explicação. Preservar múltiplas expansões, links, foco e rolagem. Categorias, equipes e estados continuam consultáveis por foco/toque.

## Critérios antes da entrega

Apresentar **007 + 013 juntos**, em desktop 1280 e mobile 360/390 px: dois participantes expandidos, empate decidido por desafios, empate integral, ausência, zero válido, fase futura e densidade com três/quatro fases demonstrativas. A linha deve continuar legível; eventual rolagem restrita deve aparecer no draft, sem quebra silenciosa em várias linhas.

Verificar destaque do total, compreensão do desempate, redução do bloco expandido, ausência de jargão, operação por teclado/toque e nova guia preservando estado. Registrar proposto, ensaiado e aprovado separadamente. Verificação proporcional: não criar teste automatizado que só replique uma troca de texto.

**Aprovação por superfície:** DEC-VIS-20261207 aprova Inicial conforme print 2 e Partidas Eixo Central; substitui a pendência anterior da direção desktop da Inicial. Aceite mobile ca8867e permanece histórico. Nada disso aprova Geral/007/013: estes mantêm prévia revista e aprovação próprias. Não reabrir escolha das duas páginas aprovadas, nem promover automaticamente sua adaptação técnica a aceite em produção.
