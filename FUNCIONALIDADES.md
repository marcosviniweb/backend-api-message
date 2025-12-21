# 📋 Lista Completa de Funcionalidades - Backend API Message

## 🔐 1. AUTENTICAÇÃO (`/auth`)

### 1.1 Login
- **Endpoint**: `POST /auth/login`
- **Autenticação**: Não requerida (público)
- **Descrição**: Autentica usuário com email e senha
- **Body**:
  ```json
  {
    "email": "string",
    "password": "string"
  }
  ```
- **Retorna**: Usuário + accessToken + refreshToken

### 1.2 Refresh Token
- **Endpoint**: `POST /auth/refresh`
- **Autenticação**: Não requerida (público)
- **Descrição**: Renova os tokens de acesso
- **Body**:
  ```json
  {
    "refreshToken": "string"
  }
  ```
- **Retorna**: Novos tokens + dados do usuário

### 1.3 Obter Perfil
- **Endpoint**: `GET /auth/profile`
- **Autenticação**: Requerida (JWT)
- **Descrição**: Retorna dados do usuário logado
- **Retorna**: Dados completos do usuário

### 1.4 Alterar Senha
- **Endpoint**: `PATCH /auth/password`
- **Autenticação**: Requerida (JWT)
- **Descrição**: Altera a senha do usuário logado
- **Body**:
  ```json
  {
    "currentPassword": "string",
    "newPassword": "string"
  }
  ```

---

## 👥 2. USUÁRIOS (`/users`)

**⚠️ Apenas ADMIN pode acessar**

### 2.1 Criar Usuário
- **Endpoint**: `POST /users`
- **Autenticação**: Requerida (JWT + Role: ADMIN)
- **Descrição**: Cria novo usuário no sistema
- **Body**:
  ```json
  {
    "email": "string",
    "password": "string",
    "name": "string",
    "role": "ADMIN | OPERATOR"
  }
  ```

### 2.2 Listar Usuários
- **Endpoint**: `GET /users`
- **Autenticação**: Requerida (JWT + Role: ADMIN)
- **Descrição**: Lista todos os usuários
- **Retorna**: Array de usuários

### 2.3 Buscar Usuário
- **Endpoint**: `GET /users/:id`
- **Autenticação**: Requerida (JWT + Role: ADMIN)
- **Descrição**: Busca usuário por ID
- **Parâmetros**: `id` (number)

### 2.4 Atualizar Usuário
- **Endpoint**: `PATCH /users/:id`
- **Autenticação**: Requerida (JWT + Role: ADMIN)
- **Descrição**: Atualiza dados do usuário
- **Parâmetros**: `id` (number)
- **Body** (todos opcionais):
  ```json
  {
    "email": "string",
    "password": "string",
    "name": "string",
    "role": "ADMIN | OPERATOR",
    "active": boolean
  }
  ```

### 2.5 Remover Usuário
- **Endpoint**: `DELETE /users/:id`
- **Autenticação**: Requerida (JWT + Role: ADMIN)
- **Descrição**: Remove usuário do sistema
- **Parâmetros**: `id` (number)

---

## 📞 3. CONTATOS (`/contacts`)

### 3.1 Criar Contato
- **Endpoint**: `POST /contacts`
- **Autenticação**: Requerida (JWT)
- **Descrição**: Cria novo contato WhatsApp
- **Body**:
  ```json
  {
    "phone": "+5511999999999",  // Formato E.164
    "name": "string",
    "email": "string (opcional)",
    "metadata": {} // JSON opcional
  }
  ```

### 3.2 Importar Contatos em Massa
- **Endpoint**: `POST /contacts/import`
- **Autenticação**: Requerida (JWT)
- **Descrição**: Importa múltiplos contatos de uma vez
- **Body**:
  ```json
  {
    "contacts": [
      {
        "phone": "+5511999999999",
        "name": "string",
        "email": "string (opcional)",
        "metadata": {} // opcional
      }
    ]
  }
  ```
- **Retorna**: Estatísticas (sucesso/falha/erros)

