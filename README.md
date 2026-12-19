# E-Diagnóstico

Aplicação para consulta de códigos de falha e procedimentos de diagnóstico de veículos elétricos, com biblioteca técnica, atendimentos e testes técnicos revisados.

## Estrutura

- `frontend/`: interface em React e Vite.
- `backend/`: API em Express e PostgreSQL.
- `backend/schema.sql`: esquema da base para uma instalação nova.
- `dados/manuais/`: materiais técnicos utilizados pelo projeto.

Para hospedar a API no Cloud Run, consulte o [guia de implantação](GOOGLE_CLOUD.md).

## Requisitos

- Node.js compatível com as versões de Vite e Express declaradas nos respectivos `package.json`.
- PostgreSQL 15 ou superior, com o esquema do projeto aplicado.

## Configuração local

Crie `backend/.env` com estas variáveis, preenchendo os valores do seu ambiente:

```env
PORT=3000
JWT_SECRET=uma-chave-longa-e-aleatoria
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ediagnostico
DB_USER=seu_usuario
DB_PASSWORD=sua_senha
```

Instale as dependências em cada aplicação:

```sh
cd backend && npm install
cd ../frontend && npm install
```

Inicie a API e a interface em terminais separados:

```sh
cd backend && npm run dev
```

```sh
cd frontend && npm run dev
```

O Vite encaminha as chamadas `/api` para a API local. O banco precisa estar disponível e preparado antes de usar as consultas. A rota `/api/status` informa se a conexão com o banco está funcionando.

Para um banco novo, aplique o esquema completo a partir da raiz do projeto:

```sh
psql -d ediagnostico -f backend/schema.sql
```

O esquema cria as tabelas usadas pela API, incluindo usuários, atendimentos, relação entre modelos e códigos, testes técnicos e revisões. Em uma base que já contém dados, faça uma cópia de segurança e compare o esquema antes de aplicar alterações: o arquivo inicial não é uma migração incremental.

Para atualizar uma base existente com o cadastro administrativo de clientes e a proteção contra e-mails repetidos, aplique as migrações incrementais:

```sh
psql -d ediagnostico -f backend/migrations/20261027_criar_clientes.sql
psql -d ediagnostico -f backend/migrations/20261027_email_usuarios_case_insensitive.sql
```

Para criar a conta inicial solicitada, com o banco configurado no `backend/.env`, execute `npm run criar-admin-padrao` dentro da pasta `backend/`. O primeiro acesso usa o usuário `Admin` e uma senha aleatória exibida uma única vez no terminal privado. Troque ambos antes de abrir a área administrativa. Para criar outras contas de administrador com senha forte, use `npm run criar-admin`.

## Comandos úteis

Na pasta `frontend/`:

- `npm run build`: gera a versão de produção.
- `npm run lint`: verifica problemas estáticos no código da interface.

Na pasta `backend/`:

- `npm start`: inicia a API.
- `npm run dev`: inicia a API com reinício automático durante o desenvolvimento.

## Cuidados com dados locais

Segredos, dependências, dumps e cópias de segurança ficam fora do controle de versão pela configuração raiz do Git. Os arquivos locais não são apagados.

## Atualização de 03/11/2026

Antes de iniciar a API atualizada em uma base existente, faça backup e aplique:

```sh
psql -d ediagnostico -f backend/migrations/20261103_completar_recursos.sql
```

A migração cria as tabelas ausentes de catálogo, contatos e recuperação de senha e adiciona os valores separados de mão de obra e materiais ao catálogo existente, sem excluir registros. Não substitua uma base existente pelo `schema.sql`.

### Biblioteca técnica no PostgreSQL

A biblioteca consulta `GET /api/biblioteca/artigos`, com autenticação e acesso de mecânicos e administradores. Os textos ficam na tabela `biblioteca_artigos`; seções e referências usam JSONB para preservar a estrutura dos documentos. O frontend não importa mais o arquivo de conteúdos.

Para criar a tabela e importar os 84 textos, configure o `.env` do backend e execute dentro de `backend`:

```bash
npm run migrar:biblioteca
```

O comando aplica a migração e importa os textos em uma única transação. Pode ser repetido: registros com o mesmo identificador são preservados, incluindo futuras edições no banco. O arquivo `backend/data/artigos-biblioteca.json` é somente a carga inicial, não a fonte usada pela aplicação em execução. Reinicie o backend após atualizar o código para disponibilizar a nova rota. Em uma instalação nova, o `schema.sql` já contém a tabela, mas a carga inicial ainda deve ser executada.

