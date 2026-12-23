# Project Manager API

API REST desenvolvida para gerenciamento de usuários e tarefas
de um quadro Kanban, utilizando NestJS, TypeScript e MongoDB.

A aplicação permite organizar atividades, associar participantes,
acompanhar o progresso das tarefas e movimentá-las entre as
colunas de um quadro Kanban.

## Tecnologias utilizadas

| Tecnologia | Finalidade |
|---|---|
| Node.js | Ambiente de execução |
| TypeScript | Linguagem de programação |
| NestJS | Framework backend |
| MongoDB | Banco de dados NoSQL |
| Mongoose | Modelagem e comunicação com o banco |
| Docker | Containerização da aplicação |
| Docker Compose | Gerenciamento dos serviços |
| Class Validator | Validação dos dados |
| Class Transformer | Transformação dos dados |
| Jest | Testes automatizados |
| Supertest | Testes de integração HTTP |
| Postman | Testes e documentação das requisições |

## Funcionalidades

### Usuários

- Cadastro de usuários.
- Listagem de usuários cadastrados.
- Consulta individual por identificador.
- Atualização parcial de informações.
- Validação de endereço de e-mail.
- Prevenção de e-mails duplicados.
- Cadastro opcional de URL de foto de perfil.

### Tarefas

- Cadastro de tarefas.
- Listagem de tarefas.
- Consulta individual por identificador.
- Atualização parcial de informações.
- Exclusão de tarefas.
- Movimentação entre colunas do Kanban.
- Atualização percentual de progresso.
- Associação de participantes.
- Identificação do responsável pela criação.

## Regras de negócio

- Toda tarefa deve possuir um criador cadastrado.
- Toda tarefa deve possuir pelo menos um participante.
- Os participantes devem existir no banco de dados.
- Participantes duplicados não são permitidos.
- O progresso deve estar entre 0% e 100%.
- `startDate` e `endDate` usam o formato `AAAA-MM-DD` nas requisições e respostas.
- `createdAt` e `updatedAt` incluem data e hora em UTC.
- A data de término deve ser igual ou posterior à data de início.
- O criador original da tarefa não pode ser alterado.
- O endereço de e-mail de cada usuário deve ser único.
- Os dados recebidos são validados antes da persistência.

### Status disponíveis

| Status | Descrição |
|---|---|
| To Do | A fazer |
| In Progress | Em andamento |
| Done | Concluído |

### Prioridades disponíveis

| Prioridade | Descrição |
|---|---|
| Low | Baixa |
| Medium | Média |
| High | Alta |

O status e o percentual de progresso podem ser atualizados
individualmente ou em uma mesma requisição.

## Arquitetura

A aplicação utiliza a arquitetura modular do NestJS,
com separação de responsabilidades entre os componentes.

| Componente | Responsabilidade |
|---|---|
| Controllers | Receber e direcionar requisições HTTP |
| Services | Implementar as regras de negócio |
| DTOs | Definir e validar os dados de entrada |
| Schemas | Definir a estrutura dos documentos do MongoDB |
| Modules | Organizar os componentes e suas dependências |

## Como executar o projeto

### Pré-requisitos

- Git
- Docker
- Docker Compose

### 1. Clonar o repositório

```bash
git clone https://github.com/leandrontj/project-manager-api.git
```

### 2. Acessar o diretório

```bash
cd project-manager-api
```

### 3. Executar a aplicação

```bash
docker compose up -d --build --wait
```

O Docker Compose iniciará automaticamente os serviços
da API NestJS e do MongoDB.

### 4. Verificar os serviços

```bash
docker compose ps
```

Os dois serviços deverão apresentar o estado `healthy`.

A aplicação estará disponível em:

http://localhost:3000

### 5. Encerrar a aplicação

```bash
docker compose down
```

Os registros permanecerão armazenados no volume do MongoDB.

## Execução em ambiente de desenvolvimento

Para executar a API diretamente no computador, utilize
Node.js 24 e npm.

Caso a API do Docker esteja em execução, libere a porta 3000.

```bash
docker compose stop api
```

Inicie o banco de dados.

```bash
docker compose up -d --wait mongodb
```

Instale as dependências.

```bash
npm ci
```

Crie o arquivo `.env` utilizando `.env.example` como modelo.