### 3.3 Listar Contatos
- **Endpoint**: `GET /contacts`
- **Autenticação**: Requerida (JWT)
- **Descrição**: Lista todos os contatos
- **Query Params**: `?search=termo` (opcional - busca por nome, telefone ou email)
- **Retorna**: Array de contatos com relacionamentos

### 3.4 Buscar Contato
- **Endpoint**: `GET /contacts/:id`
- **Autenticação**: Requerida (JWT)
- **Descrição**: Busca contato por ID
- **Parâmetros**: `id` (number)
- **Retorna**: Contato completo com listas associadas

### 3.5 Atualizar Contato
- **Endpoint**: `PATCH /contacts/:id`
- **Autenticação**: Requerida (JWT)
- **Descrição**: Atualiza dados do contato
- **Parâmetros**: `id` (number)
- **Body** (todos opcionais):
  ```json
  {
    "phone": "+5511999999999",
    "name": "string",
    "email": "string",
    "metadata": {}
  }
  ```

### 3.6 Remover Contato
- **Endpoint**: `DELETE /contacts/:id`
- **Autenticação**: Requerida (JWT)
- **Descrição**: Remove contato do sistema
- **Parâmetros**: `id` (number)

---

## 📋 4. LISTAS (`/lists`)

### 4.1 Criar Lista
- **Endpoint**: `POST /lists`
- **Autenticação**: Requerida (JWT)
- **Descrição**: Cria nova lista de contatos
- **Body**:
  ```json
  {
    "name": "string",
    "description": "string (opcional)"
  }
  ```

### 4.2 Listar Listas
- **Endpoint**: `GET /lists`
- **Autenticação**: Requerida (JWT)
- **Descrição**: Lista todas as listas
- **Retorna**: Array de listas com contagem de contatos

### 4.3 Buscar Lista
- **Endpoint**: `GET /lists/:id`
- **Autenticação**: Requerida (JWT)
- **Descrição**: Busca lista por ID com seus contatos
- **Parâmetros**: `id` (number)
- **Retorna**: Lista completa com contatos

### 4.4 Atualizar Lista
- **Endpoint**: `PATCH /lists/:id`
- **Autenticação**: Requerida (JWT)
- **Descrição**: Atualiza dados da lista
- **Parâmetros**: `id` (number)
- **Body** (todos opcionais):
  ```json
  {
    "name": "string",
    "description": "string"
  }
  ```

### 4.5 Remover Lista
- **Endpoint**: `DELETE /lists/:id`
- **Autenticação**: Requerida (JWT)
- **Descrição**: Remove lista do sistema
- **Parâmetros**: `id` (number)

### 4.6 Adicionar Contatos à Lista
- **Endpoint**: `POST /lists/:id/contacts`
- **Autenticação**: Requerida (JWT)
- **Descrição**: Adiciona múltiplos contatos a uma lista
- **Parâmetros**: `id` (number) - ID da lista
- **Body**:
  ```json
  {
    "contactIds": [1, 2, 3]
  }
  ```
- **Retorna**: Estatísticas (adicionados/pulados)

### 4.7 Remover Contato da Lista
- **Endpoint**: `DELETE /lists/:id/contacts/:contactId`
- **Autenticação**: Requerida (JWT)
- **Descrição**: Remove contato específico de uma lista
- **Parâmetros**: 
  - `id` (number) - ID da lista
  - `contactId` (number) - ID do contato

### 4.8 Listar Contatos de uma Lista
- **Endpoint**: `GET /lists/:id/contacts`
- **Autenticação**: Requerida (JWT)
- **Descrição**: Retorna todos os contatos de uma lista
- **Parâmetros**: `id` (number)
- **Retorna**: Array de contatos

---

## 📝 5. TEMPLATES (`/templates`)

### 5.1 Criar Template
- **Endpoint**: `POST /templates`
- **Autenticação**: Requerida (JWT + Role: ADMIN)
- **Descrição**: Cria template manualmente
- **Body**:
  ```json
  {
    "name": "string",
    "whatsappTemplateId": "string",
    "language": "pt_BR",
    "components": {},
    "active": true
  }
  ```

### 5.2 Listar Templates
- **Endpoint**: `GET /templates`
- **Autenticação**: Requerida (JWT)
- **Descrição**: Lista todos os templates
- **Query Params**: `?activeOnly=true` (opcional - apenas ativos)
- **Retorna**: Array de templates

