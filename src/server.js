// server.js: liga a API na porta do ambiente (Render) ou do .env (3333).
import app from './app.js';

if (!process.env.JWT_SECRET) {
  console.error('Falta a variável JWT_SECRET (no .env ou no Render).');
  process.exit(1);
}

const PORT = process.env.PORT || 3333;

app.listen(PORT, () => {
  console.log(`API rodando na porta ${PORT}`);
});
