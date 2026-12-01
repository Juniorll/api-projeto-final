// permissoes.js · melhoria N: as regras dos três perfis em um lugar só.
import { ErroApi } from './erros.js';

export const PERFIS = ['solicitante', 'tecnico', 'admin'];
export const EQUIPE = ['tecnico', 'admin'];        // quem atende os chamados

export function ehEquipe(usuario) {
  return EQUIPE.includes(usuario?.perfil);
}

// o solicitante só enxerga os chamados que ele mesmo abriu
export function conferirAcesso(chamado, usuario) {
  if (!ehEquipe(usuario) && chamado.criadoPorId !== usuario.id) {
    throw new ErroApi(403, 'Você só pode ver os seus chamados');
  }
}