Esta migração disponibiliza a leitura pelo banco. A edição dos textos por uma tela administrativa será uma funcionalidade separada.

### Trilha do Conhecimento

A área do mecânico possui um card e um item de menu próprios para a Trilha do Conhecimento. O conteúdo é carregado do PostgreSQL, separado da Biblioteca Técnica: `conhecimento_trilhas` → `conhecimento_modulos` → `conhecimento_aulas`. Títulos, ordem, descrições, pré-requisitos, seções e referências ficam no banco; somente a apresentação visual dos cards fica no frontend.

Para instalar a estrutura e cadastrar o conteúdo, execute em `backend`:

```bash
npm run migrar:conhecimento
```

A carga possui **3 trilhas, 18 módulos e 108 aulas**: Elétrica aplicada (12), Eletrônica (12) e Mobilidade elétrica (84). As bases de Elétrica e Eletrônica incluem conceito, parâmetros, exemplo e exercício resolvido e estão identificadas com revisão técnica pendente. O conteúdo é próprio; não é uma importação integral do acervo externo. A trilha de Mobilidade reaproveita as leituras locais em um percurso independente, com ampliação dos textos de controladoras. A Biblioteca Técnica mantém seus registros originais.

O comando executa criação e carga em uma transação e pode ser repetido sem duplicar registros nem sobrescrever edições no banco. `backend/data/trilhas-conhecimento.json` é apenas a carga inicial: a aplicação consulta `GET /api/conhecimento/trilhas` para módulos e resumos e `GET /api/conhecimento/aulas/:id` para o corpo de cada aula, sempre com autenticação e acesso de mecânicos ou administradores. As aulas oferecem índice por seção, referências e navegação anterior/próxima dentro da trilha. Reinicie o backend caso ele não esteja com recarga automática para reconhecer as novas rotas.

### Aplicativo Android e materiais da biblioteca

O PostgreSQL armazena o cadastro dos vídeos e PDFs em `biblioteca_arquivos`, incluindo caminho e tamanho. Os arquivos continuam no servidor em `frontend/public/videos` e `frontend/public/images`. Não apague essas pastas: o aplicativo consulta `/api/biblioteca/arquivos/conteudo?caminho=...`, que confere o cadastro e transmite o arquivo com suporte a requisições parciais (Range). Esses materiais mantêm o acesso público que já possuíam como arquivos estáticos.

Para cadastrar os arquivos existentes sem duplicar registros, execute `npm run cadastrar:materiais` dentro de `backend`. A conta do banco precisa de SELECT e INSERT nessa tabela e USAGE na sequência de IDs. O cadastro não grava os vídeos como conteúdo binário no banco.

Para gerar um Android leve, crie `frontend/.env.android` com `VITE_API_URL` apontando para o endereço da API acessível pelo celular (sem `/api` ao final). Na pasta `frontend`, execute:

```sh
npm run build:android
cd android
./gradlew assembleDebug
```

Esse comando de frontend exclui vídeos e PDFs dos recursos copiados para o Android, preservando os originais e as imagens da interface. O APK fica em `frontend/android/app/build/outputs/apk/debug/app-debug.apk`. Vídeos e PDFs precisam de conexão com o servidor. Endereço local só funciona na mesma rede; para distribuição externa, configure a API com HTTPS. `npm run build` continua sendo a compilação web normal; para Android use sempre `build:android` antes de compilar o APK.

O fluxo comercial usa Google Apps Script conforme a seção de e-mails de cadastro e licença. Para usar SMTP explicitamente, a recuperação de senha requer `FRONTEND_URL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` e `SMTP_PASS` no ambiente do backend; use `SMTP_SECURE=true` quando exigido pelo servidor de e-mail. A hospedagem do frontend deve encaminhar `/redefinir-senha` para `index.html`, preservando a query string, e `/api` para o backend.

Novos serviços adicionados na precificação são gravados na API e ficam disponíveis no orçamento. Os serviços antigos armazenados apenas no navegador são preservados; eles não são importados automaticamente para evitar duplicação. Para utilizá-los no orçamento, cadastre-os no catálogo compartilhado.

Execute `npm test` na pasta `backend/` para as verificações de regressão. Elas usam banco simulado e não modificam dados reais. Execute `npm run lint` e `npm run build` na pasta `frontend/` para validar a interface.

