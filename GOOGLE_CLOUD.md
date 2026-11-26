# API do E-Diagnóstico no Google Cloud Run

Preparação local concluída; este arquivo não cria recursos nem gera cobranças.
A publicação depende de um projeto Google Cloud com faturamento habilitado e
de um PostgreSQL online com os dados necessários. Não use o IP da sua casa como
endereço do banco. Não cole credenciais no chat ou no Git.

## 1. Conta e banco

1. Abra https://console.cloud.google.com/ e crie/selecione um projeto.
2. Habilite faturamento. Cloud Run tem franquia gratuita, mas uso excedente,
   construção de imagens, armazenamento e tráfego podem gerar custos. Alertas
   de orçamento avisam sobre gastos; não são um bloqueio automático.
3. Escolha o PostgreSQL online. O Cloud SQL não é uma opção permanentemente
   gratuita. Um PostgreSQL externo também funciona via DATABASE_URL.
4. Faça backup do banco local e prepare uma cópia de teste online. Não execute
   schema.sql ou restauração sobre o banco atual. Revise dados de clientes e
   contas antes de copiá-los para um ambiente de testes. Nenhuma migração é
   executada automaticamente pela imagem.
5. No Secret Manager do projeto, crie `ediagnostico-database-url` com a URL de
   conexão TLS e `ediagnostico-jwt-secret` com uma chave longa, aleatória e
   exclusiva do ambiente de teste.

Para conferir uma conexão direta com um banco Neon vazio, defina
`NEON_DATABASE_URL` em `backend/.env` e rode `node backend/scripts/copiar-neon.js`
a partir da raiz. Depois de confirmar a origem e o destino, execute o mesmo
comando com `--executar` para salvar um dump em `backups/` e restaurá-lo no Neon.

## 2. Publicar a API

Use o Cloud Shell do Google, com uma cópia deste projeto contendo as alterações
locais atuais. Não há gcloud instalado no ambiente local revisado. O Dockerfile
do backend inclui apenas código, dependências e dados JSON; não inclui .env,
banco local, vídeos, PDFs ou backups.

No Cloud Shell, a partir da raiz do projeto:

```bash
gcloud config set project SEU_PROJECT_ID
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com
```

Crie uma conta de serviço exclusiva para a API e conceda a ela o papel
`Secret Manager Secret Accessor` somente nos dois segredos acima. Escolha essa
conta no deploy. Para build por código-fonte, configure também as permissões de
build solicitadas pelo Google; não atribua Owner/Editor para contornar falhas.

```bash
gcloud run deploy ediagnostico-api \
  --source ./backend \
  --region southamerica-east1 \
  --service-account SUA_CONTA_DE_SERVICO \
  --allow-unauthenticated \
  --port 8080 \
  --min-instances 0 \
  --max-instances 1 \
  --memory 512Mi \
  --cpu 1 \
  --set-secrets DATABASE_URL=ediagnostico-database-url:latest,JWT_SECRET=ediagnostico-jwt-secret:latest
```

`--allow-unauthenticated` permite que o APK alcance a API sem login Google.
As rotas protegidas continuam exigindo o JWT do E-Diagnóstico. Rotas que já
eram públicas continuam públicas. O limite de instâncias reduz capacidade,
mas não garante custo zero. A região pode ser alterada antes da publicação.

Verifique o endereço retornado, por exemplo https://ENDERECO.run.app:

```bash
curl --fail https://ENDERECO.run.app/
curl --fail https://ENDERECO.run.app/api/status
curl --fail -X OPTIONS https://ENDERECO.run.app/api/auth/login \
  -H 'Origin: http://localhost' \
  -H 'Access-Control-Request-Method: POST' \
  -H 'Access-Control-Request-Headers: Content-Type,Authorization' -i
```

Espere API funcionando, banco conectado e OPTIONS 204 com a origem autorizada.
Teste depois login e consultas com uma conta de mecânico exclusiva de testes.

## 3. Materiais: etapa obrigatória antes do teste completo

O servidor atual serve vídeos/PDFs de uma pasta e confere seus cadastros no
PostgreSQL. A imagem não inclui essas mídias. No Cloud Run configure um volume
Cloud Storage com as subpastas `videos/` e `images/`, contendo os arquivos
originais, e defina `MEDIA_ROOT` para o caminho montado. Conceda leitura do
bucket à conta de serviço. Copie os arquivos, preservando os originais e os
cadastros de `biblioteca_arquivos`. Esse armazenamento/tráfego pode ser cobrado.

Sem esse volume, login e diagnóstico podem funcionar, mas vídeos/PDFs locais
da biblioteca vão retornar indisponível. O disco temporário do Cloud Run não
substitui armazenamento persistente. O fallback externo de alguns vídeos
também não cobre todos os PDFs. Valide um vídeo (inclusive avançar a reprodução)
e um PDF antes de distribuir o APK.

## 4. APK

No computador com Android SDK, edite apenas `VITE_API_URL` em
`frontend/.env.android` para o HTTPS real da API, sem `/api` no final.

```bash
cd frontend
npm run build:android
cd android
./gradlew assembleDebug
```

Saída: `frontend/android/app/build/outputs/apk/debug/app-debug.apk`.
O comando Android exclui vídeos e PDFs do pacote. Ainda não foi gerado um novo
APK externo: não existe um endereço de API publicado nesta preparação.

No celular, desligue o Wi-Fi e teste com dados móveis: login de mecânico,
consulta de código/procedimento, vídeo e PDF. Só então compartilhe o APK.
Recuperação de senha exige ainda SMTP_* e FRONTEND_URL com uma página web de
redefinição publicada; não está habilitada apenas por publicar a API.

## Referências

- https://cloud.google.com/run/docs/quickstarts/build-and-deploy/deploy-nodejs-service
- https://cloud.google.com/run/pricing
- https://cloud.google.com/run/docs/configuring/services/secrets
- https://cloud.google.com/run/docs/configuring/services/cloud-storage-volume-mounts
- https://cloud.google.com/sql/pricing
