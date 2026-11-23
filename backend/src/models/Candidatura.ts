import mongoose from 'mongoose';

export type StatusCandidatura = 'RECEBIDA' | 'EM_ANALISE' | 'APROVADA' | 'RECUSADA' | 'CANCELADA';

export interface ICandidatura {
  oportunidadeId: mongoose.Types.ObjectId;
  estudanteId: mongoose.Types.ObjectId;
  mensagem?: string;
  curriculoUrl?: string;
  status: StatusCandidatura;
  criadoEm: Date;
  atualizadoEm: Date;
}

const schema = new mongoose.Schema<ICandidatura>({
  oportunidadeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Oportunidade', required: true },
  estudanteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true },
  mensagem: { type: String, trim: true },
  curriculoUrl: { type: String, trim: true, validate: { validator(valor: string) {
    if (!valor) return true;
    try { return ['http:', 'https:'].includes(new URL(valor).protocol); } catch { return false; }
  }, message: 'URL de currículo inválida' } },
  status: { type: String, enum: ['RECEBIDA', 'EM_ANALISE', 'APROVADA', 'RECUSADA', 'CANCELADA'], default: 'RECEBIDA' },
}, { timestamps: { createdAt: 'criadoEm', updatedAt: 'atualizadoEm' } });

schema.index({ oportunidadeId: 1, estudanteId: 1 }, { unique: true });
export const Candidatura = mongoose.model<ICandidatura>('Candidatura', schema);
