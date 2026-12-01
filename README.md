# API · Help Desk Corporativo

Sistema de chamados de suporte de TI para empresas: quem tem um problema abre um chamado, um técnico assume, os dois conversam até resolver.

Projeto final do Curso Técnico em Desenvolvimento de Sistemas · SENAI.

**API publicada:** https://api-projeto-final-hqnj.onrender.com

## Tecnologias

Node.js 24 · Express 5 · PostgreSQL (Neon) · Prisma 7 · bcryptjs · JSON Web Token · Render

## Banco de dados

| Tabela | Campos |
|---|---|
| usuarios | id, nome, email (único), senhaHash, perfil (solicitante, tecnico ou admin), criadoEm |
| categorias | id, nome (único) |
| chamados | id, titulo, descricao, prioridade, status, categoriaId, criadoEm, criadoPorId, tecnicoId |
| comentarios | id, texto, chamadoId, autorId, criadoEm |

Cada item de `categorias` tem vários `chamados` (1:N por `categoriaId`). Cada chamado tem vários `comentarios` (1:N por `chamadoId`) quem abriu (`criadoPorId`) e o técnico responsável (`tecnicoId`), os dois em `usuarios`.

## Rotas

| Método | Rota | Login | Status |
|---|---|---|---|
| POST | /api/auth/cadastro | não | 201, 400, 409 |
| POST | /api/auth/login | não | 200, 400, 401 |
| GET | /api/auth/me | sim | 200, 401 |
| GET | /api/categorias | não | 200 |
| GET | /api/categorias/:id | sim | 200, 400, 401, 404 |
| POST | /api/categorias | admin | 201, 400, 401, 403, 409 |
| GET | /api/chamados?status=&categoriaId=&tecnicoId=&pagina=&limite= | sim | 200, 401 |
| GET | /api/chamados/:id | sim | 200, 400, 401, 403, 404 |
| POST | /api/chamados | sim | 201, 400, 401 |
| PUT | /api/chamados/:id | dono | 200, 400, 401, 403, 404 |
| DELETE | /api/chamados/:id | dono | 204, 400, 401, 403, 404 |
| PATCH | /api/chamados/:id/status | técnico, admin | 200, 400, 401, 403, 404 |
| PATCH | /api/chamados/:id/assumir | técnico, admin | 200, 401, 403, 404, 409 |
| GET | /api/chamados/:id/comentarios | sim | 200, 401, 403, 404 |
| POST | /api/chamados/:id/comentarios | sim | 201, 400, 401, 403, 404, 409 |
| GET | /api/usuarios | admin | 200, 401, 403 |
| PATCH | /api/usuarios/:id/perfil | admin | 200, 400, 401, 403, 404, 409 |

Rotas com login exigem o cabeçalho `Authorization: Bearer <token>`, com o token devolvido pelo login.

Exemplo de cadastro (`POST /api/chamados`):

```json
{
  "titulo": "Teclado sem resposta",
  "descricao": "Teclado da recepção não digita.",
  "prioridade": "media",
  "categoriaId": 1
}
```

## Melhorias desta versão (3.0)

A versão básica, do encontro 6, continua no ramo [`versao-basica`](https://github.com/Juniorll/api-projeto-final/tree/versao-basica). As letras seguem a página "Ir além" do material.

| | Melhoria | O que mudou |
|---|---|---|
| A | Filtros e paginação | `?status=`, `?categoriaId=`, `?pagina=` e `?limite=` na lista; total no cabeçalho `X-Total-Count` |
| B | Comentários | tabela `comentarios`; chamado fechado não recebe comentário (409) |
| C | Dono do registro | só quem cadastrou altera ou exclui (403) |
| E | Perfis | `perfil` no usuário e no token; só `admin` cadastra categoria (403) |
| F | Contagem | a lista de categorias traz `_count.chamados` |
| G | Categoria com chamados | `GET /api/categorias/:id` |
| N | Três perfis | **solicitante** abre chamados e vê só os seus; **técnico** vê todos, assume (`/assumir`), muda o status e comenta; **admin** faz tudo, cadastra categorias e muda o perfil dos usuários (`/api/usuarios`) |

Toda conta nova é solicitante. O primeiro administrador sai pelo próprio aplicativo: no Render, crie a variável `ADMIN_EMAIL` com o seu e-mail. A conta com esse e-mail vira admin ao se cadastrar, ou no próximo login se já existir. A partir daí, o administrador muda o perfil dos outros na página Usuários do front (rota `PATCH /api/usuarios/:id/perfil`).

No Render, o `npm start` roda `prisma migrate deploy` antes de ligar o servidor: as migrações novas são aplicadas no banco sozinhas a cada deploy.

## Formato dos erros

Todo erro responde `{ "erro": "mensagem" }`. Erros de dados (400) trazem também `"detalhes": [ ... ]`.
400 dados inválidos · 401 sem login ou token inválido · 403 sem permissão · 404 não encontrado · 409 valor repetido ou regra do negócio.

## Como rodar no computador ou no codespace

```bash
npm install
cp .env.example .env        # preencha DATABASE_URL, JWT_SECRET e, se quiser, ADMIN_EMAIL
npx prisma generate
npx prisma migrate dev
npm run seed
npm run dev
```

## Testes

Coleção do Postman em `postman/`: importe, troque `baseUrl` e rode a coleção inteira (o login guarda o token sozinho).
