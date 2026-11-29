# 🏛️ PI II — Sistema de Acervos (Museu da Música)

Sistema de gerenciamento de entrada e saída de acervos do **Museu da Música** — controle de exposições itinerantes, com registro de destino, responsáveis, itens transportados e laudos de conservação na saída e no retorno.

## 🔗 Links da entrega

* **Repositório:** https://github.com/FATEC-Grupo-3/Museu-musica
* **GitHub Pages (dev):** https://fatec-grupo-3.github.io/Museu-musica/
* **Project (Kanban):** https://github.com/orgs/FATEC-Grupo-3/projects/5
* **Pull Requests:** https://github.com/FATEC-Grupo-3/Museu-musica/pulls

## 👥 Grupo 3 — Integrantes

| Integrante | GitHub |
|---|---|
| Bruno Mattos | [@Bcramattos](https://github.com/Bcramattos) |
| Heitor Costa | [@Heiitor77](https://github.com/Heiitor77) |
| Gabriel Bello | [@bellogabriel373-hash](https://github.com/bellogabriel373-hash) |
| Tiago Moreira | [@Tiago19ms](https://github.com/Tiago19ms) |

## 🛠️ Tecnologias

* **Frontend:** Angular 21 (standalone) + TypeScript + Bootstrap
* **Backend/API:** Node.js + Express 5 + mysql2
* **Banco de Dados:** MySQL 8 (12 tabelas)
* **Modelagem:** MER/DER, Caso de Uso, Classes, Sequência, Atividade

## 📦 Estrutura do projeto

```
├── src/                    # Frontend Angular (7 telas)
│   └── app/
│       ├── login-component/
│       ├── dashboard-component/
│       ├── acervo-component/
│       ├── cadastros-component/
│       ├── exposicoes-component/
│       ├── movimentacoes-component/
│       └── responsaveis-component/
├── src/database/           # DDL MySQL (tables.sql)
├── src/controllers|repositories|routes|validators/  # API REST (10 CRUDs)
├── sql/                    # consultas, constraints, seed da demo
└── docs/                   # dicionário de dados
```

## 🚀 Como rodar

### 1. Banco de dados (MySQL)

```bash
mysql -u root -p -e "CREATE DATABASE db_rest"
mysql -u root -p db_rest < src/database/tables.sql
mysql -u root -p db_rest < sql/constraints.sql
mysql -u root -p db_rest < sql/seed_demo.sql   # dados de demonstração
```

### 2. API REST (backend)

```bash
npm install
cp .env.example .env   # ajuste DB_HOST/USER/PASSWORD/NAME
node src/server.js     # API em http://localhost:3010
```

### 3. Frontend (Angular)

```bash
npm install
npx ng serve --proxy-config proxy.conf.json   # app em http://localhost:4200
```

O proxy encaminha `/api/*` ao backend na porta 3010.

## 🧪 Entidades principais

**Museu · Sala · Usuário · Instituição · Contato da Instituição · Destino · Responsável · Categoria · Item do Acervo · Localização do Item · Atividade (exposição itinerante) · Atividade Item (laudos)**

Fluxo central: **categoria → item → destino → atividade → vinculação do item com laudo de saída → retorno com laudo de retorno** (transações com commit/rollback e integridade referencial).

## 📋 Funcionalidades

- Cadastro e gestão do acervo (categorias, itens, estado de conservação)
- Cadastro de destinos, instituições e responsáveis
- Abertura de exposições itinerantes (data de saída e previsão de retorno)
- Vinculação de itens à exposição com laudo de conservação na saída
- Registro do retorno real com laudo de conservação por item
- Histórico completo de saídas/retornos por item
- Consultas: itens fora do museu, exposições atrasadas, comparação de laudos

## 📚 Documentação

* **Enunciado do projeto:** PI II - 2sem 2026.docx
* **Dicionário de dados:** docs/dicionario_de_dados.md
* **Consultas E4:** sql/consultas.sql
* **Constraints E5:** sql/constraints.sql
* **Seed da demo:** sql/seed_demo.sql

---

*Disciplinas: Banco de Dados I + Projeto Integrador II — FATEC Itu — 2º semestre 2026*
