// Routes de categorias: ler é livre; cadastrar exige login de administrador (melhoria E).
import { Router } from 'express';
import { listar, buscarPorId, criar } from '../controllers/categoriasController.js';
import { autenticar, somenteAdmin } from '../middlewares/autenticar.js';

const router = Router();

router.get('/', listar);
router.get('/:id', autenticar, buscarPorId); // melhoria G (com login: melhoria N)
router.post('/', autenticar, somenteAdmin, criar); // melhoria E

export default router;
