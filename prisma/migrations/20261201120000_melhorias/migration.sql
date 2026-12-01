-- Melhorias B, C e E: comentários, dono do chamado e perfil do usuário

-- AlterTable (melhoria E: perfil)
ALTER TABLE "usuarios" ADD COLUMN "perfil" TEXT NOT NULL DEFAULT 'comum';

-- AlterTable (melhoria C: dono do chamado)
ALTER TABLE "chamados" ADD COLUMN "criadoPorId" INTEGER;

-- CreateTable (melhoria B: comentários)
CREATE TABLE "comentarios" (
    "id" SERIAL NOT NULL,
    "texto" TEXT NOT NULL,
    "chamadoId" INTEGER NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "comentarios_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "chamados" ADD CONSTRAINT "chamados_criadoPorId_fkey" FOREIGN KEY ("criadoPorId") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comentarios" ADD CONSTRAINT "comentarios_chamadoId_fkey" FOREIGN KEY ("chamadoId") REFERENCES "chamados"("id") ON DELETE CASCADE ON UPDATE CASCADE;
