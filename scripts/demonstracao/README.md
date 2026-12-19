# Demonstração local da assinatura

Na raiz do projeto, execute `bash scripts/demonstracao-local.sh` como usuário comum. São necessários PostgreSQL local com pg_config e initdb, OpenSSL, Node.js e as dependências já instaladas do frontend e do backend.

Abra http://127.0.0.1:5186 na mesma máquina. Confira a faixa **Demonstração local**. Use apenas dados fictícios, inclusive para e-mails e senhas.

1. Clique em **Cadastrar minha oficina**, informe o nome e crie as contas de administrador e mecânico com usuários e e-mails diferentes. Todos os cadastros usam o mesmo celular simulado, inclusive em janela anônima.
2. Clique em **Iniciar 24 horas grátis**, entre com a senha do administrador criado e feche o guia em **Ir para a oficina**.
3. Na faixa superior, clique em **Simular vencimento das 24 horas** e confirme. Confira a tela de bloqueio e o número da oficina.
4. Clique em **Entrar como Super Administrador de teste**. Na aba **Oficinas**, filtre por **Vencidas**, localize o número e abra **Gerenciar licença**.
5. Clique em **Renovar por 1 mês** e confirme. Não faça Pix. Se o filtro estiver em Vencidas, o registro sairá da lista. Confira em **Ativas**.
6. Escolha **Voltar à oficina de teste** na mesma aba do navegador. Confira a licença mensal. Para validar o acesso do mecânico, saia da conta e entre com as credenciais criadas no primeiro passo.

Use Ctrl+C no terminal do lançador para parar. Cada execução cria um novo banco em um diretório privado em /tmp/edi-demo.* e não reutiliza os dados anteriores. O diretório e os logs podem permanecer em /tmp após a parada. A página normal do projeto e o APK não carregam os recursos de demonstração.

Para verificar a restrição, após o vencimento escolha **Voltar ao login** e tente cadastrar outra oficina com novos usuários e e-mails. O servidor deve recusar a segunda avaliação. As contas já existentes continuam disponíveis conforme a situação das licenças. Apenas na demonstração, o atalho de Super Administrador fica disponível sem senha para testar as funções de suporte. Uma exceção em **Licenças** autoriza um novo cadastro para o e-mail indicado por até uma hora. Reiniciar o lançador cria um banco vazio e recomeça a simulação.

Na mensagem de limite, **Abrir liberação do Super Administrador** abre a autorização de teste com o e-mail já preenchido. Escolha **Autorizar avaliação** e depois **Iniciar 24 horas grátis** para concluir. **Voltar ao cadastro** cancela sem perder os dados. O atalho existe apenas na demonstração e não renova uma licença vencida.

## E-mails de teste

A demonstração usa uma caixa compartilhada em memória, disponível em **E-mails de teste**. Não use dados reais. Nenhuma mensagem é enviada para fora do computador. O botão **Atualizar mensagens** consulta os últimos 50 envios. A caixa é esvaziada quando o processo para.

1. Na última etapa do cadastro, clique em **Enviar código por e-mail**. Abra **E-mails de teste**, copie os seis dígitos e volte ao formulário. O código expira em 10 minutos e pode ser reenviado após 60 segundos. Há um limite de cinco tentativas. A confirmação não substitui o limite de um cadastro por aparelho.
2. Conclua o cadastro e confira a mensagem de boas-vindas.
3. Entre como administrador da oficina, feche o guia e use **Simular aviso de vencimento**. A avaliação de demonstração passa a ter no máximo duas horas restantes. Confira o aviso na caixa.
4. Use **Simular vencimento das 24 horas**, entre como Super Administrador de teste e renove a oficina por um mês. Confira a confirmação na caixa. Suspender, liberar ou acrescentar um dia não registra pagamento.
5. No login, clique em **Esqueci minha senha** e informe o e-mail do administrador. Na caixa de teste abra a mensagem e o link **Redefinir senha**, válido uma única vez por até 30 minutos.

Para iniciar outra demonstração com banco novo sem interromper a instância da porta 5186, use `DEMO_PORT=5187 bash scripts/demonstracao-local.sh`.
