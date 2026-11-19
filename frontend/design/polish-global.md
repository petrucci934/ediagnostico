# Polish global — E-Diagnóstico

Escopo: padrões compartilhados de acesso, diagnóstico, biblioteca, Trilha/ferramentas, operação da oficina e administração. Refinamento na branch `codex/teste-impeccable`, preservando navy/lima, imagens e geometria dos simuladores.

- Foco de teclado consistente e atalho para pular o cabeçalho; Escape retorna o foco ao seletor de perfil quando apropriado.
- Campos legíveis no celular, placeholders, seleção de texto e alvos de toque dos formulários.
- Estados de erro com texto e borda coerentes, sem depender apenas de cor.
- Carrosséis com pausa/retomada explícitas; pausa confirmada no navegador além do intervalo de quatro segundos. Preferência de movimento reduzido impede o avanço automático e remove animações/rolagens suaves no código compartilhado.
- Orçamento: retry de catálogo/clientes preservando rascunho, ações desabilitadas com motivo visível, impressão liberada independentemente de telefone e mensagens locais em vez de alertas de envio.
- Disclosure de observações/seleção com indicadores visíveis, botões de envio alinhados e espaços entre rótulos e valores.
- Login com título claro por perfil; títulos internos de teste/histórico sem repetição.

Verificação visual em prévia isolada com dados fictícios e POST/DELETE bloqueados: acesso público/login, consulta cliente, Biblioteca, Trilha, Calculadora, Pack, Bancada, Cadastros, Novo teste, Histórico, Atendimentos, Precificação, abas administrativas, primeiro acesso e link de recuperação inválido. Viewports 390, 768 e 1280; conferidos largura, campos 16px, pausa, atalho de teclado e retry. Configuração real de redução de movimento do sistema não foi alternada. Não houve teste completo de leitor de tela, autenticação real, envio, gravação de banco, impressão física nem instalação de APK.
