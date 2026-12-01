- [x] Apply uploaded logo, matching colors and favicon.
- [x] Convert weekly agenda to spreadsheet-style list.
- [x] Add manager-editable materials and material selection per service.
- [x] Verify public table, navigation, logo and manager access protection.
- [x] Verify authenticated material/service saves — confirmed as manager: service saved ("Serviço cadastrado.") and material saved ("Material cadastrado."); test rows removed afterwards.
- [x] Add and verify today's WhatsApp team summary for each agenda category without exposing private production fields.
- [x] Add and verify top-of-agenda service counters for the selected category and period.
- [x] Add and verify monthly highlight with scheduled totals, completed, active and completion rate per category.
- [x] Remove the Medições feature (tab, measurement jobs, public addresses/phones, maps button) at the user's request.
- [x] Organize the manager area into tabs and verify existing controls on desktop and mobile.
- [x] Create a service from a photo of a handwritten OS (AI fills the form for manager review).
- [x] Improve OS photo reading with material catalog and marble-shop abbreviations; measures/values always need confirmation.
- [x] Default delivery date = start + 20 business days.
- [x] Exclude Brazilian national holidays from delivery deadlines and verify manual overrides remain available.
- [x] Unify daily, weekly and monthly WhatsApp summaries with reference-date selection and verify sharing.
- [x] Add editable WhatsApp previews and verify draft preservation and edited-message sharing.

# Configurador 3D de orçamentos — roteiro oficial

Este é o roteiro de produto acordado para o configurador da marmoraria. As cinco etapas abaixo são a sequência principal de desenvolvimento. Melhorias internas podem acontecer dentro de cada etapa, mas não substituem nem eliminam nenhuma delas.

## Etapa 1 — Biblioteca de modelos
**Status: em andamento — primeira versão implementada.**

- [x] Criar categorias iniciais para bancadas/pias, lavatórios e lavatórios de canto.
- [x] Criar cards visuais com busca, contagem e seleção de modelos.
- [x] Conectar a biblioteca ao editor e permitir voltar à seleção.
- [x] Cadastrar modelos parametrizados iniciais: bancada reta, L, U, ilha, bancadas lisas/esculpidas, lavatórios e modelos de canto.
- [x] Ampliar o catálogo inicial por famílias: cozinhas retas/em L/em U, balcões retos/em L/tipo ilha, passa-pratos retos/com retorno e penínsulas com opções de cuba/cooktop; manter também as famílias de bancadas e banheiros.
- [x] Criar cards com prévias esquemáticas sensíveis à geometria e aos acessórios, além de descrição e medidas de cada modelo.
- [ ] Criar geometrias próprias para estruturas de torres/caixas, laterais, apoios e marcenaria antes de cadastrá-las como projetos 3D completos.
- [ ] Ampliar a biblioteca com variações de projetos reais da marmoraria e prévias dedicadas para famílias que exigem geometrias ainda não disponíveis.
- [ ] Permitir duplicar, favoritar e iniciar projeto personalizado do zero.

**Limite desta entrega:** os modelos de passa-pratos e penínsulas representam o tampo de pedra como prévia paramétrica. Não incluem alvenaria, marcenaria, pés, painéis verticais, apoios ou balanços construtivos.

**Critério para concluir:** a pessoa consegue localizar, comparar e selecionar um modelo parametrizado adequado ao serviço que precisa orçar.

## Etapa 2 — Editor 3D
**Status: em andamento — geometria e acessórios iniciais implementados.**

- [x] Criar visualizador Three.js/React Three Fiber com órbita, zoom e fundo transparente.
- [x] Criar geometrias iniciais de tampo reto, L, U, ilha e cantos.
- [x] Corrigir a orientação das bancadas em L/U: retornos voltados para a frente/área de atendimento, com cuba e torneira no lado de fundo; reposicionar frontões laterais e saias para acompanhar a geometria.
- [x] Permitir editar dimensões básicas, espessura, frontão e saia.
- [x] Criar abertura geométrica inicial para cuba de embutir/esculpida.
- [x] Adicionar cuba retangular/oval e cuba de apoio configuráveis.
- [x] Adicionar cooktop a gás/indução, abertura e posicionamento configuráveis.
- [x] Permitir arrastar cuba e cooktop diretamente no preview 3D, mantendo os campos X/Z sincronizados e desativando a órbita da câmera enquanto o acessório está sendo movido.
- [x] Redimensionar cuba e cooktop diretamente no preview 3D por alças nos quatro cantos, sincronizando largura e profundidade com os campos numéricos. Testado visualmente pelo usuário.
- [x] Detectar sobreposição entre cuba e cooktop e impedir salvar uma configuração inválida.
- [x] Validar o encaixe de cuba/cooktop pelo contorno real do tampo — incluindo retornos L/U, vão central do U e cantos — com margem de segurança no preview.
- [ ] Aperfeiçoar geometria e posicionamento para todos os formatos e retornos, inclusive modelos em L/U e cantos.
- [ ] Adicionar frontão independente por lado, saia por borda, laterais cascata/península, testeiras, espelhos, rodabanca e acabamentos 45° visíveis.
- [ ] Refinar cubas esculpidas, válvulas, torneiras, escorredores, tomadas, recortes e acessórios.
- [x] Adicionar vistas rápidas frontal, superior e isométrica no editor 3D, com enquadramento proporcional às dimensões do projeto.
- [x] Exibir etiquetas compactas diretamente sobre as peças de pedra: tampo (comprimento × profundidade × espessura), retornos L/U, frontões e saias (largura × altura), sem cotas para cuba ou cooktop.
- [x] Permitir arrastar cada etiqueta de medida para reposicioná-la e ajustar individualmente seu tamanho com controles discretos de menos/mais.
- [x] Ampliar o catálogo inicial com 31 pedras nomeadas e fotografias: 10 granitos, 8 mármores e 13 quartzos (incluindo referências Silestone e outras linhas industrializadas).
- [x] Cadastrar foto de referência e fonte da imagem em tabela própria `quote_stone_materials` e aplicar a fotografia como textura no tampo, frontões, saias e cuba esculpida, sem tingimento genérico.
- [x] Relacionar o orçamento à pedra 3D por `quotes.stone_material_id`, mantendo a tabela `materials` e o editor usados pela produção sem alterações.
- [x] Permitir que a marmoraria envie sua própria foto para o Supabase Storage e substitua a referência do catálogo.
- [x] Manter os preços iniciais dos novos materiais em zero, para que o gestor informe os valores reais da tabela da marmoraria.
- [ ] Validar no navegador a permissão de uso das fotos externas como textura WebGL, o mapeamento/escala das imagens em tampos retos, L, U e lavatórios, e substituir fotos de referência pelas chapas efetivamente disponíveis na marmoraria.
- [ ] Validar limites, folgas, interferências e geometria em diferentes dimensões.



