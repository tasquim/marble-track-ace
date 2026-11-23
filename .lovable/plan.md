# Orçamentos com projetos 3D — Fase 1

## Objetivo
Nova aba "Orçamentos" na área dos gestores: escolher um modelo pronto, ajustar medidas e pedra, ver o projeto em 3D e gerar o valor automaticamente (m² + extras).

## O que será construído
- **Galeria de modelos** em cartões no estilo do print, com 3 categorias nesta fase:
  - Bancadas e pias (reta, em L, com cuba de sobrepor, com cuba esculpida)
  - Lavatórios (sobrepor, cuba esculpida, suspenso com saia)
  - Lavatórios de canto (canto reto e canto arredondado)
- **Editor 3D** do modelo escolhido:
  - Medidas editáveis (comprimento, profundidade, espessura, altura do frontão, altura da saia)
  - Pedra escolhida no catálogo de materiais, mostrando cor/textura na peça
  - Ligar e desligar extras: frontão, saia, cuba, furo de torneira, acabamento 45°
  - Girar e dar zoom com o mouse ou o dedo
- **Cálculo automático do valor**:
  - Área em m² de todas as peças (tampo, frontão, saia) × preço por m² da pedra
  - Extras com preço próprio: cuba esculpida, recorte de cuba, furo de torneira, saia/45° por metro linear
  - Quadro com o detalhamento: peças, m², extras, subtotal e total
- **Tabela de preços** (aba Materiais): preço por m² em cada pedra e uma lista editável de extras com seus valores
- **Orçamentos salvos**: cliente, telefone, modelo, medidas, pedra, extras, valor e status (rascunho, enviado, aprovado, recusado)
- **Aprovar → virar serviço**: um orçamento aprovado já abre o cadastro de serviço preenchido
- **Enviar ao cliente**: imagem do projeto 3D + resumo com valor, pelo WhatsApp ou para baixar

## Fora desta fase
As outras 24 categorias (soleiras, escadas, churrasqueiras, etc.) entram depois, aproveitando o mesmo editor.

## Privacidade
Orçamentos e preços ficam só na área dos gestores. Nada disso aparece na agenda pública.

## Detalhes técnicos
- 3D com three.js + React Three Fiber/drei, modelos feitos em código e com medidas ajustáveis (sem arquivos prontos). A tela do editor não é renderizada no servidor.
- Textura da pedra gerada em código a partir de uma cor base salva em cada material (granito salpicado ou mármore com veios).
- Banco de dados: coluna de preço por m² e de cor/tipo de textura em `materials`; tabelas novas `quote_extras` (nome, unidade un/ml, preço) e `quotes` (cliente, modelo, parâmetros em JSON, material, extras, valores, status, created_by). Apenas gestores, com RLS e `has_role`.
- O cálculo fica em `src/lib/quote-pricing.ts` (TypeScript puro), com testes de área, extras e total.
- O modelo de cada peça é uma definição de parâmetros + uma função geradora, para facilitar novas categorias.
- Imagem para o cliente capturada da tela 3D (PNG).
