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
| PATCH | /api/auth/senha | sim | 200, 400, 401, 429 |
| POST | /api/auth/sair-de-todos | sim | 204, 401 |
| GET | /api/auth/meus-dados | sim | 200, 401 |
| DELETE | /api/auth/conta | sim | 204, 400, 401, 409, 429 |
| GET | /api/categorias | não | 200 |
| GET | /api/categorias/:id | sim | 200, 400, 401, 404 |
| POST | /api/categorias | admin | 201, 400, 401, 403, 409 |
| GET | /api/chamados?busca=&status=&categoriaId=&tecnicoId=&pagina=&limite= | sim | 200, 401 |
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
| PATCH | /api/usuarios/:id/senha | admin | 204, 400, 401, 403, 404, 409 |
| GET | /api/chamados/:id/historico | sim | 200, 401, 403, 404 |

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

## Versões

| Ramo | Versão |
|---|---|
| [`versao-basica`](https://github.com/Juniorll/api-projeto-final/tree/versao-basica) | 1.0 · a do encontro 6: CRUD, login e CORS |
| [`versao-melhorias`](https://github.com/Juniorll/api-projeto-final/tree/versao-melhorias) | 3.0 · melhorias A a N, com os três perfis |
| `main` | 4.0 · pronta para produção: melhorias O a V, abaixo |

## Melhorias

As letras seguem a página "Ir além" do material.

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

### Rumo à produção (4.0)

| | Melhoria | O que mudou |
|---|---|---|
| O | Proteções básicas | `helmet` (cabeçalhos de segurança), CORS só para `FRONT_URLS`, corpo até 20 KB (413) e tamanho máximo dos textos |
| P | Limite de tentativas | 10 senhas erradas em 15 minutos bloqueiam aquele e-mail naquele endereço (429), sem afetar os colegas da mesma rede; 100 cadastros por hora por endereço |
| Q | Senha | trocar a própria (`/api/auth/senha`); o admin define uma provisória (`/api/usuarios/:id/senha`) |
| R | Sair de todos os aparelhos | `versaoToken` no usuário: trocar a senha ou `sair-de-todos` invalida os tokens antigos. O perfil passa a vir do banco a cada requisição |
| S | Busca | `?busca=` procura no título e na descrição |
| T | Histórico | tabela `historico`: quem mudou o status ou assumiu, e quando, gravado numa transação |
| U | Minha conta (LGPD) | baixar os próprios dados e excluir a conta (os chamados ficam, anônimos) |
| V | Monitoramento | uma linha de log por requisição (aba Logs do Render) e `/health` que confere o banco (503 sem banco) |

### Variáveis de ambiente

| Variável | Obrigatória | Para quê |
|---|---|---|
| `DATABASE_URL` | sim | endereço do Neon |
| `JWT_SECRET` | sim | assina os tokens |
| `ADMIN_EMAIL` | não | a conta com esse e-mail é sempre admin |
| `FRONT_URLS` | não | endereços do front, separados por vírgula; sem ela, qualquer site pode chamar a API |

## Formato dos erros

Todo erro responde `{ "erro": "mensagem" }`. Erros de dados (400) trazem também `"detalhes": [ ... ]`.
400 dados inválidos · 401 sem login ou token inválido · 403 sem permissão · 404 não encontrado · 409 valor repetido ou regra do negócio · 413 dados grandes demais · 429 tentativas demais.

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