```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/project_manager
```

Inicie a aplicação.

```bash
npm run start:dev
```

O Docker Compose possui sua própria configuração de conexão
entre os serviços.

## Endpoints

### Aplicação

| Método | Endpoint | Descrição |
|---|---|---|
| GET | `/` | Consultar o estado da API |

### Usuários

| Método | Endpoint | Descrição |
|---|---|---|
| POST | `/users` | Cadastrar usuário |
| GET | `/users` | Listar usuários |
| GET | `/users/:id` | Consultar usuário |
| PATCH | `/users/:id` | Atualizar usuário |

### Tarefas

| Método | Endpoint | Descrição |
|---|---|---|
| POST | `/tasks` | Cadastrar tarefa |
| GET | `/tasks` | Listar tarefas |
| GET | `/tasks/:id` | Consultar tarefa |
| PATCH | `/tasks/:id` | Atualizar tarefa |
| PATCH | `/tasks/:id/status` | Alterar status |
| PATCH | `/tasks/:id/progress` | Atualizar progresso |
| PATCH | `/tasks/:id/participants` | Alterar participantes |
| DELETE | `/tasks/:id` | Excluir tarefa |

## Exemplos de requisições

As requisições com corpo devem utilizar o formato JSON.

### Cadastrar usuário

`POST /users`

```json
{
  "name": "Leandro Silva",
  "email": "leandro@example.com",
  "photoUrl": "https://example.com/avatar.jpg"
}
```

### Atualizar usuário

`PATCH /users/:id`

```json
{
  "name": "Leandro Santos"
}
```

### Criar tarefa

`POST /tasks`

Substitua os identificadores pelos IDs dos usuários
cadastrados anteriormente.

```json
{
  "title": "Desenvolver API",
  "description": "Implementar funcionalidades do Kanban",
  "status": "To Do",
  "priority": "High",
  "progress": 0,
  "createdBy": "ID_DO_USUARIO",
  "participants": [
    "ID_DO_USUARIO"
  ],
  "startDate": "2026-12-21",
  "endDate": "2026-12-30"
}
```

### Alterar status

`PATCH /tasks/:id/status`

```json
{
  "status": "In Progress"
}
```

### Atualizar progresso

`PATCH /tasks/:id/progress`

```json
{
  "progress": 75
}
```

### Atualizar participantes

`PATCH /tasks/:id/participants`

```json
{
  "participants": [
    "ID_DO_USUARIO_1",
    "ID_DO_USUARIO_2"
  ]
}
```

A atualização dos participantes substitui a lista anterior.

## Códigos de resposta HTTP

| Código | Significado |
|---|---|
| 200 | Requisição realizada com sucesso |
| 201 | Recurso criado |
| 204 | Recurso excluído |
| 400 | Dados inválidos |
| 404 | Recurso não encontrado |
| 409 | Conflito de dados |

## Testes automatizados

Para executar os testes, mantenha o MongoDB disponível,
as dependências locais instaladas e o arquivo `.env`
configurado.

### Testes unitários

```bash
npm test -- --runInBand
```

### Testes de integração

```bash
npm run test:e2e -- --runInBand
```

Os testes de integração do Kanban utilizam o banco
`project_manager_test`, com limpeza dos registros gerados
durante sua execução.

### Compilação

```bash
npm run build
```

### Análise estática de código

```bash
npm run lint
```

## Postman

O projeto disponibiliza uma coleção com 19 requisições
para verificar as funcionalidades da API.

[Importar coleção do Postman](docs/Project_Manager.postman_collection.json)

Com a aplicação em funcionamento, importe a coleção
e execute as requisições em ordem numérica.

A coleção armazena automaticamente os identificadores
utilizados nas requisições seguintes.

## Organização do projeto

| Diretório | Responsabilidade |
|---|---|
| `src/common` | Validações compartilhadas |
| `src/users` | Gerenciamento de usuários |
| `src/tasks` | Gerenciamento de tarefas |
| `test` | Testes de integração |
| `docs` | Documentação complementar |

## Considerações

A aplicação foi desenvolvida para execução local,
sem autenticação, conforme o escopo desta versão.

As portas dos serviços estão disponíveis apenas
na interface local do computador.

## Autor

**Leandro Silva**

[GitHub](https://github.com/leandrontj)