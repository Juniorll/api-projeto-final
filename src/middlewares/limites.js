// middlewares/limites.js · melhoria P: limite de tentativas.
// Quem erra a senha muitas vezes seguidas fica 15 minutos sem poder tentar de novo.
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';

const QUINZE_MINUTOS = 15 * 60 * 1000;
const mensagem = { erro: 'Muitas tentativas erradas. Espere 15 minutos e tente de novo.' };

// login: conta por endereço (IP) + e-mail. Assim, numa escola em que todos saem pelo mesmo IP,
// um aluno errando a própria senha não bloqueia os colegas.
export const limiteLogin = rateLimit({
  windowMs: QUINZE_MINUTOS,
  limit: 10,                        // 10 tentativas erradas por e-mail e endereço na janela
  skipSuccessfulRequests: true,     // login certo não conta
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${String(req.body?.email ?? '').trim().toLowerCase()}`,
  standardHeaders: 'draft-7',       // avisa nos cabeçalhos quantas tentativas restam
  legacyHeaders: false,
  message: mensagem,
});

// trocar a senha e excluir a conta pedem a senha atual: conta por usuário logado
export const limiteSenha = rateLimit({
  windowMs: QUINZE_MINUTOS,
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `usuario-${req.usuario.id}`,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: mensagem,
});

// cadastro: por endereço. Uma turma inteira cabe com folga; um robô criando contas, não.
export const limiteCadastro = rateLimit({
  windowMs: 60 * 60 * 1000,         // 1 hora
  limit: 100,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { erro: 'Muitos cadastros seguidos deste endereço. Tente de novo mais tarde.' },
});