### 5.3 Buscar Template
- **Endpoint**: `GET /templates/:id`
- **Autenticação**: Requerida (JWT)
- **Descrição**: Busca template por ID
- **Parâmetros**: `id` (number)

### 5.4 Atualizar Template
- **Endpoint**: `PATCH /templates/:id`
- **Autenticação**: Requerida (JWT + Role: ADMIN)
- **Descrição**: Atualiza template
- **Parâmetros**: `id` (number)
- **Body** (todos opcionais):
  ```json
  {
    "name": "string",
    "whatsappTemplateId": "string",
    "language": "string",
    "components": {},
    "active": boolean
  }
  ```

### 5.5 Remover Template
- **Endpoint**: `DELETE /templates/:id`
- **Autenticação**: Requerida (JWT + Role: ADMIN)
- **Descrição**: Remove template
- **Parâmetros**: `id` (number)

### 5.6 Sincronizar Templates da Meta
- **Endpoint**: `POST /templates/sync`
- **Autenticação**: Requerida (JWT + Role: ADMIN)
- **Descrição**: Sincroniza templates aprovados da Meta Cloud API
- **Retorna**: Estatísticas (criados/atualizados)

---

## 📨 6. MENSAGENS (`/messages`)

### 6.1 Criar Mensagem (Enviar)
- **Endpoint**: `POST /messages`
- **Autenticação**: Requerida (JWT)
- **Descrição**: Cria e envia mensagem (individual ou grupo)
- **Body**:
  ```json
  {
    "type": "INDIVIDUAL | GROUP",
    "contactId": 1,  // Obrigatório se type = INDIVIDUAL
    "listId": 1,     // Obrigatório se type = GROUP
    "templateId": 1, // Opcional
    "content": "string", // Opcional (se não usar template)
    "templateParams": {}, // Opcional
    "scheduledAt": "2024-12-25T10:00:00Z" // Opcional (agendamento)
  }
  ```
- **Comportamento**: 
  - Se `scheduledAt` não informado: envia imediatamente
  - Se `scheduledAt` informado: agenda para data/hora especificada

### 6.2 Listar Mensagens
- **Endpoint**: `GET /messages`
- **Autenticação**: Requerida (JWT)
- **Descrição**: Lista mensagens com filtros e paginação
- **Query Params**:
  - `type`: `INDIVIDUAL | GROUP` (opcional)
  - `status`: `PENDING | SCHEDULED | PROCESSING | COMPLETED | FAILED` (opcional)
  - `page`: number (padrão: 1)
  - `limit`: number (padrão: 20)
- **Retorna**: Array de mensagens + metadata (total, página, totalPages)

### 6.3 Buscar Mensagem
- **Endpoint**: `GET /messages/:id`
- **Autenticação**: Requerida (JWT)
- **Descrição**: Busca mensagem por ID com logs
- **Parâmetros**: `id` (number)
- **Retorna**: Mensagem completa com logs e relacionamentos

### 6.4 Ver Logs de Mensagem
- **Endpoint**: `GET /messages/:id/logs`
- **Autenticação**: Requerida (JWT)
- **Descrição**: Retorna logs detalhados de uma mensagem
- **Parâmetros**: `id` (number)
- **Retorna**: 
  ```json
  {
    "message": {...},
    "logs": [...],
    "stats": {
      "total": 10,
      "sent": 8,
      "delivered": 7,
      "read": 5,
      "failed": 2
    }
  }
  ```

### 6.5 Retry de Mensagens com Falha
- **Endpoint**: `POST /messages/:id/retry`
- **Autenticação**: Requerida (JWT)
- **Descrição**: Tenta reenviar mensagens que falharam (até 3 tentativas)
- **Parâmetros**: `id` (number)
- **Retorna**: Estatísticas do retry

---

## 🔄 7. WEBHOOK (`/webhook`)

### 7.1 Verificação do Webhook (Meta)
- **Endpoint**: `GET /webhook`
- **Autenticação**: Não requerida (público)
- **Descrição**: Endpoint para verificação do webhook pela Meta
- **Query Params**:
  - `hub.mode`: "subscribe"
  - `hub.verify_token`: token configurado
  - `hub.challenge`: código da Meta
