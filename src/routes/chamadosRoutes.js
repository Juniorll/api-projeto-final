// Routes de chamados: liga cada endereço e método HTTP à função do controller.
import { Router } from 'express';
import { listar, buscarPorId, criar, atualizar, excluir, alterarStatus } from '../controllers/chamadosController.js';

const router = Router();

router.get('/', listar);
router.get('/:id', buscarPorId);
router.post('/', criar);
router.put('/:id', atualizar);
router.delete('/:id', excluir);
router.patch('/:id/status', alterarStatus); // extensão opcional

export default router;
