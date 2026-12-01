# 🎮 Pokédex GameBoy 2D Edition — Atividade 04 (DIAW)

> **Disciplina:** Desenvolvimento e Integração de Aplicações Web (DIAW)  
> **Stack Full Stack:** React 19 + Vite • Spring Boot 4.2 (Java 25) • MongoDB Atlas  
> **Tema Visual:** Console Portátil Nintendo GameBoy & RPG Retrô 2D

Aplicação **Full Stack** que evolui a Pokédex GameBoy 2D da Atividade 03 para uma arquitetura cliente-servidor completa, substituindo o JSON estático por uma **API REST em Spring Boot** persistida no **MongoDB Atlas**, com carga automática dos dados originais a partir do `Script_Pokedex.sql`, CRUD completo de Pokémon, buscas e filtros dinâmicos na API e gerenciamento completo de Treinadores e equipes.

---

## 🏗️ Arquitetura Full Stack

```text
Script_Pokedex.sql (151 Pokémon, 18 Tipos, 12 Treinadores)
        │
        ▼  [Carga automática idempotente via DatabaseSeeder / SqlScriptParser]
MongoDB Atlas (Coleções: pokemons, types, trainers)
        │
        ▼  [Spring Data MongoDB + REST Controllers + Validação + CORS]
Backend Spring Boot REST API (http://localhost:8080/api)
        │
        ▼  [Fetch API via src/services/api.js + Debounce + Toast/Feedback]
Frontend React + Vite GameBoy 2D (http://localhost:5173)
```

---

## 📁 Estrutura do Repositório

```text
DIAW-Atividade04/
├── Script_Pokedex.sql                  # Script SQL original usado como fonte da carga inicial
├── package.json                        # Atalho npm start / npm run dev para subir tudo junto
├── start-dev.mjs                       # Script unificado que inicia Backend + Frontend simultaneamente
├── README.md                           # Documentação principal da Atividade 04
├── .gitignore                          # Garante que arquivos .env com credenciais não sejam versionados
└── pokedex/
    ├── backend/                        # API REST Spring Boot + Spring Data MongoDB
    │   ├── .env.example                # Modelo das variáveis de ambiente do MongoDB Atlas
    │   ├── pom.xml                     # Dependências Maven (Spring Web, Data MongoDB, Validation)
    │   ├── mvnw / mvnw.cmd             # Maven Wrapper
    │   └── src/
    │       ├── main/java/com/backend/
    │       │   ├── config/             # CorsConfig, ApiExceptionHandler, SqlScriptParser, DatabaseSeeder
    │       │   ├── controller/         # PokemonController, PokemonTypeController, TrainerController
    │       │   ├── model/              # Pokemon, PokemonType, Trainer (@Document)
    │       │   ├── repository/         # Repositórios MongoRepository
    │       │   └── service/            # Regras de negócio, validações e integridade referencial
    │       └── test/java/com/backend/  # Testes unitários do parser SQL e da aplicação
    └── frontend/                       # Aplicação React + Vite (GameBoy 2D)
        ├── .env.example                # Modelo da URL da API (VITE_API_URL)
        ├── README.md                   # Documentação detalhada da interface GameBoy 2D
        └── src/
            ├── services/api.js         # Cliente HTTP REST integrado ao Spring Boot
            ├── components/             # PokemonFormModal, PokemonDetailsModal, TrainersView, Header, etc.
            └── utils/                  # Helpers de tipos/sprites e sintetizador chiptune 8-bit
```

---

## ☁️ Configuração do MongoDB Atlas e Variáveis de Ambiente

> **Importante (Segurança):** Credenciais e Connection Strings **nunca** devem ser versionadas no GitHub. Os arquivos `.env` estão protegidos no `.gitignore`.