- **Retorna**: `hub.challenge` se token válido

### 7.2 Receber Callbacks da Meta
- **Endpoint**: `POST /webhook`
- **Autenticação**: Não requerida (público)
- **Descrição**: Recebe atualizações de status das mensagens
- **Processa automaticamente**:
  - Status: `sent`, `delivered`, `read`, `failed`
  - Atualiza logs de mensagens em tempo real
- **Retorna**: `"EVENT_RECEIVED"`

---

## ⚙️ 8. JOBS AUTOMÁTICOS (Scheduler)

### 8.1 Processar Mensagens Agendadas
- **Frequência**: A cada 1 minuto
- **Descrição**: Processa mensagens com `scheduledAt` no passado
- **Limite**: 10 mensagens por execução

### 8.2 Retry Automático de Falhas
- **Frequência**: A cada 5 minutos
- **Descrição**: Tenta reenviar mensagens com falha automaticamente
- **Limite**: 3 tentativas por mensagem
- **Limite**: 20 logs por execução

### 8.3 Limpeza de Logs Antigos
- **Frequência**: Diariamente à meia-noite
- **Descrição**: Remove logs com mais de 30 dias (apenas entregues/lidos)
- **Objetivo**: Manter banco de dados otimizado

### 8.4 Detecção de Mensagens Travadas
- **Frequência**: A cada 1 hora
- **Descrição**: Marca como falha mensagens em `PROCESSING` há mais de 1 hora
- **Objetivo**: Evitar mensagens presas no sistema

---

## 📊 RESUMO ESTATÍSTICO

| Módulo | Endpoints | Total |
|--------|-----------|-------|
| **Autenticação** | 4 | Login, Refresh, Profile, Change Password |
| **Usuários** | 5 | CRUD completo (Admin apenas) |
| **Contatos** | 6 | CRUD + Importação |
| **Listas** | 8 | CRUD + Gerenciamento de contatos |
| **Templates** | 6 | CRUD + Sincronização |
| **Mensagens** | 5 | Criar, Listar, Buscar, Logs, Retry |
| **Webhook** | 2 | Verificação + Callbacks |
| **Jobs Automáticos** | 4 | Scheduler (background) |
| **TOTAL** | **40 endpoints** | + 4 jobs automáticos |

---

## 🔒 CONTROLE DE ACESSO

### Rotas Públicas (sem autenticação)
- `POST /auth/login`
- `POST /auth/refresh`
- `GET /webhook` (verificação)
- `POST /webhook` (callbacks)

### Rotas Protegidas (JWT obrigatório)
- Todas as demais rotas

### Rotas Admin Apenas (JWT + Role: ADMIN)
- Todos os endpoints de `/users`
- `POST /templates`
- `PATCH /templates/:id`
- `DELETE /templates/:id`
- `POST /templates/sync`

### Rotas Operador (JWT + qualquer role)
- Todas as rotas de `/contacts`
- Todas as rotas de `/lists`
- Todas as rotas de `/messages`
- `GET /templates`
- `GET /templates/:id`

---

## 📝 OBSERVAÇÕES IMPORTANTES

1. **Formato de Telefone**: Sempre usar E.164 (`+5511999999999`)
2. **Tokens JWT**: Expiração de 1 dia (access) e 7 dias (refresh)
3. **Agendamento**: Usar formato ISO 8601 (`2024-12-25T10:00:00Z`)
4. **Paginação**: Padrão de 20 itens por página
5. **Retry**: Máximo de 3 tentativas automáticas
6. **Webhook**: Configurar na Meta Cloud API para receber status
7. **Templates**: Devem estar aprovados pela Meta antes de usar

---

## 🚀 PRÓXIMOS PASSOS

Para usar o sistema:
1. ✅ Banco de dados configurado
2. ✅ Seed executado (usuários criados)
3. ⚠️ Configurar credenciais WhatsApp no `.env`
4. ⚠️ Configurar webhook na Meta Cloud API
5. ✅ Sistema pronto para uso!

