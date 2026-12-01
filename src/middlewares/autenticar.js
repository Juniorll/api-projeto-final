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
    req.usuario = { id: dados.id, nome: dados.nome };
  } catch {
    throw new ErroApi(401, 'Token ausente ou inválido');
  }
  next();
}
