# Imagens da Bancada da Controladora

Geradas em 18/11/2026 com a ferramenta integrada `image_gen.imagegen` (sem CLI). São ilustrações educativas, não identificam uma controladora ou um componente real específico. O fusível sobre a placa é uma imagem realista independente, pois a imagem original da placa não contém um fusível identificável. Os destaques e a ampliação são camadas interativas, independentes da foto.

Arquivos finais:
- `frontend/public/images/bancada/capacitor-realista.png`: PNG com transparência, 1024 × 1536; proporções preservadas na interface, faixa negativa à direita.
- `frontend/public/images/bancada/placa-sem-destaque.png`: PNG, 2172 × 724; sem destaques gravados na imagem.
- `frontend/public/images/bancada/referencia-controladora.png`: referência fornecida pelo usuário, usada nas texturas e no multímetro.

## Prompt do capacitor

Use case: product-mockup. Asset type: transparent sprite for an interactive electronics training application. Produce one single photorealistic radial aluminum electrolytic capacitor, very close to a real through-hole 470 microfarad 63 volt capacitor. Upright front view with a small amount of top surface visible. Orange anodized/plastic sleeve, brushed aluminum silver top with realistic scored safety vent, subtle black printed '470 µF' and '63 V' on front, a clearly visible pale vertical negative stripe with minus signs on the RIGHT side. Two straight separated silver leads extending vertically down from the base, positive lead on LEFT, negative on RIGHT; both lead tips align on the same horizontal level. Capacitor body fills upper 70 percent, leads fill lower 30 percent, entire object visible, crisp realistic metallic material and soft studio lighting. No other objects, no scenery, no wires, no diagram, no border, no drop shadow extending outside object, no labels outside the object. Genuine transparent background. This is a new standalone object asset, not an entire user interface.

## Prompt da placa (edição da referência)

Use case: precise-object-edit. The attached image is a reference/edit target for an existing electronics educational app. Extract ONLY the realistic controller PCB shown across the middle, including the colored wires entering from left and silver heatsink with three black TO-220 MOSFETs, orange capacitors, cyan resistors, black axial diodes and small white connectors. Keep this exact controller's components, layout, front/top perspective, materials, colors and realism. Remove ALL lime-green highlight outlines, circles, dots, diagonal callout lines and magnifying bubbles from the controller. No component should be highlighted. Remove ALL interface elements, headings, buttons, multimeter, detached MOSFET and text labels: output only a clean wide photographic controller board asset on a plain uniform dark navy #001427 background, horizontally centered, nearly filling frame width, entire PCB and wires visible. Preserve the aspect/proportions of the PCB (roughly four times wider than tall), do not stretch it. A landscape image with spare dark background above/below the thin board is fine. No border or frame. This will replace the existing board photo under real interactive highlight buttons.

## Resistor e diodo na área de teste

Os corpos usam a própria `placa-sem-destaque.png`, via recortes SVG com máscaras e proporções preservadas. Não há geração de imagens adicionais. Os terminais metálicos são camadas SVG independentes, alinhadas aos contatos interativos. A faixa do diodo está à direita, no cátodo K. As cores das faixas do resistor são ilustrativas da imagem; o nominal de 100 Ω ±5% é o valor do exercício simulado.

## Fusível realista

Gerado com a ferramenta integrada `image_gen.imagegen`, com transparência preservada. Arquivo final: `frontend/public/images/bancada/fusivel-realista.png`. A mesma imagem aparece na placa e na área de teste. Recorte SVG preserva a proporção e remove artefatos fora do contorno; os contatos continuam interativos.

Prompt final:

Use case: product-mockup. Asset type: transparent realistic sprite for electronics training application. One single realistic cylindrical glass cartridge fuse, horizontal, photographed straight from the front, axis perfectly horizontal, left and right identical shiny brushed nickel metal end caps, transparent clear glass tube with a fine intact silver fusible wire visibly connecting the two end caps inside. Proportions of a 5x20 mm cartridge fuse (length four times diameter). Realistic transparent glass reflections, metallic curved cylindrical end caps with soft studio highlights, crisp macro product photography matching realistic electronics components. Entire object visible, centered in a wide frame, nearly fills width, little empty margin. No external wire leads, no holder, no PCB, no environment, no text, no branding, no labels, no shadow outside object, no outline. Actual transparent background. Output just the single fuse.


## Multímetro com base limpa

Arquivo: `frontend/public/images/bancada/referencia-multimetro-limpo.png`. Edição pela ferramenta integrada `image_gen.imagegen`. Apenas a região do multímetro é consumida na interface; a referência original continua preservada. A carcaça foi reconstruída na imagem, sem máscaras ou preenchimentos CSS. Os cabos são desenhados pela interface a partir dos encaixes.

Prompt final da edição:

Use case: precise-object-edit. Input image is edit target. Keep the entire attached 1024 by 1536 reference composition EXACTLY unchanged, every position and pixel style and all text and components unchanged, EXCEPT one precise local change: on the orange multimeter at left in the lower testing panel, REMOVE the black and red cables and plugs below the two circular sockets labelled COM and VΩ. Leave the sockets empty dark circular sockets. Reconstruct the uninterrupted orange rubber bottom housing smoothly behind where those cables crossed it, with realistic orange material and lighting, retaining its original contour. No notches, no square cutouts, no rectangular patches. Also remove the cables across the grid beneath the multimeter, restoring the grid there. Keep all other artwork unchanged. Most important preserve original multimeter size and coordinates and exact orange shape. Output same complete portrait composition 1024x1536. This edit will be used as a sprite crop of that exact meter area, so pixel position fidelity is critical.

