-- Melhoria N: três perfis (solicitante, tecnico, admin), técnico responsável e autor do comentário

-- AlterTable: o perfil padrão passa a ser solicitante; quem era "comum" vira solicitante
ALTER TABLE "usuarios" ALTER COLUMN "perfil" SET DEFAULT 'solicitante';
UPDATE "usuarios" SET "perfil" = 'solicitante' WHERE "perfil" = 'comum';

-- AlterTable
ALTER TABLE "chamados" ADD COLUMN "tecnicoId" INTEGER;

-- AlterTable
ALTER TABLE "comentarios" ADD COLUMN "autorId" INTEGER;

-- AddForeignKey
ALTER TABLE "chamados" ADD CONSTRAINT "chamados_tecnicoId_fkey" FOREIGN KEY ("tecnicoId") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comentarios" ADD CONSTRAINT "comentarios_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;
