# Orçamento 3D — fase inicial

Esta primeira implementação adiciona uma biblioteca pequena de modelos paramétricos e um editor/visualizador 3D básico na área de gestão.

## Escopo
- Categorias iniciais: bancadas e pias, lavatórios e lavatórios de canto.
- Modelos iniciais do catálogo existente em `src/lib/quote-pricing.ts`.
- Medidas (comprimento, profundidade, espessura, retorno, frontão e saia), cuba, furos e opção de acabamento 45°.
- Visualização 3D manipulável (girar e zoom).
- Estimativa baseada no calculador existente, pedra selecionada e extras cadastrados.
- Salvar rascunho na tabela `quotes`.

## Pré-requisitos de banco
A migração `drizzle/migrations/0016_quotes_3d.sql` precisa estar aplicada no banco Supabase de produção/desenvolvimento para que o módulo possa carregar extras e salvar rascunhos. A migration já está no repositório, mas não é aplicada automaticamente por este código.

## Limitações desta fase
A visualização é uma geometria de protótipo (não é um CAD técnico nem um plano de corte). Recortes são representados visualmente, e os cálculos seguem o modelo simplificado de área e extras existente. Não use este protótipo como validação final de medidas para fabricação. Próximas fases: geometria precisa para L/U e recortes, biblioteca ampliada, exportação PDF/imagem e conversão de orçamento aprovado em ordem de serviço.
