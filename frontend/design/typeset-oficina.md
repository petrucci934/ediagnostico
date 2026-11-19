# Typeset experimental da oficina

Escopo: orçamento, precificação, grupos do menu e mensagens de recuperação da consulta. Branch `codex/teste-impeccable`. A Bancada e o Monte seu pack preservam sua tipografia aprovada.

Preservadas as famílias `--sans` e `--heading` existentes (system-ui/Segoe UI/Roboto). Não foram adicionados downloads de fontes.

| Papel | Tamanho | Peso | Entrelinha |
|---|---|---|---|
| Título de tela | 28–34 px | 600 | 1,2 |
| Seção | 20 px | 600 | 1,3 |
| Corpo/campos | 16 px | 400/600 | 1,5 |
| Metadados | 14 px | 400/600 | 1,5 |
| Valores | 18 px | 600 | 1,35 |
| Total/preço principal | 28–32 px | 700 | 1,2 |

Implementação: `src/TipografiaOficina.css`; o preço principal da precificação recebe uma classe semântica. Números usam tabular-nums e lining-nums; prosa tem medida máxima de 65ch; títulos usam balance e parágrafos pretty como aprimoramentos progressivos.

A largura das colunas de valores acompanha os números. No celular, o preço ocupa uma linha própria sob o nome do serviço e os indicadores ficam em linhas comparáveis. Isso evita sobreposição sem reduzir a letra. Exceção local com !important apenas para superar as colunas fixas !important da folha legada.

Verificação no navegador: orçamento em 1280, 390 e 320 px; precificação em 390, 640 e 320 px. Nomes longos e valores de quatro dígitos com centavos; nenhum transbordamento horizontal observado. As faixas de viewport testam espaço útil reduzido, não equivalem a um teste real de zoom do navegador ou aumento de fonte do sistema.

Prévia temporária com dados fictícios e gravações de API bloqueadas, removida ao final. Nenhuma proposta foi enviada.
