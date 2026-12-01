// Routes de chamados. Melhoria N: tudo exige login, e cada perfil pode coisas diferentes.
import { Router } from 'express';
import { listar, buscarPorId, criar, atualizar, excluir, alterarStatus, assumir, historico } from '../controllers/chamadosController.js';
import { autenticar, permitir } from '../middlewares/autenticar.js';

const router = Router();

router.get('/', autenticar, listar);           // solicitante: só os seus (no controller)
router.get('/:id', autenticar, buscarPorId);   // solicitante: só os seus (no controller)
router.post('/', autenticar, criar);           // qualquer perfil abre chamado
router.put('/:id', autenticar, atualizar);     // quem abriu, ou o admin (melhoria C)
router.delete('/:id', autenticar, excluir);    // quem abriu, ou o admin (melhoria C)
router.patch('/:id/status', autenticar, permitir('tecnico', 'admin'), alterarStatus);
router.patch('/:id/assumir', autenticar, permitir('tecnico', 'admin'), assumir);
router.get('/:id/historico', autenticar, historico); // melhoria T

export default router;
