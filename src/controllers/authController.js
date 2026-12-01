// Controller de autenticação: cadastro, login e "quem sou eu".
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma.js';
import { ErroApi } from '../erros.js';

// dados do usuário que podem sair na resposta (nunca o senhaHash)
const publico = { id: true, nome: true, email: true, perfil: true, criadoEm: true };

// melhoria N: a conta com o e-mail da variável ADMIN_EMAIL (no .env ou no Render)
// é sempre administradora. Assim o primeiro admin nasce pelo próprio aplicativo, sem SQL.
export function ehAdminDoSistema(email) {
  const admin = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return Boolean(admin) && email === admin;
}

// POST /api/auth/cadastro
export async function cadastrar(req, res) {
  const { nome, email, senha } = req.body ?? {};
  const erros = [];
  if (typeof nome !== 'string' || nome.trim() === '') erros.push('nome é obrigatório e precisa ser um texto');
  if (typeof email !== 'string' || !email.includes('@')) erros.push('email é obrigatório e precisa ser um e-mail válido');
  if (typeof senha !== 'string' || senha.length < 6) erros.push('senha é obrigatória e precisa ter pelo menos 6 caracteres');
  if (erros.length > 0) {
    throw new ErroApi(400, 'Dados inválidos', erros);
  }
  // guarda só o "hash" da senha: não dá para voltar à senha original
  const senhaHash = await bcrypt.hash(senha, 10);
  // e-mail repetido: o banco recusa (@unique) e o app.js responde 409
  const emailLimpo = email.trim().toLowerCase();
  const usuario = await prisma.usuario.create({
    data: {
      nome: nome.trim(),
      email: emailLimpo,
      senhaHash,
      perfil: ehAdminDoSistema(emailLimpo) ? 'admin' : undefined, // melhoria N
    },
    select: publico,
  });
  res.status(201).json(usuario);
}

// POST /api/auth/login
export async function login(req, res) {
  const { email, senha } = req.body ?? {};
  if (typeof email !== 'string' || typeof senha !== 'string') {
    throw new ErroApi(400, 'Dados inválidos', ['email e senha são obrigatórios']);
  }
  const usuario = await prisma.usuario.findUnique({ where: { email: email.trim().toLowerCase() } });
  // mesma mensagem para e-mail ou senha errados: não revela qual dos dois errou
  if (!usuario || !(await bcrypt.compare(senha, usuario.senhaHash))) {
    throw new ErroApi(401, 'E-mail ou senha inválidos');
  }
  // melhoria N: conta criada antes da variável existir vira admin no primeiro login
  if (ehAdminDoSistema(usuario.email) && usuario.perfil !== 'admin') {
    usuario.perfil = 'admin';
    await prisma.usuario.update({ where: { id: usuario.id }, data: { perfil: 'admin' } });
  }
  const token = jwt.sign(
    { id: usuario.id, nome: usuario.nome, perfil: usuario.perfil }, // melhoria E: o perfil vai no token
    process.env.JWT_SECRET,
    { expiresIn: '8h' },
  );
  res.json({ token, usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email } });
}

// GET /api/auth/me (precisa de token)
export async function eu(req, res) {
  const usuario = await prisma.usuario.findUnique({ where: { id: req.usuario.id }, select: publico });
  if (!usuario) {
    throw new ErroApi(401, 'Token ausente ou inválido');
  }
  res.json(usuario);
}
