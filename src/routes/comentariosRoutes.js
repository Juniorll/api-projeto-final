// Routes de comentarios. mergeParams: true deixa ler o :id que vem do app.use.
import { Router } from 'express';
import { listar, criar } from '../controllers/comentariosController.js';
import { autenticar } from '../middlewares/autenticar.js';

const router = Router({ mergeParams: true });

router.get('/', listar);
router.post('/', autenticar, criar);

export default router;
