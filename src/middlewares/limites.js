// middlewares/limites.js · melhoria P: limite de tentativas.
// Quem erra a senha muitas vezes seguidas fica 15 minutos sem poder tentar de novo.
import rateLimit from 'express-rate-limit';

export const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000,        // janela de 15 minutos
  limit: 10,                       // 10 tentativas erradas por endereço (IP) nessa janela
  skipSuccessfulRequests: true,    // login certo não conta
  standardHeaders: 'draft-7',      // avisa nos cabeçalhos quantas tentativas restam
  legacyHeaders: false,
  message: { erro: 'Muitas tentativas erradas. Espere 15 minutos e tente de novo.' },
});

export const limiteCadastro = rateLimit({
  windowMs: 60 * 60 * 1000,        // 1 hora
  limit: 20,                       // 20 contas novas por endereço (IP) por hora
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { erro: 'Muitos cadastros seguidos. Tente de novo mais tarde.' },
});
