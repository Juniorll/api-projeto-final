# API Help Desk · gabarito do encontro 5

Help Desk com rotas da tabela de apoio, chamados com a categoria junto (`include`), validação de dados e erros padronizados.
O schema do banco é o mesmo do encontro 4.

## Como rodar

```bash
npm install
cp .env.example .env          # coloque o DATABASE_URL do Neon
npx prisma generate
npx prisma migrate dev --name criar-tabelas
npm run seed
npm run dev
```

## Rotas

| Método | Rota | Status |
|---|---|---|
| GET | /health | 200 |
| GET | /api/categorias | 200 |
| POST | /api/categorias | 201, 400, 409 |
| GET | /api/chamados | 200 |
| GET | /api/chamados/:id | 200, 400, 404 |
| POST | /api/chamados | 201, 400 |
| PUT | /api/chamados/:id | 200, 400, 404 |
| DELETE | /api/chamados/:id | 204, 400, 404 |
| PATCH | /api/chamados/:id/status | 200, 400, 404 (extensão opcional) |

## Formato dos erros

Todo erro responde `{ "erro": "mensagem" }`. Erros de dados (400) trazem também `"detalhes": [ ... ]`.

| Situação | Status |
|---|---|
| dados inválidos, JSON mal escrito, id não numérico | 400 |
| id ou rota inexistente | 404 |
| valor repetido em campo único | 409 |
| falha inesperada | 500 |

## Estrutura

```
src/
  erros.js                       classe ErroApi
  app.js                         rotas, 404 e middleware de erros
  validacao/chamadoValidacao.js  regras de cada campo e lerId
  controllers/                   chamados e categorias
  routes/                        chamados e categorias
  lib/prisma.js                  conexão com o banco
prisma/                          schema e seed (iguais ao encontro 4)
postman/                         coleção com as pastas Categorias e Chamados (18 testes)
```