### Contas e recuperação do administrador

A lista de mecânicos permite excluir uma conta mediante confirmação. Somente administradores podem usar a exclusão; contas de outros perfis não são removidas por essa rota. Se houver histórico vinculado que impeça a exclusão, use Desativar.

No login do perfil Administrador, “Esqueci minha senha” solicita o e-mail cadastrado e chama `POST /api/auth/admin/recuperacao-senha`. A solicitação considera apenas administradores ativos, responde sem confirmar a existência do e-mail e limita novas solicitações durante um minuto. O link expira em 30 minutos e usa a tela existente de redefinição. O link de recuperação precisa apontar para uma página acessível no dispositivo do administrador.

## Oficinas, primeiro acesso e licenças

### Atualização de uma instalação existente

Se a base já possui a tabela `oficinas`, aplique somente `backend/migrations/20261216_prazo_avaliacao.sql` para alterar o prazo dos novos cadastros para 24 horas. Os vencimentos existentes são preservados.

1. Faça backup do PostgreSQL e confirme que os cadastros atuais são de uma única oficina. A migração agrupa todos eles na oficina original, sem vencimento. Se houver mais de uma oficina na base antiga, separe esses registros antes da liberação.
2. Em janela de manutenção, pare a API antiga. Aplique uma única vez `backend/migrations/20261216_oficinas.sql` com `psql -v ON_ERROR_STOP=1` no banco da aplicação. Instalações novas usam apenas `backend/schema.sql`, que já inclui essa migração.
3. Identifique o responsável pela gestão das licenças com a consulta abaixo. Confirme a identidade e o uso de uma senha pessoal. Configure `SUPER_ADMIN_ID` com o ID do administrador escolhido e `WHATSAPP_LICENCAS` com o telefone comercial completo, incluindo 55 e DDD, somente números. Sem esses valores o painel e o link comercial ficam indisponíveis, respectivamente.
4. Publique a API e a interface em conjunto. A versão antiga do APK não envia as credenciais exigidas nas consultas. Teste o login da oficina original, a biblioteca e uma oficina de avaliação antes de distribuir o novo APK. Em caso de reversão, restaure o backup e a versão compatível da API antes de reabrir o acesso.

```sql
SELECT u.id, u.nome, u.email
FROM usuarios u JOIN oficinas o ON o.id = u.oficina_id
WHERE o.plano = 'original' AND u.perfil = 'admin' AND u.ativo;
```

### Primeiro acesso da equipe

Abra **Cadastrar minha oficina**. Informe o nome e, se quiser, CNPJ, telefone, endereço e logotipo. Crie contas distintas para o administrador e o mecânico, com e-mails e usuários exclusivos. Confira os dados antes de confirmar. As 24 horas começam na confirmação. O aplicativo avisa quando faltam 3 horas. Entre como administrador e abra o guia no menu do perfil. Use **Sair da conta** para entrar como mecânico e configurar preços, serviços e clientes. O progresso do guia, o histórico de consultas, os custos e os rascunhos ficam no aparelho. Eles não são sincronizados entre celulares.

### Gestão de licenças

No perfil do proprietário, abra **Licenças**. Confira o Pix externamente antes de escolher **Renovar por 1 mês**. Cada confirmação acrescenta um mês ao vencimento ou à data atual se já expirou. A renovação também remove a suspensão. **Acrescentar 1 dia** preserva a suspensão. Remover uma suspensão não renova um prazo vencido.

O servidor exige conexão e valida o prazo em cada consulta protegida. A avaliação é limitada por aparelho Android e e-mail. A exceção concedida pelo Super Administrador vale para um cadastro por até uma hora. Com os e-mails automáticos ativos, o servidor também exige a confirmação do endereço do administrador. O CNPJ continua opcional.

### Segurança das contas e sessões

Em bases existentes com oficinas, aplique `backend/migrations/20261216_seguranca_contas.sql` uma única vez antes de atualizar a API. O esquema para instalações novas já inclui essa alteração. Sessões e links de redefinição emitidos antes da atualização deixam de valer. As senhas existentes permanecem válidas.

