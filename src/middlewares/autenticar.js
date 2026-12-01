// middlewares/autenticar.js: só deixa passar quem mandou um token válido.
// O front-end envia o cabeçalho:  Authorization: Bearer <token>
import jwt from 'jsonwebtoken';
import { ErroApi } from '../erros.js';

export function autenticar(req, res, next) {
  const [tipo, token] = (req.headers.authorization ?? '').split(' ');
  if (tipo !== 'Bearer' || !token) {
    throw new ErroApi(401, 'Token ausente ou inválido');
  }
  try {
    const dados = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = { id: dados.id, nome: dados.nome, perfil: dados.perfil };
  } catch {
    throw new ErroApi(401, 'Token ausente ou inválido');
  }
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
