// Controller de chamados: agora com validação, erros padronizados e a categoria junto.
import { prisma } from '../lib/prisma.js';
import { ErroApi } from '../erros.js';
import { validarChamado, lerId } from '../validacao/chamadoValidacao.js';

// traz os dados da categoria junto com cada item
const incluir = { categoria: true };

async function buscarOuFalhar(id) {
  const chamado = await prisma.chamado.findUnique({ where: { id }, include: incluir });
  if (!chamado) {
    throw new ErroApi(404, 'Chamado não encontrado');
  }
  return chamado;
}

async function conferirCategoria(categoriaId) {
  if (categoriaId === undefined) return;
  const categoria = await prisma.categoria.findUnique({ where: { id: categoriaId } });
  if (!categoria) {
    throw new ErroApi(400, 'Dados inválidos', ['categoriaId não existe']);
  }
}

// GET /api/chamados
export async function listar(req, res) {
  const chamados = await prisma.chamado.findMany({ include: incluir, orderBy: { id: 'asc' } });
  res.json(chamados);
}

// GET /api/chamados/:id
export async function buscarPorId(req, res) {
  const chamado = await buscarOuFalhar(lerId(req.params.id));
  res.json(chamado);
}

// POST /api/chamados
export async function criar(req, res) {
  const dados = req.body ?? {};
  validarChamado(dados);
  await conferirCategoria(dados.categoriaId);
  const novo = await prisma.chamado.create({
    data: {
      titulo: dados.titulo,
      descricao: dados.descricao,
      prioridade: dados.prioridade,
      status: dados.status,
      categoriaId: dados.categoriaId,
    },
    include: incluir,
  });
  res.status(201).json(novo);
}

// PUT /api/chamados/:id
export async function atualizar(req, res) {
  const id = lerId(req.params.id);
  await buscarOuFalhar(id);
  const dados = req.body ?? {};
  validarChamado(dados, true);
  await conferirCategoria(dados.categoriaId);
  const atualizado = await prisma.chamado.update({
    where: { id },
    data: {
      titulo: dados.titulo,
      descricao: dados.descricao,
      prioridade: dados.prioridade,
      status: dados.status,
      categoriaId: dados.categoriaId,
    },
    include: incluir,
  });
  res.json(atualizado);
}

// DELETE /api/chamados/:id
export async function excluir(req, res) {
  const id = lerId(req.params.id);
  await buscarOuFalhar(id);
  await prisma.chamado.delete({ where: { id } });
  res.status(204).send();
}

// Extensão opcional · PATCH /api/chamados/:id/status
const STATUS_VALIDOS = ['aberto', 'em_andamento', 'resolvido', 'fechado'];

export async function alterarStatus(req, res) {
  const id = lerId(req.params.id);
  await buscarOuFalhar(id);
  const { status } = req.body ?? {};
  if (!STATUS_VALIDOS.includes(status)) {
    throw new ErroApi(400, 'Dados inválidos', [`status precisa ser: ${STATUS_VALIDOS.join(', ')}`]);
  }
  const atualizado = await prisma.chamado.update({ where: { id }, data: { status }, include: incluir });
  res.json(atualizado);
}
