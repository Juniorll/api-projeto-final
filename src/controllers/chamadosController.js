// Controller de chamados: agora com validação, erros padronizados e a categoria junto.
import { prisma } from '../lib/prisma.js';
import { ErroApi } from '../erros.js';
import { validarChamado, lerId } from '../validacao/chamadoValidacao.js';
import { ehEquipe, conferirAcesso } from '../permissoes.js';

// traz os dados da categoria junto com cada item
// melhoria N: e também o nome de quem abriu e do técnico responsável (nunca a senha)
const incluir = {
  categoria: true,
  criadoPor: { select: { id: true, nome: true } },
  tecnico: { select: { id: true, nome: true } },
};

async function buscarOuFalhar(id) {
  const chamado = await prisma.chamado.findUnique({ where: { id }, include: incluir });
  if (!chamado) {
    throw new ErroApi(404, 'Chamado não encontrado');
  }
  return chamado;
}

// melhoria C: só quem cadastrou altera ou exclui (chamados antigos, sem dono, ficam livres)
function conferirDono(chamado, usuario) {
  if (usuario.perfil === 'admin') return; // melhoria N: o administrador pode tudo
  if (chamado.criadoPorId !== null && chamado.criadoPorId !== usuario.id) {
    throw new ErroApi(403, 'Só quem cadastrou pode alterar ou excluir');
  }
}

async function conferirCategoria(categoriaId) {
  if (categoriaId === undefined) return;
  const categoria = await prisma.categoria.findUnique({ where: { id: categoriaId } });
  if (!categoria) {
    throw new ErroApi(400, 'Dados inválidos', ['categoriaId não existe']);
  }
}

// melhoria A: filtros e paginação
// GET /api/chamados?status=...&categoriaId=...&pagina=1&limite=10
// Sem nada na URL, continua devolvendo a lista inteira (o front-end não quebra).
export async function listar(req, res) {
  const where = {};
  if (req.query.status) where.status = req.query.status;
  if (req.query.categoriaId) where.categoriaId = lerId(req.query.categoriaId);
  if (req.query.tecnicoId) where.tecnicoId = lerId(req.query.tecnicoId);   // melhoria N: "os que eu atendo"
  if (!ehEquipe(req.usuario)) where.criadoPorId = req.usuario.id;         // melhoria N: solicitante vê só os seus
  // melhoria S: ?busca=impressora procura no título e na descrição, sem diferenciar maiúsculas
  if (req.query.busca) {
    const busca = String(req.query.busca).trim().slice(0, 100);
    where.OR = [
      { titulo: { contains: busca, mode: 'insensitive' } },
      { descricao: { contains: busca, mode: 'insensitive' } },
    ];
  }

  const consulta = { where, include: incluir, orderBy: { id: 'asc' } };
  if (req.query.pagina || req.query.limite) {
    const pagina = Math.max(1, Number(req.query.pagina) || 1);
    const limite = Math.min(50, Math.max(1, Number(req.query.limite) || 10));
    consulta.skip = (pagina - 1) * limite;
    consulta.take = limite;
  }

  const [chamados, total] = await Promise.all([
    prisma.chamado.findMany(consulta),
    prisma.chamado.count({ where }),
  ]);
  // o total vai num cabeçalho, para a resposta continuar sendo uma lista
  res.set('X-Total-Count', String(total));
  res.json(chamados);
}

// GET /api/chamados/:id
export async function buscarPorId(req, res) {
  const chamado = await buscarOuFalhar(lerId(req.params.id));
  conferirAcesso(chamado, req.usuario); // melhoria N
  res.json(chamado);
}

// POST /api/chamados
export async function criar(req, res) {
  const dados = req.body ?? {};
  validarChamado(dados);
  await conferirCategoria(dados.categoriaId);
  const novo = await prisma.chamado.create({
    data: {
      titulo: dados.titulo,
      descricao: dados.descricao,
      prioridade: dados.prioridade,
      status: ehEquipe(req.usuario) ? dados.status : undefined, // melhoria N: chamado novo de solicitante começa aberto
      categoriaId: dados.categoriaId,
      criadoPorId: req.usuario.id, // melhoria C
    },
    include: incluir,
  });
  res.status(201).json(novo);
}

