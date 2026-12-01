// middlewares/registrar.js · melhoria V: uma linha de registro (log) por requisição.
// No Render, essas linhas aparecem na aba Logs. Nunca registre o corpo: ele pode ter senha.
export function registrar(req, res, next) {
  const inicio = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - inicio;
    const quem = req.usuario ? ` usuario=${req.usuario.id}` : '';
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms${quem}`);
  });
  next();
}
