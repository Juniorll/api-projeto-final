-- Melhorias R e T: versão do token (sair de todos os aparelhos) e histórico de alterações

-- AlterTable (melhoria R)
ALTER TABLE "usuarios" ADD COLUMN "versaoToken" INTEGER NOT NULL DEFAULT 0;

-- CreateTable (melhoria T)
CREATE TABLE "historico" (
    "id" SERIAL NOT NULL,
    "chamadoId" INTEGER NOT NULL,
    "usuarioId" INTEGER,
    "campo" TEXT NOT NULL,
    "de" TEXT,
    "para" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "historico_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "historico" ADD CONSTRAINT "historico_chamadoId_fkey" FOREIGN KEY ("chamadoId") REFERENCES "chamados"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historico" ADD CONSTRAINT "historico_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;
