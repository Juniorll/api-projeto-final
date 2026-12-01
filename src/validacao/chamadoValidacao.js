// validacao/chamadoValidacao.js: confere os dados antes de gravar no banco.
// Junta todos os problemas numa lista e responde 400 com todos eles de uma vez.
import { ErroApi } from '../erros.js';

const PRIORIDADE_VALIDOS = ['baixa', 'media', 'alta'];
const STATUS_VALIDOS = ['aberto', 'em_andamento', 'resolvido', 'fechado'];

// parcial = true no PUT: só confere os campos que chegaram
export function validarChamado(dados, parcial = false) {
  const erros = [];
  if (!parcial || dados.titulo !== undefined) {
    if (typeof dados.titulo !== 'string' || dados.titulo.trim() === '') erros.push('titulo é obrigatório e precisa ser um texto');
    else if (dados.titulo.length > 120) erros.push('titulo pode ter no máximo 120 caracteres'); // melhoria O
  }
  if (dados.descricao !== undefined && dados.descricao !== null) {
    if (typeof dados.descricao !== 'string' || dados.descricao.trim() === '') erros.push('descricao precisa ser um texto');
    else if (dados.descricao.length > 2000) erros.push('descricao pode ter no máximo 2000 caracteres'); // melhoria O
  }
  if (dados.prioridade !== undefined) {
    if (!PRIORIDADE_VALIDOS.includes(dados.prioridade)) erros.push(`prioridade precisa ser: ${PRIORIDADE_VALIDOS.join(', ')}`);
  }
  if (dados.status !== undefined) {
    if (!STATUS_VALIDOS.includes(dados.status)) erros.push(`status precisa ser: ${STATUS_VALIDOS.join(', ')}`);
  }
  if (!parcial || dados.categoriaId !== undefined) {
    if (!Number.isInteger(dados.categoriaId) || dados.categoriaId <= 0) erros.push('categoriaId é obrigatório e precisa ser um número inteiro');
  }
  if (erros.length > 0) {
    throw new ErroApi(400, 'Dados inválidos', erros);
  }
}

// Converte o :id da rota em número. Se não for um inteiro positivo, responde 400.
export function lerId(texto) {
  const id = Number(texto);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ErroApi(400, 'O id precisa ser um número inteiro positivo');
  }
  return id;
}
