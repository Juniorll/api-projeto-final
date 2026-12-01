// Routes de chamados: ler é livre; cadastrar, alterar e excluir exigem login.
import { Router } from 'express';
import { listar, buscarPorId, criar, atualizar, excluir, alterarStatus } from '../controllers/chamadosController.js';
import { autenticar } from '../middlewares/autenticar.js';

const router = Router();

router.get('/', listar);
router.get('/:id', buscarPorId);
router.post('/', autenticar, criar);
router.put('/:id', autenticar, atualizar);
router.delete('/:id', autenticar, excluir);
router.patch('/:id/status', autenticar, alterarStatus); // extensão opcional

export default router;