**Nota de implementação:** a checagem do contorno é uma validação visual amostrada do preview, com margem provisória de 3,5 cm. Ela não substitui folgas técnicas, gabaritos ou validação de fabricação.

**Critério para concluir:** alterações de medidas, componentes, recortes e acabamentos aparecem de forma coerente no modelo 3D; o editor consegue representar o projeto comercial com fidelidade suficiente para apresentação e orçamento. O 3D só será considerado apto para fabricação quando houver validação técnica específica, não apenas visual.

## Etapa 3 — Precificação
**Status: em andamento — cálculo inicial implementado.**

- [x] Calcular áreas iniciais de tampo, retornos, frontão e saia.
- [x] Calcular itens básicos de serviço, como recorte de cuba, cuba esculpida/de apoio, furo de torneira, acabamento 45° e recorte de cooktop, quando houver preço cadastrado.
- [x] Usar o material selecionado e seu preço por m².
- [ ] Integrar a tabela de preços real da marmoraria e permitir administrar valores sem alterar código.
- [ ] Configurar preços por material, espessura, tipo de borda, serviço, recorte, furo, cuba, instalação e acabamento.
- [ ] Definir regras comerciais de unidade (m², metro linear, unidade, hora/serviço), mínimos, adicionais e descontos.
- [ ] Considerar perdas, aproveitamento de chapa, juntas, emendas, balanços e critérios de cobrança definidos pela marmoraria.
- [ ] Exibir memória de cálculo transparente e permitir ajustes autorizados.
- [ ] Criar testes cobrindo regras e casos de orçamento reais.

**Critério para concluir:** o total e a composição do orçamento refletem as regras e a tabela de preços aprovadas pela marmoraria, com memória de cálculo conferível.

## Etapa 4 — Orçamentos e PDF
**Status: não iniciada — existe apenas o salvamento de rascunho no banco.**

- [x] Salvar um rascunho com cliente, modelo, parâmetros, material e composição básica.
- [ ] Criar cadastro/seleção de cliente com nome, telefone e dados necessários à proposta.
- [ ] Criar tela de revisão do orçamento com itens, quantidades, preços, descontos, total e observações.
- [ ] Gerar proposta em PDF com identidade visual da marmoraria, dados do cliente e validade.
- [ ] Incluir imagens do projeto 3D e vistas/cotas úteis na proposta.
- [ ] Incluir condições de pagamento, prazo, instalação/entrega, garantias, exclusões e campo de aprovação.
- [ ] Permitir revisar, duplicar, editar, enviar e acompanhar situação do orçamento.
- [ ] Preservar o projeto e os valores usados na proposta como snapshot, evitando que alterações futuras de tabela modifiquem um orçamento já enviado.

**Critério para concluir:** um orçamento pode ser preparado, revisado, exportado em PDF e enviado ao cliente com imagem do projeto, valores e condições comerciais completas.

## Etapa 5 — Integração com produção
**Status: não iniciada.**

- [ ] Criar fluxo de aprovação do orçamento pelo gestor.
- [ ] Transformar orçamento aprovado em serviço/ordem de serviço na agenda existente, sem recadastrar os dados.
- [ ] Mapear cliente, telefone, descrição, material, medidas, valor, prazo, observações e anexos para os campos da produção.
- [ ] Levar para a produção a ficha do projeto, parâmetros, imagens e informações técnicas relevantes.
- [ ] Manter vínculo entre orçamento, ordem de serviço e histórico de alterações.
- [ ] Evitar duplicidade ao converter ou reprocessar um orçamento.
- [ ] Respeitar permissões e regras de acesso já existentes na área de gestão.
- [ ] Testar o ciclo completo: orçamento → aprovação → serviço na agenda → produção → conclusão.

**Critério para concluir:** a aprovação de um orçamento cria uma ordem de serviço integrada à agenda e à produção, preservando os dados e o histórico sem retrabalho.

## Regras de execução do projeto

1. As cinco etapas acima são o escopo oficial e devem continuar visíveis no roadmap.
2. Não declarar uma etapa concluída enquanto seus critérios de conclusão não forem atendidos.
3. Não fazer merge na branch principal sem validação dos testes, build, banco e fluxo visual.
4. Preservar o funcionamento da agenda e produção atuais.
5. Manter o preview sem imagem/cenário de fundo, conforme solicitado.
6. Tratar o 3D atual como visualização paramétrica; não prometer precisão de fabricação/plano de corte sem validação técnica.
7. Priorizar a tabela de preços e o fluxo operacional real da marmoraria, não valores fictícios de demonstração.