Cada conta tem cinco tentativas em uma janela de cinco minutos a partir da primeira tentativa. O login bem-sucedido zera o contador. O limite é compartilhado entre usuário e e-mail. Sessões do proprietário duram uma hora e as demais duram oito horas. Mudanças na senha, login, e-mail, perfil, oficina ou situação da conta invalidam as sessões e links de recuperação anteriores. Senhas novas devem ter pelo menos 12 caracteres e no máximo 72 bytes em UTF-8.

## Cópias e recuperação da oficina

O PostgreSQL de produção contém contas, oficinas, licenças, avaliações, clientes, atendimentos, catálogo e referências da biblioteca. A migração de 17/12/2026 é `backend/migrations/20261217_avaliacoes.sql`. Aplique-a uma única vez em bases que já receberam as migrações de 16/12. Para instalações novas, use o esquema completo.

O histórico de diagnósticos salvo no aparelho, os rascunhos de orçamento, a configuração da precificação e os serviços exclusivamente locais ficam fora da cópia do banco. Limpar o armazenamento ou desinstalar o app pode apagá-los. Os vídeos e imagens também ficam fora do PostgreSQL.

### Materiais locais

Na raiz do projeto, execute `bash scripts/backup-materiais.sh`. O script compara os arquivos com os originais e deixa o arquivo e a soma SHA-256 em uma pasta exclusiva dentro de `backups/`. Guarde ambos em outro disco protegido. Uma cópia no mesmo disco não protege contra perda do equipamento. Arquivos parciais ou sem verificação concluída não servem como confirmação de backup.

Para recuperar, abra a pasta da cópia e execute os comandos abaixo. O destino é uma pasta nova, sem substituir arquivos da aplicação.

```bash
sha256sum -c SHA256SUMS && destino=$(mktemp -d) &&
  tar -xf materiais.tar -C "$destino" && printf 'Recuperado em %s\n' "$destino"
```

Confira os arquivos antes de republicar. Se o servidor usar outro diretório de mídia, faça uma cópia desse diretório separadamente.

### PostgreSQL

Execute `bash scripts/testar-recuperacao.sh` com PostgreSQL instalado para testar o esquema atual em um servidor temporário sem rede. O teste compara os dados fictícios depois de exportar e restaurar. Ele não acessa o Neon nem comprova a integridade de uma cópia real.

Para um incidente no Neon, anote o horário e o fuso, interrompa as gravações e abra Backup & Restore na base de produção. Confira o intervalo disponível e use Preview data antes de qualquer restauração. Prefira validar em uma base separada. Confira as contagens por oficina, os vencimentos e bloqueios e os registros de avaliações e exceções. Uma cópia anterior à etapa 3 não inclui os aparelhos registrados depois dela. Reconciliar esses registros e as alterações posteriores antes de reabrir o cadastro evita avaliações duplicadas e perda de licenças pagas. Preserve a base atual até concluir a conferência.

Nunca importe um arquivo vazio ou use o nome do arquivo como prova da origem. O script `copiar-neon.js` exporta o banco local para migração. Não o use para obter uma cópia atual da produção.

## Testes de comercialização

Execute `bash scripts/testar-comercializacao.sh` como usuário comum com Node.js, dependências do backend, OpenSSL e PostgreSQL local (incluindo pg_config e initdb). O script inicia a API em uma porta local aleatória e cria um banco isolado em /tmp. Ele verifica cadastro, avaliação de 24 horas, exceções por aparelho, isolamento entre oficinas, expiração, renovação, suspensão e revogação de sessões. O banco é desligado ao final e os arquivos temporários ficam em /tmp para diagnóstico.

Na próxima versão de teste para Android, valide a abertura de um PDF no navegador externo e o retorno à oficina após renovar uma licença vencida com o aplicativo aberto. Teste o bloqueio por versão em ambiente isolado, sem elevar a versão mínima em produção.

## Acesso do cliente após um serviço

Aplique `backend/migrations/20261218_portal_cliente.sql` uma vez na base já existente antes de publicar a API. Para uma base nova, a alteração está incluída em `backend/schema.sql`. A migração não cria acessos para clientes antigos.

