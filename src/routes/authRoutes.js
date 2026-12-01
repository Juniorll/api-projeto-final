// Routes de autenticação e da própria conta.
import { Router } from 'express';
import { cadastrar, login, eu, trocarSenha, sairDeTodos, meusDados, excluirConta } from '../controllers/authController.js';
import { autenticar } from '../middlewares/autenticar.js';
import { limiteLogin, limiteCadastro } from '../middlewares/limites.js';

const router = Router();

router.post('/cadastro', limiteCadastro, cadastrar);   // melhoria P
router.post('/login', limiteLogin, login);             // melhoria P
router.get('/me', autenticar, eu);
router.patch('/senha', autenticar, limiteLogin, trocarSenha);   // melhoria Q (o limite vale para a senha atual errada)
router.post('/sair-de-todos', autenticar, sairDeTodos);         // melhoria R
router.get('/meus-dados', autenticar, meusDados);               // melhoria U
router.delete('/conta', autenticar, limiteLogin, excluirConta); // melhoria U

export default router;
