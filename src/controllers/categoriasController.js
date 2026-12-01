// Controller de categorias (tabela de apoio): listar (com contagem), buscar uma e cadastrar.
import { prisma } from '../lib/prisma.js';
import { ErroApi } from '../erros.js';
import { lerId } from '../validacao/chamadoValidacao.js';
import { ehEquipe } from '../permissoes.js';

// melhoria F: quantos chamados em cada categoria
// GET /api/categorias: cada categoria com a quantidade de chamados
export async function listar(req, res) {
  const categorias = await prisma.categoria.findMany({
    orderBy: { nome: 'asc' },
    include: { _count: { select: { chamados: true } } },
  });
  res.json(categorias);
}

// melhoria G
// GET /api/categorias/:id: a categoria com todos os seus chamados
export async function buscarPorId(req, res) {
  const categoria = await prisma.categoria.findUnique({
    where: { id: lerId(req.params.id) },
    include: {
      chamados: {
        // melhoria N: o solicitante só vê os chamados que ele abriu
        where: ehEquipe(req.usuario) ? {} : { criadoPorId: req.usuario.id },
        orderBy: { id: 'asc' },
      },
    },
  });
  if (!categoria) {
    throw new ErroApi(404, 'Categoria não encontrada');
  }
  res.json(categoria);
}

// POST /api/categorias
export async function criar(req, res) {
  const { nome } = req.body ?? {};
  if (typeof nome !== 'string' || nome.trim() === '') {
    throw new ErroApi(400, 'Dados inválidos', ['nome é obrigatório e precisa ser um texto']);
  }
  if (nome.length > 60) {
    throw new ErroApi(400, 'Dados inválidos', ['nome pode ter no máximo 60 caracteres']); // melhoria O
  }
  // nome repetido: o banco recusa (@unique) e o app.js responde 409
  const nova = await prisma.categoria.create({ data: { nome: nome.trim() } });
  res.status(201).json(nova);
}
