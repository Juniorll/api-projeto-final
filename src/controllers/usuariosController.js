// melhoria N · Controller de usuários: o administrador vê todos e muda o perfil de cada um.
import { prisma } from '../lib/prisma.js';
import { ErroApi } from '../erros.js';
import { lerId } from '../validacao/chamadoValidacao.js';
import { PERFIS } from '../permissoes.js';
import { ehAdminDoSistema } from './authController.js';

// GET /api/usuarios (só admin)
export async function listar(req, res) {
  const usuarios = await prisma.usuario.findMany({
    select: { id: true, nome: true, email: true, perfil: true, criadoEm: true }, // nunca o senhaHash
    orderBy: { nome: 'asc' },
  });
  res.json(usuarios);
}

// PATCH /api/usuarios/:id/perfil (só admin)  corpo: { "perfil": "tecnico" }
export async function alterarPerfil(req, res) {
  const id = lerId(req.params.id);
  const { perfil } = req.body ?? {};
  if (!PERFIS.includes(perfil)) {
    throw new ErroApi(400, 'Dados inválidos', [`perfil precisa ser: ${PERFIS.join(', ')}`]);
  }
  if (id === req.usuario.id) {
    throw new ErroApi(409, 'Você não pode mudar o seu próprio perfil'); // evita ficar sem nenhum admin
  }
  const existe = await prisma.usuario.findUnique({ where: { id } });
  if (!existe) {
    throw new ErroApi(404, 'Usuário não encontrado');
  }
  if (ehAdminDoSistema(existe.email) && perfil !== 'admin') {
    throw new ErroApi(409, 'Esta é a conta do ADMIN_EMAIL: ela é sempre administradora');
  }
  const usuario = await prisma.usuario.update({
    where: { id },
    data: { perfil },
    select: { id: true, nome: true, email: true, perfil: true },
  });
  res.json(usuario);
}
