# Cards da Trilha do Conhecimento

Implementação da prévia aprovada: três cards com fotografia, título, descrição curta e ação lima alinhada. Abaixo de 650 px, os cards são empilhados. Todo o card continua sendo um único botão acessível; as imagens são decorativas e o nome acessível vem do título.

## Imagens locais

- `public/images/trilha/pack-celulas.png`: referência original enviada pelo usuário, preservada. A miniatura em uso é `pack-celulas-v2.webp`, gerada como fotografia de dez células azuis soltas em duas fileiras sobre fundo azul-escuro, sem fios, níquel, rótulos ou alegação de configuração elétrica. Versão otimizada em WebP, mantendo proporção. Prompt: “Premium realistic studio photograph of ten blue cylindrical rechargeable 18650 lithium battery cells, arranged as two neat rows of five upright cells on a flat dark navy #0d2030 studio surface and background. Three quarter camera angle slightly from above. Silver positive caps and unbranded blue sleeves visible. Whole arrangement visible with margins. No text, no brand, no diagram, no wires, no nickel strips, no labels, no UI, no watermark.”
- `calculadora.webp`: imagem gerada para o card, reduzida proporcionalmente e convertida em WebP. Prompt: “Use case: product photography. Wide landscape card thumbnail, black ebike downtube battery with a small row of green charge indicator lights and three purple cylindrical lithium cells beside it, studio soft light, realistic materials, three quarter view. Entire objects visible with 8 percent margin. Flat dark navy #0d2030 backdrop. No text, no logo, no labels, no interface, no watermark. Premium realistic product photography. Landscape 3:2.”
- `bancada.webp`: imagem gerada para o card, reduzida proporcionalmente e convertida em WebP. Prompt: “Use case: product photography. Wide landscape card thumbnail, realistic orange handheld digital multimeter left beside green electric scooter controller PCB right, silver heatsink, orange capacitors, MOSFETs. Display reads 0,55 V. Professional product studio photography with soft light. Whole objects fully visible with 8 percent margins, no cropping. Dark navy #0d2030 backdrop. No labels, no extra text, no logo, no UI, no watermark. Landscape 3:2.” A leitura na fotografia é ilustrativa.

As imagens ficam no public local e entram também no build Android pelo pipeline existente. Nenhum serviço remoto é necessário para exibi-las.

## Verificação

Revisão visual em 1440 px e 390 px; imagens carregadas, ações com 49 px de altura no celular, sem transbordamento horizontal; abertura da calculadora, pack e bancada. Catálogo de aulas simulado somente no harness temporário de revisão, removido após a conferência.

Correção de contraste: removida a cor lima redundante de BolderGlobal.css que sobrepunha a cor escura da ação. Verificado com a mesma ordem de imports do App: texto rgb(16,32,0) sobre fundo rgb(199,255,0) nos três cards, desktop e celular.
