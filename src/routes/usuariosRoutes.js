// melhoria N · Routes de usuários: só o administrador entra aqui.
import { Router } from 'express';
import { listar, alterarPerfil, redefinirSenha } from '../controllers/usuariosController.js';
import { autenticar, permitir } from '../middlewares/autenticar.js';

const router = Router();

router.use(autenticar, permitir('admin'));   // vale para todas as rotas abaixo
router.get('/', listar);
router.patch('/:id/perfil', alterarPerfil);
router.patch('/:id/senha', redefinirSenha); // melhoria Q

export default router;