1. Na aba WhatsApp da administração, salve o número da oficina com DDD. Sem esse número, os botões de contato ficam indisponíveis.
2. Em Clientes, o administrador ou o mecânico confere o cadastro e toca em **Liberar acesso**. Registre apenas o serviço concluído e as informações que o cliente pode ler. A data mostrada é a do registro.
3. Confira a identidade do cliente e entregue o usuário e a senha temporária em particular. A senha só aparece uma vez. O cliente usa a entrada normal, cria a própria senha e entra novamente.
4. Em **Gerenciar acesso**, registre os próximos serviços, gere outra senha ou suspenda o acesso. Suspender preserva o histórico. Excluir o cadastro na administração apaga também o histórico e a conta vinculada. Nunca reutilize o cadastro para outra pessoa.
5. No celular do cliente, confira o veículo, o histórico, a tabela e as revisões. Os preços salvos no catálogo prevalecem sobre as referências. Cálculos locais de precificação não são enviados ao cliente. Confira se os dois atalhos abrem uma conversa com a oficina correta. A mensagem só é enviada pelo próprio cliente no WhatsApp.

## Contato direto por serviço

Depois da migração do portal, aplique `backend/migrations/20261218_contato_mecanico.sql` antes de atualizar a API. Em uma base nova, use o schema completo. Os contatos começam desativados. A migração associa serviços anteriores apenas quando quem registrou é um mecânico da própria oficina.

- O administrador pode cadastrar o número em **Mecânicos → WhatsApp profissional**. Com a permissão do mecânico, marque a autorização e salve. Ao editar o número, a opção é desmarcada para que o novo contato seja confirmado.
- Na própria conta, o mecânico abre **Cadastros da oficina → WhatsApp profissional**, confere o número com DDD, marca ou desmarca a autorização e salva.
- Ao lançar o serviço, o administrador seleciona o responsável ou mantém o atendimento com a oficina. Na conta do mecânico, o vínculo é automático.
- O cliente usa **Meus serviços** para tirar dúvidas sobre cada atendimento. Se o contato estiver indisponível, pode usar o WhatsApp da oficina, quando configurado. **Solicitar orçamento** usa exclusivamente o número comercial. Desativar o contato não apaga conversas ou números já salvos no WhatsApp.

### E-mails de cadastro e licença

Para testar os cinco fluxos sem enviar mensagens reais, siga [a demonstração isolada](scripts/demonstracao/README.md). O código é obrigatório no servidor quando EMAIL_OFICINAS=true. A configuração padrão preserva os clientes antigos até a atualização conjunta do aplicativo e da API.

Para uma implantação futura, aplique backend/migrations/20261218_email_oficinas.sql em bases existentes, atualize o aplicativo e configure o transporte antes de habilitar EMAIL_OFICINAS=true. O horário das mensagens é o de Brasília.

1. No projeto comercial do Google Apps Script, prepare a versão de `backend/google/Recuperacao.gs` com o escopo único de envio definido em `backend/google/appsscript.json`. Confira a conta proprietária, o endereço de recuperação e a propriedade privada `EMAIL_SIGNING_KEY`. Use a implantação comercial, sem copiar os scripts de teste nem os destinatários fixos.
2. No servidor, configure `EMAIL_TRANSPORTE=google`, `GOOGLE_MAIL_URL` com a URL terminada em `/exec` e a mesma `EMAIL_SIGNING_KEY` de pelo menos 32 caracteres. Nunca use variáveis VITE para esses valores. Ative `EMAIL_OFICINAS=true` apenas depois de confirmar que o app aceita códigos. Com o fluxo ativo, a falta da configuração Google impede a inicialização em vez de usar outra conta SMTP. SMTP exige escolha explícita e ausência de GOOGLE_MAIL_URL.
3. Teste com `bash scripts/testar-comercializacao.sh`. A primeira parte usa a API, PostgreSQL temporário e o código do Apps Script com MailApp simulado. Ela força uma resposta perdida no envio de boas-vindas e verifica a repetição sem duplicata. O cache do Google reduz duplicatas em novas tentativas por até seis horas, sujeito à disponibilidade do cache.
4. Se o processo web puder dormir, configure um agendador externo para executar `npm run emails:processar` no backend a cada cinco minutos com o mesmo ambiente. Esse comando processa até 25 mensagens por execução. A consulta usa bloqueio de linhas para convivência com o processo web.

A fila verifica a cada minuto as avaliações não suspensas nas últimas duas horas. A API ou o agendador precisa estar em execução para o envio pontual. A renovação manual pelo Super Administrador representa a confirmação do Pix. O app não verifica movimentações bancárias. As notificações pendentes têm até seis tentativas, com intervalo mínimo de dois minutos. Para verificar falhas, consulte os registros sem enviado_em com tentativas >= 6 em emails_oficina.
