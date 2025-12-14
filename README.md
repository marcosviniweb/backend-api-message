# Backend API Message - Sistema de Mensageria WhatsApp

Sistema de mensageria para envio de mensagens WhatsApp via Meta Cloud API, desenvolvido com NestJS e Prisma.

## Tecnologias

- **NestJS** - Framework Node.js
- **Prisma** - ORM
- **MySQL** - Banco de dados
- **JWT** - Autenticação
- **Meta Cloud API** - WhatsApp Business

## Funcionalidades

- Autenticação JWT com refresh token
- Gerenciamento de usuários com roles (Admin/Operador)
- CRUD de contatos com importação em massa
- Gerenciamento de listas de contatos
- Envio de mensagens individuais e em grupo
- Agendamento de envios
- Templates do WhatsApp Business
- Webhooks para status de entrega
- Sistema de retries automático
- Logs de envio detalhados

## Requisitos

- Node.js 18+
- MySQL 8.0+
- Conta WhatsApp Business na Meta

## Instalação

```bash
# Instalar dependências
npm install

# Configurar variáveis de ambiente
cp .env.example .env
# Edite o arquivo .env com suas configurações

# Criar banco de dados e tabelas
npm run db:push

# Popular banco com dados iniciais
npm run db:seed
```

## Configuração do .env

```env
# Database
DATABASE_URL="mysql://root:@localhost:3306/prefeitura"

# JWT
JWT_SECRET=sua_chave_secreta_aqui
JWT_EXPIRES_IN=1d
JWT_REFRESH_SECRET=sua_chave_refresh_aqui
JWT_REFRESH_EXPIRES_IN=7d

# WhatsApp Meta Cloud API
WHATSAPP_API_URL=https://graph.facebook.com/v18.0
WHATSAPP_PHONE_NUMBER_ID=seu_phone_number_id
WHATSAPP_ACCESS_TOKEN=seu_access_token
WHATSAPP_WEBHOOK_VERIFY_TOKEN=seu_verify_token

# App
PORT=3000
```

## Executando

```bash
# Desenvolvimento
npm run start:dev

# Produção
npm run build
npm run start:prod
```

## Usuários Padrão (após seed)

| Email | Senha | Role |
|-------|-------|------|
| admin@prefeitura.gov.br | admin123 | ADMIN |
| operador@prefeitura.gov.br | operador123 | OPERATOR |

## Endpoints da API

### Autenticação

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| POST | `/auth/login` | Login |
| POST | `/auth/refresh` | Refresh token |

### Usuários (Admin apenas)

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/users` | Listar usuários |
| GET | `/users/:id` | Buscar usuário |
| POST | `/users` | Criar usuário |
| PATCH | `/users/:id` | Atualizar usuário |
| DELETE | `/users/:id` | Remover usuário |

### Contatos

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/contacts` | Listar contatos |
| GET | `/contacts/:id` | Buscar contato |
| POST | `/contacts` | Criar contato |
| POST | `/contacts/import` | Importar contatos |
| PATCH | `/contacts/:id` | Atualizar contato |
| DELETE | `/contacts/:id` | Remover contato |

### Listas

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/lists` | Listar listas |
| GET | `/lists/:id` | Buscar lista |
| POST | `/lists` | Criar lista |
| PATCH | `/lists/:id` | Atualizar lista |
| DELETE | `/lists/:id` | Remover lista |
| GET | `/lists/:id/contacts` | Contatos da lista |
| POST | `/lists/:id/contacts` | Adicionar contatos |
| DELETE | `/lists/:id/contacts/:contactId` | Remover contato |

### Templates

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/templates` | Listar templates |
| GET | `/templates/:id` | Buscar template |
| POST | `/templates` | Criar template |
| PATCH | `/templates/:id` | Atualizar template |
| DELETE | `/templates/:id` | Remover template |
| POST | `/templates/sync` | Sincronizar da Meta |

### Mensagens

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/messages` | Listar mensagens |
| GET | `/messages/:id` | Buscar mensagem |
| POST | `/messages` | Criar mensagem |
| GET | `/messages/:id/logs` | Logs da mensagem |
| POST | `/messages/:id/retry` | Retry de falhas |

### Webhook

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/webhook` | Verificação Meta |
| POST | `/webhook` | Receber callbacks |

## Exemplos de Uso

### Login

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@prefeitura.gov.br", "password": "admin123"}'
```

### Criar Contato

```bash
curl -X POST http://localhost:3000/contacts \
  -H "Authorization: Bearer SEU_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"phone": "+5511999999999", "name": "Nome do Contato"}'
```

### Enviar Mensagem Individual

```bash
curl -X POST http://localhost:3000/messages \
  -H "Authorization: Bearer SEU_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "INDIVIDUAL",
    "contactId": 1,
    "templateId": 1,
    "templateParams": {"components": []}
  }'
```

### Enviar Mensagem para Lista (Grupo)

```bash
curl -X POST http://localhost:3000/messages \
  -H "Authorization: Bearer SEU_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "GROUP",
    "listId": 1,
    "templateId": 1,
    "templateParams": {"components": []}
  }'
```

### Agendar Mensagem

```bash
curl -X POST http://localhost:3000/messages \
  -H "Authorization: Bearer SEU_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "INDIVIDUAL",
    "contactId": 1,
    "content": "Mensagem agendada",
    "scheduledAt": "2024-12-20T10:00:00Z"
  }'
```

## Configuração do Webhook na Meta

1. Acesse o [Meta for Developers](https://developers.facebook.com)
2. Vá para sua app > WhatsApp > Configuration
3. Configure a Callback URL: `https://seu-dominio.com/webhook`
4. Use o mesmo token definido em `WHATSAPP_WEBHOOK_VERIFY_TOKEN`
5. Selecione os campos: `messages`, `message_status`

## Scripts Úteis

```bash
# Executar migrations
npm run db:migrate

# Abrir Prisma Studio (interface visual do banco)
npm run db:studio

# Executar seed
npm run db:seed

# Build do projeto
npm run build

# Lint do código
npm run lint
```

## Estrutura do Projeto

```
src/
├── auth/           # Autenticação JWT
├── users/          # Gerenciamento de usuários
├── contacts/       # CRUD de contatos
├── lists/          # Gerenciamento de listas
├── templates/      # Templates WhatsApp
├── messages/       # Envio de mensagens
├── webhook/        # Callbacks da Meta
├── scheduler/      # Jobs agendados
├── whatsapp/       # Integração Meta API
├── prisma/         # Serviço Prisma
├── config/         # Configurações
└── common/         # Guards, decorators
```

## Licença

Privado - Prefeitura
