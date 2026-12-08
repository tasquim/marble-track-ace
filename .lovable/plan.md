# Saias laterais nos orçamentos

- Adicionar a medida opcional **Saia nas laterais** aos modelos de tampo reto e em L, valendo para os dois lados e sem alterar a saia frontal já existente.
- Desenhar as duas saias no projeto 3D e na miniatura, com a mesma pedra e acabamento do restante da peça.
- Incluir as laterais nas cotas, na área orçada e no acabamento 45° quando selecionado, sem cobrar novamente as laterais já inclusas nos lavatórios caixa e torre.
- Salvar e reabrir a nova medida e incluí-la no snapshot do link público do cliente.
- Adicionar testes de cálculo e compatibilidade dos links, verificar o fluxo no navegador e registrar a conclusão no roadmap.

## Detalhes técnicos

- Novo parâmetro `sideSkirt` em centímetros, com padrão `0` para preservar orçamentos antigos.
- Auxiliar puro em `quote-pieces.ts` define os trechos laterais e é compartilhado por cena, miniatura e preço.
- Atualização da função de publicação do orçamento para incluir somente o novo campo autorizado no snapshot público.
