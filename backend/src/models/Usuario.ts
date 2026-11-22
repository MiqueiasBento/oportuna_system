import mongoose from 'mongoose';

export interface IUsuario {
  nome: string;
  email: string;
  senhaHash: string;
  papel: 'ESTUDANTE' | 'PUBLICADOR';
  curso?: string;
  departamento?: string;
  assinatura?: {
    modalidade: 'REMUNERADA' | 'VOLUNTARIA' | 'AMBAS';
    avisoSistema: boolean;
    avisoEmail: boolean;
    areaIds: mongoose.Types.ObjectId[];
    programaIds: mongoose.Types.ObjectId[];
  };
}

const assinaturaSchema = new mongoose.Schema({
  modalidade: { type: String, enum: ['REMUNERADA', 'VOLUNTARIA', 'AMBAS'], default: 'AMBAS' },
  avisoSistema: { type: Boolean, default: true },
  avisoEmail: { type: Boolean, default: false },
  areaIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Area' }],
  programaIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Programa' }],
}, { _id: false });

const schema = new mongoose.Schema<IUsuario>({
  nome: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true, unique: true,
    match: [/^[^\s@]+@(alu\.)?ufc\.br$/, 'Use um e-mail institucional'] },
  senhaHash: { type: String, required: true, select: false },
  papel: { type: String, enum: ['ESTUDANTE', 'PUBLICADOR'], required: true },
  curso: { type: String, trim: true, required(this: { papel: string }) { return this.papel === 'ESTUDANTE'; } },
  departamento: { type: String, trim: true, required(this: { papel: string }) { return this.papel === 'PUBLICADOR'; } },
  assinatura: { type: assinaturaSchema, default(this: { papel: string }) { return this.papel === 'ESTUDANTE' ? {} : undefined; } },
}, { timestamps: { createdAt: 'criadoEm', updatedAt: 'atualizadoEm' } });

export const Usuario = mongoose.model('Usuario', schema);
