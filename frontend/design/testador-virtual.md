# Testador virtual — motor e controladora

Branch: `codex/testador-virtual-acelerador`. Entrada: Trilha do Conhecimento → Testador Virtual de Motor e Controladora. Modalidades disponíveis: Hall do motor, fases do motor, fases da controladora, Hall/alimentação auxiliar da controladora, Acelerador e Freio.

As três garras começam conectadas, conforme a preferência final do usuário. O mecânico liga pela chave ou botão, gira o punho com toque ou teclado e compara Normal com Sinal travado. LED Bateria permanece aceso enquanto ligado, independentemente do giro e cenário. LED Acelerador varia de 12–100% de intensidade didática em Normal e permanece em 58% no cenário travado; opacidade e luminosidade da luz sobre a foto acompanham a leitura. Desligar apaga ambos. Reiniciar restaura desligado, giro zero e Normal. Os outros LEDs ficam apagados.

As miniaturas dos cinco chicotes explicam suas funções sem mudar o exercício. No celular há painel ampliado e os elementos ativos aparecem primeiro nos trilhos. A simulação e as imagens funcionam localmente sem API, banco ou CDN. A autenticação da Trilha permanece. `/testador.html` é uma entrada de desenvolvimento com o mesmo componente, sem login; não participa do build padrão do Vite e seu render está limitado a `import.meta.env.DEV`.

## Arte e limites

`public/images/testador/cena-aparelho-original.webp`: fotografia ilustrativa gerada com ImageGen a partir da foto pequena do aparelho enviada pelo usuário e da prévia aprovada. Preserva gabinete vertical, painel superior e saídas laterais, em vez do primeiro gabinete horizontal. Não é uma fotografia documental nem confirmação dos rótulos ilegíveis na imagem original. Sem marca de fabricante.

Prompt de produção: foto original como referência principal, prévia apenas para composição; aparelho branco alto e estreito, altura aproximadamente 1,65 vez a largura, quinze LEDs em cinco linhas na metade superior, chave vermelha no alto à direita, metade inferior branca vazia, cinco chicotes saindo pela lateral esquerda; acelerador à direita conectado ao chicote 5 por garras vermelha, preta e verde, cada uma no cobre de um único fio; close ampliado das conexões com etiquetas Alimentação, Terra e Sinal; LEDs apagados para animação pelo código; bancada escura horizontal 3:1; sem marca, interface ou controles incorporados. Origem: `exec-d9681231-89cc-4d28-9fc0-814300e1a9b5.png`, convertida proporcionalmente em WebP, sem recorte.

As luzes são sobrepostas aos centros dos indicadores. Miniaturas usam recortes da mesma arte por viewBox; a interface da prévia inteira não é usada como imagem. Cores, numeração e brilho pertencem ao exemplo. Não há tensão universal ou conclusão automática de peça a substituir. No cenário travado, conferir alimentação, terra e conexões antes de concluir a causa.

## Verificações

Testes de limites de giro, desligamento, variação normal e travado. Navegador: entrada pela Trilha, chave e botão, giro por teclado, cenários, reinício e 390 px sem transbordamento horizontal. Conferidas a independência de Bateria e a mudança efetiva de opacidade/luminosidade do Acelerador. Detector visual apontou apenas duas regras antigas de aulas em TrilhaConhecimento.css fora do trecho alterado. Nenhum APK gerado.

## Demais modalidades

A prancha fornecida pelo usuário foi copiada integralmente para `public/images/testador/conexoes-referencia.png`. As regiões fotográficas são exibidas por viewBox em cada exercício, sem copiar os títulos da prancha para o código e sem redesenhar suas conexões. O acelerador preserva o exemplo anterior vermelho/preto/verde. O painel vertical do aparelho continua o mesmo em todas as modalidades; as luzes funcionais são calculadas pelo frontend.

- Hall do motor: seis estados didáticos de três sinais, animação ou posição manual; ao parar, conserva estados. Falha Hb não comuta.
- Fases do motor: XA/XB/XC respondem durante giro; param ao parar. Falha XB sem resposta. Não valida isolação ou operação sob carga.
- Controladora/fases: alimentação virtual da controladora e comando explícito, seis indicadores superiores em pares de demonstração. Falha de canal B. Não representa forma de onda medida nem instrução de energização real.
- Controladora/Hall: observa somente alimentação auxiliar, pelo indicador 5 V; não trata os sinais Hall do rotor como saídas da controladora. Sem alimentação principal simulada ou em falha, o indicador auxiliar apaga, mas Bateria permanece aceso.
- Freio: exemplo de chave de dois fios normalmente aberta; indicador compartilhado Acelerador acende ao acionar e apaga ao soltar. Falha não comuta. Existem outras lógicas e sensores, indicados na orientação.

Trocar modalidade ou reiniciar interrompe os timers e volta ao estado desligado; não há reaproveitamento de um comando ativo de outra aba. Botões, controles e textos mudam junto ao teste. A animação do giro é voluntária; slider e botões funcionam por teclado.

Fontes conceituais consultadas: Grin Technologies, [Hall Sensor Testing](https://ebikes.ca/documents/HallSensorTestingFinal.pdf), para retenção de estados ao parar e distinção entre sensor/cabo; [Cycle Analyst V3.1](https://ebikes.ca/amfile/file/download/file/35/product/541/), para tipos de sensores de freio. Essas referências não documentam este testador específico; sequências e intensidades são explicitamente simulações. A página de enrolamentos do manual fotografado pelo usuário orienta separar motor/controladora e observar indicadores durante giro manual.

Verificação adicional no navegador: todas as seis modalidades, falhas de canais B, parada da animação, habilitação da controladora virtual, ausência de alimentação auxiliar, acionamento/soltura do freio e preservação do acelerador. O título foi tornado visível também no componente real da Trilha, retirando o recorte de acessibilidade herdado somente neste caso.
