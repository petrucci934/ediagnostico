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

A recuperação de senha requer `FRONTEND_URL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` e `SMTP_PASS` no ambiente do backend; use `SMTP_SECURE=true` quando exigido pelo servidor de e-mail. A hospedagem do frontend deve encaminhar `/redefinir-senha` para `index.html`, preservando a query string, e `/api` para o backend.

Novos serviços adicionados na precificação são gravados na API e ficam disponíveis no orçamento. Os serviços antigos armazenados apenas no navegador são preservados; eles não são importados automaticamente para evitar duplicação. Para utilizá-los no orçamento, cadastre-os no catálogo compartilhado.

Execute `npm test` na pasta `backend/` para as verificações de regressão. Elas usam banco simulado e não modificam dados reais. Execute `npm run lint` e `npm run build` na pasta `frontend/` para validar a interface.

### Contas e recuperação do administrador

A lista de mecânicos permite excluir uma conta mediante confirmação. Somente administradores podem usar a exclusão; contas de outros perfis não são removidas por essa rota. Se houver histórico vinculado que impeça a exclusão, use Desativar.

No login do perfil Administrador, “Esqueci minha senha” solicita o e-mail cadastrado e chama `POST /api/auth/admin/recuperacao-senha`. A solicitação considera apenas administradores ativos, responde sem confirmar a existência do e-mail e limita novas solicitações durante um minuto. O link expira em 30 minutos e usa a tela existente de redefinição. Configure FRONTEND_URL e SMTP no backend; o endereço do frontend deve ser acessível no dispositivo em que o e-mail será aberto.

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

O servidor exige conexão e valida o prazo em cada consulta protegida. A avaliação vale por cadastro. Não há validação de titularidade de e-mail ou CNPJ, nem identificação de dispositivo para impedir outro cadastro com dados diferentes. Antes de abrir o cadastro ao público, configure limites de requisições no serviço de hospedagem e defina como validar a identidade das oficinas.

### Segurança das contas e sessões

Em bases existentes com oficinas, aplique `backend/migrations/20261216_seguranca_contas.sql` uma única vez antes de atualizar a API. O esquema para instalações novas já inclui essa alteração. Sessões e links de redefinição emitidos antes da atualização deixam de valer. As senhas existentes permanecem válidas.

Cada conta tem cinco tentativas em uma janela de cinco minutos a partir da primeira tentativa. O login bem-sucedido zera o contador. O limite é compartilhado entre usuário e e-mail. Sessões do proprietário duram uma hora e as demais duram oito horas. Mudanças na senha, login, e-mail, perfil, oficina ou situação da conta invalidam as sessões e links de recuperação anteriores. Senhas novas devem ter pelo menos 12 caracteres e no máximo 72 bytes em UTF-8.
