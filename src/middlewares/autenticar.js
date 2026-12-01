// middlewares/autenticar.js: só deixa passar quem mandou um token válido.
// O front-end envia o cabeçalho:  Authorization: Bearer <token>
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma.js';
import { ErroApi } from '../erros.js';

export async function autenticar(req, res, next) {
  const [tipo, token] = (req.headers.authorization ?? '').split(' ');
  if (tipo !== 'Bearer' || !token) {
    throw new ErroApi(401, 'Token ausente ou inválido');
  }
  let dados;
  try {
    dados = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new ErroApi(401, 'Token ausente ou inválido');
  }
  // melhoria R: confere no banco se o token ainda vale. Quem saiu de todos os aparelhos
  // ou trocou a senha tem uma versaoToken nova, e os tokens antigos param de funcionar.
  // De quebra, o perfil vem do banco: uma promoção vale na hora, sem novo login.
  const usuario = await prisma.usuario.findUnique({
    where: { id: dados.id },
    select: { id: true, nome: true, perfil: true, versaoToken: true },
  });
  if (!usuario || usuario.versaoToken !== (dados.v ?? 0)) {
    throw new ErroApi(401, 'Sessão encerrada. Faça login de novo.');
  }
  req.usuario = { id: usuario.id, nome: usuario.nome, perfil: usuario.perfil };
  next();
}

// melhoria E: só deixa passar administradores (use depois do autenticar)
export function somenteAdmin(req, res, next) {
  if (req.usuario?.perfil !== 'admin') {
    throw new ErroApi(403, 'Só administradores podem fazer isso');
  }
  next();
}

// melhoria N: deixa passar só os perfis informados. Uso: permitir('tecnico', 'admin')
export function permitir(...perfis) {
  return (req, res, next) => {
    if (!perfis.includes(req.usuario?.perfil)) {
      throw new ErroApi(403, 'Seu perfil não pode fazer isso');
    }
    next();
  };
}