### 1. Backend (`pokedex/backend/.env`)
1. Crie (ou utilize) um cluster no [MongoDB Atlas](https://www.mongodb.com/atlas) e libere o acesso de rede (*Network Access*) para seu IP.
2. Copie o arquivo de exemplo:
   ```bash
   cp pokedex/backend/.env.example pokedex/backend/.env
   ```
   *(No Windows PowerShell: `Copy-Item pokedex/backend/.env.example pokedex/backend/.env`)*
3. Preencha `pokedex/backend/.env` com sua Connection String real:
   ```env
   MONGODB_URI=mongodb+srv://<db_username>:<db_password>@<seu-cluster>.mongodb.net/pokedex?retryWrites=true&w=majority
   MONGODB_DATABASE=pokedex
   PORT=8080
   ```

### 2. Frontend (`pokedex/frontend/.env.local`) — Opcional
Por padrão, o frontend aponta para `http://localhost:8080/api`. Caso deseje customizar a URL da API, copie o exemplo:
```bash
cp pokedex/frontend/.env.example pokedex/frontend/.env.local
```
```env
VITE_API_URL=http://localhost:8080/api
```

---

## 🌱 Carga Automática de Dados (`Script_Pokedex.sql` → MongoDB)

Na inicialização do backend, o componente `DatabaseSeeder` verifica automaticamente se as coleções `types`, `pokemons` e `trainers` estão vazias no MongoDB Atlas:
- Se estiverem vazias, o `SqlScriptParser` lê o arquivo `Script_Pokedex.sql` e popula automaticamente:
  - **18 tipos** na coleção `types`
  - **151 Pokémon de Kanto** (com atributos base e lista de tipos) na coleção `pokemons`
  - **12 treinadores/líderes de ginásio** (com insígnias e vínculos `pokemonIds`) na coleção `trainers`
- Caso os dados já existam no banco, a carga é ignorada de forma **idempotente**, preservando quaisquer cadastros, edições ou exclusões realizadas pelo usuário.

### Modelo de Documentos no MongoDB

**Coleção `pokemons`:**
```json
{
  "_id": 25,
  "name": "Pikachu",
  "hp": 35,
  "attack": 55,
  "defense": 40,
  "specialAttack": 50,
  "specialDefense": 50,
  "speed": 90,
  "types": ["Electric"]
}
```

**Coleção `types`:**
```json
{ "_id": 5, "name": "Electric" }
```

**Coleção `trainers`:**
```json
{
  "_id": 1,
  "name": "Ash",
  "badges": 9,
  "pokemonIds": [25, 3, 6, 9, 131, 143]
}
```

---

## 🔌 Endpoints da API REST

URL Base padrão: `http://localhost:8080/api`

### Pokémon (`/api/pokemons`)
| Método | Endpoint | Descrição | Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/pokemons` | Lista todos os Pokémon (aceita filtros opcionais `?name=...&type=...`) | `200 OK` |
| `GET` | `/api/pokemons/{id}` | Busca um Pokémon pelo ID da Pokédex | `200 OK` / `404` |
| `GET` | `/api/pokemons/type/{type}` | Filtra Pokémon por tipo (ex: `Electric`, `Fire`, `Water`) | `200 OK` |
| `GET` | `/api/pokemons/search?name={name}` | Pesquisa Pokémon por nome (case-insensitive) | `200 OK` |
| `POST` | `/api/pokemons` | Cadastra um novo Pokémon (gera `id` automático se omitido) | `201 Created` |
| `PUT` | `/api/pokemons/{id}` | Atualiza os dados e atributos de um Pokémon existente | `200 OK` / `404` |
| `DELETE` | `/api/pokemons/{id}` | Exclui um Pokémon e remove referências dele nas equipes de treinadores | `204 No Content` |

**Exemplo de payload (`POST /api/pokemons`):**
```json
{
  "name": "Chikorita",
  "hp": 45,
  "attack": 49,
  "defense": 65,
  "specialAttack": 49,
  "specialDefense": 65,
  "speed": 45,
  "types": ["Grass"]
}
```

### Tipos (`/api/types`)
| Método | Endpoint | Descrição | Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/types` | Lista todos os tipos de Pokémon cadastrados | `200 OK` |

### Treinadores (`/api/trainers`) — Desafio Opcional
| Método | Endpoint | Descrição | Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/trainers` | Lista todos os treinadores e suas equipes (`pokemonIds`) | `200 OK` |
| `GET` | `/api/trainers/{id}` | Busca um treinador pelo ID | `200 OK` / `404` |
| `GET` | `/api/trainers/{id}/pokemons` | Lista os Pokémon completos da equipe de um treinador | `200 OK` |
| `GET` | `/api/trainers/pokemon/{pokemonId}` | Lista os treinadores que possuem determinado Pokémon | `200 OK` |
| `POST` | `/api/trainers` | Cadastra um novo treinador | `201 Created` |
| `PUT` | `/api/trainers/{id}` | Atualiza nome, insígnias e equipe de um treinador | `200 OK` / `404` |
| `DELETE` | `/api/trainers/{id}` | Remove um treinador | `204 No Content` |
| `POST` | `/api/trainers/{id}/pokemons/{pokemonId}` | Adiciona um Pokémon à equipe do treinador | `200 OK` |
| `DELETE` | `/api/trainers/{id}/pokemons/{pokemonId}` | Remove um Pokémon da equipe do treinador | `200 OK` |

---

## 🚀 Como Executar o Projeto (Passo a Passo)

### Pré-requisitos
- **Java 25** (ou compatível com o `pom.xml` do projeto)
- **Node.js 18+** e **npm**
- Conta no **MongoDB Atlas** configurada em `pokedex/backend/.env`

### ⚡ Execução Rápida (Backend + Frontend em 1 comando)
Na raiz do repositório, execute:
```bash
npm start
```
*(Ou `node start-dev.mjs`)*

O script sobe simultaneamente o **Backend Spring Boot** (`http://localhost:8080`) e o **Frontend React + Vite** (`http://localhost:5173`), instala `node_modules` automaticamente se necessário e encerra ambos os processos com segurança ao pressionar `Ctrl+C`.

---

### Execução Manual (em terminais separados)

#### 1. Executar o Backend (Spring Boot)
```bash
cd pokedex/backend

# Linux / macOS
./mvnw spring-boot:run

# Windows (PowerShell / CMD)
.\mvnw.cmd spring-boot:run
```
A API iniciará em `http://localhost:8080`. Na primeira execução com o banco vazio, o `Script_Pokedex.sql` será importado automaticamente para o MongoDB Atlas.

#### 2. Executar o Frontend (React + Vite)
Em outro terminal:
```bash
cd pokedex/frontend

# Instalar dependências
npm install

# Rodar servidor de desenvolvimento
npm run dev
```
Abra o navegador em `http://localhost:5173`.

---

### Testes, Lint e Build
```bash
# Testes do backend (Spring Boot + Parser SQL)
cd pokedex/backend
.\mvnw.cmd test

# Lint e build de produção do frontend
cd pokedex/frontend
npm run lint
npm run build
```

---

## ✅ Requisitos e Desafios Implementados

### Requisitos Obrigatórios
- [x] **Backend Spring Boot + MongoDB Atlas** configurado com variáveis de ambiente (`.env` fora do Git).
- [x] **Carga automática do `Script_Pokedex.sql`** para coleções MongoDB (`pokemons`, `types`, `trainers`).
- [x] **API REST completa de Pokémon**: listagem, busca por ID, busca por nome, filtro por tipo, criação (`POST`), edição (`PUT`) e exclusão (`DELETE`).
- [x] **Integração total do Frontend React**: remoção do JSON estático (`pokedex-data.json`) e consumo da API REST via `src/services/api.js`.
- [x] **Interface CRUD de Pokémon**: modal retrô GameBoy para cadastro (`+ NOVO POKÉMON`) e edição de atributos/tipos com prévia de BST, além de exclusão com confirmação retrô inline nos detalhes e cards.
- [x] **Feedback visual e tratamento de erros**: indicador de carregamento, banner de erro de conexão com botão *"TENTAR NOVAMENTE"*, notificações toast retrô e fallback SVG para Pokémon customizados sem sprite na PokeAPI.
- [x] **CORS configurado** para integração transparente entre `localhost:5173` e `localhost:8080`.

### Desafios Opcionais Implementados
- [x] **Busca por nome e filtro por tipo executados dinamicamente na API Spring Boot** (com *debounce* na barra de pesquisa e cancelamento via `AbortController`).
- [x] **Persistência e gerenciamento completo de Treinadores via API**: cadastro de novos treinadores (`+ NOVO TREINADOR`), edição de nome e insígnias, exclusão com confirmação inline, além de adicionar e remover Pokémon das equipes com atualização imediata na aba *Treinadores* e nos *Treinadores Relacionados* do modal de detalhes.

---

## 📖 Documentação da Interface GameBoy 2D

Para detalhes sobre os 4 temas visuais (`Kanto Red`, `GameBoy DMG`, `Atomic Purple`, `Dark Matrix`), o chassi interativo do console, a Arena de Batalha e o sintetizador chiptune 8-bit em Web Audio API, consulte também [pokedex/frontend/README.md](pokedex/frontend/README.md).
