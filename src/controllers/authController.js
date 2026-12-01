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

// regras da senha, usadas no cadastro e na troca de senha
function problemasDaSenha(senha, campo) {
  if (typeof senha !== 'string' || senha.length < 6) return [`${campo} é obrigatória e precisa ter pelo menos 6 caracteres`];
  if (senha.length > 72) return [`${campo} pode ter no máximo 72 caracteres`]; // o bcrypt só usa os 72 primeiros
  return [];
}

// o token leva a versaoToken (melhoria R): quando ela muda no banco, o token deixa de valer
export function gerarToken(usuario) {
  return jwt.sign(
    { id: usuario.id, nome: usuario.nome, perfil: usuario.perfil, v: usuario.versaoToken },
    process.env.JWT_SECRET,
    { expiresIn: '8h' },
  );
}

// POST /api/auth/cadastro
export async function cadastrar(req, res) {
  const { nome, email, senha } = req.body ?? {};
  const erros = [];
  if (typeof nome !== 'string' || nome.trim() === '') erros.push('nome é obrigatório e precisa ser um texto');
  else if (nome.trim().length > 80) erros.push('nome pode ter no máximo 80 caracteres'); // melhoria O
  if (typeof email !== 'string' || !email.includes('@')) erros.push('email é obrigatório e precisa ser um e-mail válido');
  else if (email.length > 120) erros.push('email pode ter no máximo 120 caracteres'); // melhoria O
  erros.push(...problemasDaSenha(senha, 'senha'));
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
  const token = gerarToken(usuario); // melhorias E e R: perfil e versão vão no token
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

// melhoria Q · PATCH /api/auth/senha   corpo: { "senhaAtual": "...", "novaSenha": "..." }
// Troca a própria senha. Os outros aparelhos saem (melhoria R) e este recebe um token novo.
export async function trocarSenha(req, res) {
  const { senhaAtual, novaSenha } = req.body ?? {};
  const erros = problemasDaSenha(novaSenha, 'novaSenha');
  if (typeof senhaAtual !== 'string') erros.unshift('senhaAtual é obrigatória');
  if (erros.length > 0) {
    throw new ErroApi(400, 'Dados inválidos', erros);
  }
  const usuario = await prisma.usuario.findUnique({ where: { id: req.usuario.id } });
  if (!(await bcrypt.compare(senhaAtual, usuario.senhaHash))) {
    throw new ErroApi(400, 'Dados inválidos', ['senhaAtual não confere']);
  }
  const atualizado = await prisma.usuario.update({
    where: { id: usuario.id },
    data: { senhaHash: await bcrypt.hash(novaSenha, 10), versaoToken: { increment: 1 } },
  });
  res.json({ token: gerarToken(atualizado) });
}

// melhoria R · POST /api/auth/sair-de-todos: todo token já emitido para esta conta para de valer
export async function sairDeTodos(req, res) {
  await prisma.usuario.update({ where: { id: req.usuario.id }, data: { versaoToken: { increment: 1 } } });
  res.status(204).send();
}

// melhoria U · GET /api/auth/meus-dados: tudo o que o sistema guarda sobre a pessoa (LGPD)
export async function meusDados(req, res) {
  const dados = await prisma.usuario.findUnique({
    where: { id: req.usuario.id },
    select: {
      ...publico,
      chamados: { select: { id: true, titulo: true, descricao: true, status: true, criadoEm: true } },
      comentarios: { select: { id: true, texto: true, chamadoId: true, criadoEm: true } },
    },
  });
  res.json({ geradoEm: new Date().toISOString(), ...dados });
}

// melhoria U · DELETE /api/auth/conta   corpo: { "senha": "..." }
// Exclui a conta. Os chamados e comentários ficam, mas sem o nome de quem fez (anônimos).
export async function excluirConta(req, res) {
  const { senha } = req.body ?? {};
  const usuario = await prisma.usuario.findUnique({ where: { id: req.usuario.id } });
  if (typeof senha !== 'string' || !(await bcrypt.compare(senha, usuario.senhaHash))) {
    throw new ErroApi(400, 'Dados inválidos', ['senha não confere']);
  }
  if (ehAdminDoSistema(usuario.email)) {
    throw new ErroApi(409, 'A conta do ADMIN_EMAIL não pode ser excluída');
  }
  await prisma.usuario.delete({ where: { id: usuario.id } });
  res.status(204).send();
}