// melhoria T: monta o registro do histórico (gravado junto com a alteração, numa transação)
function registroHistorico(chamadoId, usuarioId, campo, de, para) {
  return prisma.historico.create({ data: { chamadoId, usuarioId, campo, de, para } });
}

// PUT /api/chamados/:id
export async function atualizar(req, res) {
  const id = lerId(req.params.id);
  const chamado = await buscarOuFalhar(id);
  conferirDono(chamado, req.usuario); // melhoria C
  const dados = req.body ?? {};
  // melhoria N: só a equipe (técnico ou admin) muda o status
  if (!ehEquipe(req.usuario) && dados.status !== undefined && dados.status !== chamado.status) {
    throw new ErroApi(403, 'Só técnicos e administradores mudam o status');
  }
  validarChamado(dados, true);
  await conferirCategoria(dados.categoriaId);
  const alteracao = prisma.chamado.update({
    where: { id },
    data: {
      titulo: dados.titulo,
      descricao: dados.descricao,
      prioridade: dados.prioridade,
      status: dados.status,
      categoriaId: dados.categoriaId,
    },
    include: incluir,
  });
  // melhoria T: se o status mudou, grava no histórico na mesma transação
  const mudouStatus = dados.status !== undefined && dados.status !== chamado.status;
  const [atualizado] = await prisma.$transaction(mudouStatus
    ? [alteracao, registroHistorico(id, req.usuario.id, 'status', chamado.status, dados.status)]
    : [alteracao]);
  res.json(atualizado);
}

// DELETE /api/chamados/:id
export async function excluir(req, res) {
  const id = lerId(req.params.id);
  const chamado = await buscarOuFalhar(id);
  conferirDono(chamado, req.usuario); // melhoria C
  await prisma.chamado.delete({ where: { id } });
  res.status(204).send();
}

// Extensão opcional · PATCH /api/chamados/:id/status
const STATUS_VALIDOS = ['aberto', 'em_andamento', 'resolvido', 'fechado'];

export async function alterarStatus(req, res) {
  const id = lerId(req.params.id);
  const chamado = await buscarOuFalhar(id);
  const { status } = req.body ?? {};
  if (!STATUS_VALIDOS.includes(status)) {
    throw new ErroApi(400, 'Dados inválidos', [`status precisa ser: ${STATUS_VALIDOS.join(', ')}`]);
  }
  if (status === chamado.status) {
    return res.json(chamado); // nada mudou: nada vai para o histórico
  }
  // melhoria T: a alteração e o histórico são gravados juntos (ou nenhum dos dois)
  const [atualizado] = await prisma.$transaction([
    prisma.chamado.update({ where: { id }, data: { status }, include: incluir }),
    registroHistorico(id, req.usuario.id, 'status', chamado.status, status),
  ]);
  res.json(atualizado);
}

// melhoria N · PATCH /api/chamados/:id/assumir: o técnico vira o responsável
export async function assumir(req, res) {
  const id = lerId(req.params.id);
  const chamado = await buscarOuFalhar(id);
  if (chamado.status === 'fechado') {
    throw new ErroApi(409, 'Chamado fechado não pode ser assumido');
  }
  const novoStatus = chamado.status === 'aberto' ? 'em_andamento' : chamado.status;
  const operacoes = [
    prisma.chamado.update({ where: { id }, data: { tecnicoId: req.usuario.id, status: novoStatus }, include: incluir }),
    registroHistorico(id, req.usuario.id, 'tecnico', chamado.tecnico?.nome ?? null, req.usuario.nome), // melhoria T
  ];
  if (novoStatus !== chamado.status) {
    operacoes.push(registroHistorico(id, req.usuario.id, 'status', chamado.status, novoStatus));
  }
  const [atualizado] = await prisma.$transaction(operacoes);
  res.json(atualizado);
}

// melhoria T · GET /api/chamados/:id/historico: quem mudou o quê, e quando (mais recente primeiro)
export async function historico(req, res) {
  const chamado = await buscarOuFalhar(lerId(req.params.id));
  conferirAcesso(chamado, req.usuario);
  const registros = await prisma.historico.findMany({
    where: { chamadoId: chamado.id },
    orderBy: { id: 'desc' },
    include: { usuario: { select: { nome: true } } },
  });
  res.json(registros);
}
