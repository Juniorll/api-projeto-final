// melhoria B · Controller de comentarios: itens que pertencem a um item de chamados (rota /api/chamados/:id/comentarios).
import { prisma } from '../lib/prisma.js';
import { ErroApi } from '../erros.js';
import { lerId } from '../validacao/chamadoValidacao.js';
import { conferirAcesso } from '../permissoes.js';

async function buscarChamado(id) {
  const chamado = await prisma.chamado.findUnique({ where: { id: lerId(id) } });
  if (!chamado) {
    throw new ErroApi(404, 'Chamado não encontrado');
  }
  return chamado;
}

// GET /api/chamados/:id/comentarios
export async function listar(req, res) {
  const chamado = await buscarChamado(req.params.id);
  conferirAcesso(chamado, req.usuario); // melhoria N
  const lista = await prisma.comentario.findMany({
    where: { chamadoId: chamado.id },
    orderBy: { id: 'asc' },
    include: { autor: { select: { nome: true, perfil: true } } }, // melhoria N
  });
  res.json(lista);
}

// POST /api/chamados/:id/comentarios
export async function criar(req, res) {
  const chamado = await buscarChamado(req.params.id);
  conferirAcesso(chamado, req.usuario); // melhoria N
  const dados = req.body ?? {};
  const erros = [];
  if (typeof dados.texto !== 'string' || dados.texto.trim() === '') erros.push('texto é obrigatório e precisa ser um texto');
  else if (dados.texto.length > 1000) erros.push('texto pode ter no máximo 1000 caracteres'); // melhoria O
  if (erros.length > 0) {
    throw new ErroApi(400, 'Dados inválidos', erros);
  }
  if (chamado.status === 'fechado') {
    throw new ErroApi(409, 'Chamado fechado não recebe comentários');
  }
  const novo = await prisma.comentario.create({
    data: {
      texto: dados.texto,
      chamadoId: chamado.id,
      autorId: req.usuario.id, // melhoria N
    },
    include: { autor: { select: { nome: true, perfil: true } } },
  });
  res.status(201).json(novo);
}
