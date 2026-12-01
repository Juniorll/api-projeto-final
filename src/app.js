// app.js: monta a aplicação Express (middlewares e rotas).
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { prisma } from './lib/prisma.js';
import { registrar } from './middlewares/registrar.js';
import authRoutes from './routes/authRoutes.js';
import categoriasRoutes from './routes/categoriasRoutes.js';
import chamadosRoutes from './routes/chamadosRoutes.js';
import comentariosRoutes from './routes/comentariosRoutes.js';
import usuariosRoutes from './routes/usuariosRoutes.js';
import { ErroApi } from './erros.js';

const app = express();

// melhoria O: no Render existe um proxy na frente da API; isto faz o req.ip ser o do usuário
app.set('trust proxy', 1);
// melhoria O: cabeçalhos de segurança (o navegador passa a aplicar várias proteções)
app.use(helmet());
// melhoria O: só os endereços da variável FRONT_URLS podem chamar a API pelo navegador.
// Sem a variável, libera todos (útil no começo do projeto).
const origens = (process.env.FRONT_URLS ?? '').split(',').map((url) => url.trim()).filter(Boolean);
app.use(cors({ origin: origens.length > 0 ? origens : true, exposedHeaders: ['X-Total-Count'] }));
// melhoria O: recebe JSON no corpo, mas no máximo 20 KB por requisição
app.use(express.json({ limit: '20kb' }));
// melhoria V: uma linha de log por requisição
app.use(registrar);

// melhoria V: /health confere também o banco. 503 = a API está no ar, mas sem banco.
app.get('/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', banco: 'ok', horario: new Date().toISOString() });
  } catch {
    res.status(503).json({ status: 'erro', banco: 'fora do ar', horario: new Date().toISOString() });
  }
});

app.get('/', (req, res) => {
  res.json({
    nome: 'API Help Desk Corporativo',
    versao: '4.0.0',
    rotas: [
      'POST /api/auth/cadastro',
      'POST /api/auth/login',
      'GET /api/auth/me',
      'PATCH /api/auth/senha',
      'POST /api/auth/sair-de-todos',
      'GET /api/auth/meus-dados',
      'DELETE /api/auth/conta',
      'GET /api/categorias',
      'GET /api/categorias/:id',
      'POST /api/categorias (admin)',
      'GET /api/chamados?busca=&status=&categoriaId=&tecnicoId=&pagina=&limite=',
      'GET /api/chamados/:id',
      'POST /api/chamados',
      'PUT /api/chamados/:id',
      'DELETE /api/chamados/:id',
      'PATCH /api/chamados/:id/status (tecnico, admin)',
      'PATCH /api/chamados/:id/assumir (tecnico, admin)',
      'GET /api/usuarios (admin)',
      'PATCH /api/usuarios/:id/perfil (admin)',
      'PATCH /api/usuarios/:id/senha (admin)',
      'GET /api/chamados/:id/historico',
      'GET /api/chamados/:id/comentarios',
      'POST /api/chamados/:id/comentarios',
    ],
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/categorias', categoriasRoutes);
app.use('/api/usuarios', usuariosRoutes); // melhoria N
app.use('/api/chamados/:id/comentarios', comentariosRoutes); // melhoria B
app.use('/api/chamados', chamadosRoutes);

// Rota que não existe: 404 no mesmo formato dos outros erros
app.use((req, res) => {
  res.status(404).json({ erro: `Rota ${req.method} ${req.path} não existe` });
});

// Tratamento de erros: sempre o último app.use. Todo erro sai no mesmo formato.
app.use((erro, req, res, next) => {
  // erros que nós mesmos lançamos com throw new ErroApi(...)
  if (erro instanceof ErroApi) {
    return res.status(erro.status).json({ erro: erro.message, detalhes: erro.detalhes });
  }
  // JSON mal escrito no corpo da requisição
  if (erro.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'JSON inválido no corpo da requisição' });
  }
  // melhoria O: corpo maior que o limite do express.json
  if (erro.type === 'entity.too.large') {
    return res.status(413).json({ erro: 'Dados grandes demais' });
  }
  // Prisma: valor repetido num campo único (@unique)
  if (erro.code === 'P2002') {
    return res.status(409).json({ erro: 'Já existe um registro com esse valor' });
  }
  console.error(erro);
  res.status(500).json({ erro: 'Erro interno no servidor' });
});

export default app;
