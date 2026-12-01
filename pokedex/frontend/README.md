# 🎮 Pokédex GameBoy 2D Edition — Frontend (Atividade 04)

> **Disciplina:** Desenvolvimento e Integração de Aplicações Web (DIAW)  
> **Stack Frontend:** React 19 + Vite + Vanilla CSS (Design Tokens & Pixel Art) + Web Audio API  
> **Integração:** API REST Spring Boot (`http://localhost:8080/api`) + MongoDB Atlas  
> **Documentação Geral (Full Stack):** Consulte o [README.md principal](../../README.md) na raiz do repositório.

---

## 📸 Visão Geral

Interface interativa da Pokédex no estilo **Nintendo GameBoy 2D**, evoluída da Atividade 03 para consumir integralmente os dados persistidos no **MongoDB Atlas** através da **API REST em Spring Boot**, deixando de depender de arquivos JSON estáticos locais.

A aplicação mantém toda a identidade visual retrô (4 temas visuais, sintetizador chiptune 8-bit em Web Audio API, carcaça interativa do GameBoy e Arena de Comparação de Batalha) e adiciona operações completas de **cadastro, edição e exclusão de Pokémon** e **gerenciamento de Treinadores e equipes** via API.

---

## 🚀 Como Executar

### 1. Subir Backend + Frontend juntos (recomendado)
Na raiz do repositório (`DIAW-Atividade04/`):
```bash
npm start
```

### 2. Executar apenas o Frontend
Certifique-se de que o backend Spring Boot esteja ativo em `http://localhost:8080` e execute dentro de `pokedex/frontend`:
```bash
npm install
npm run dev
```

Acesse `http://localhost:5173`.

### Variável de Ambiente (Opcional)
Para apontar o frontend para outra URL da API, copie `.env.example` para `.env.local`:
```env
VITE_API_URL=http://localhost:8080/api
```

### Comandos de Validação
```bash
npm run lint     # Verificação estática com oxlint
npm run build    # Bundle de produção com Vite
npm run preview  # Pré-visualização local do build
```

---

## 🧩 Funcionalidades Integradas à API REST

- **Listagem e Detalhes (`GET /api/pokemons`, `GET /api/pokemons/{id}`):** cards com todos os atributos base (HP, ATK, DEF, SP. ATK, SP. DEF, SPD), modal de detalhes com barras animadas, BST, navegação por teclado (`←`, `→`, `ESC`) e grito procedural 8-bit.
- **Pesquisa e Filtro na API (`GET /api/pokemons/search`, `GET /api/pokemons/type/{type}`, `GET /api/types`):** busca por nome com *debounce* e filtro dinâmico por tipo consultando diretamente o Spring Boot.
- **CRUD de Pokémon (`POST`, `PUT`, `DELETE /api/pokemons`):**
  - Botão **`+ NOVO POKÉMON`** no cabeçalho abrindo o modal `PokemonFormModal`.
  - Botões de **Editar** e **Excluir** (com confirmação retrô inline) nos cards e no modal de detalhes.
  - Fallback SVG retrô (Pokébola) para Pokémon customizados sem sprite na PokeAPI.
- **Gestão de Treinadores e Equipes (`GET`, `POST`, `PUT`, `DELETE /api/trainers`):**
  - Cadastro de novos treinadores (`+ NOVO TREINADOR`), edição de nome e insígnias, exclusão e adição/remoção de Pokémon nas equipes.
- **Extras da Interface GameBoy 2D:**
  - Favoritos persistidos em `localStorage`, ordenação por ID/Nome/Atributos/BST, sorteador aleatório, Arena de Batalha com confetes (`canvas-confetti`), alternador de sprites (`HD Art`, `GameBoy`, `Sprite`), 4 temas retrô (`Kanto Red`, `GameBoy DMG`, `Atomic Purple`, `Dark Matrix`), áudio 8-bit e modo Carcaça GameBoy.

---

## 📁 Estrutura do Frontend

```text
pokedex/frontend/
├── .env.example
├── index.html
├── package.json
├── vite.config.js
├── public/
│   └── favicon.svg
└── src/
    ├── services/
    │   └── api.js                  # Cliente HTTP REST integrado ao Spring Boot
    ├── components/
    │   ├── GameBoyShell.jsx/.css   # Carcaça portátil interativa
    │   ├── Header.jsx/.css         # Cabeçalho, abas, temas, áudio e + NOVO POKÉMON
    │   ├── PokemonCard.jsx/.css    # Card com atributos e ações rápidas
    │   ├── PokemonComparison.jsx/.css # Arena de comparação de batalha
    │   ├── PokemonDetailsModal.jsx/.css # Ficha detalhada + editar/excluir inline
    │   ├── PokemonFormModal.jsx/.css    # Modal de cadastro e edição de Pokémon
    │   ├── PokemonList.jsx/.css    # Grid responsivo e estado vazio
    │   ├── SearchBar.jsx/.css      # Busca por nome ou ID
    │   ├── SortControl.jsx/.css    # Ordenação, favoritos e estilo de sprite
    │   ├── TrainersView.jsx/.css   # Catálogo e gestão de treinadores/equipes
    │   └── TypeFilter.jsx/.css     # Filtro por tipo elemental
    ├── utils/
    │   ├── pokemonHelpers.js       # Cores de tipos, sprites e cálculo de BST
    │   └── soundEffects.js         # Sintetizador 8-bit Web Audio API
    ├── App.jsx / App.css
    ├── index.css
    └── main.jsx
```
