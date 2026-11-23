import mongoose from 'mongoose';

export interface IOportunidade {
  titulo: string;
  descricao: string;
  requisitos?: string;
  cargaHorariaSemanal: number;
  programa: { id: mongoose.Types.ObjectId; nome: string; categoria: 'PESQUISA' | 'EXTENSAO' | 'ENSINO' | 'OUTRO' };
  edicao: number;
  modalidade: 'REMUNERADA' | 'VOLUNTARIA';
  valorBolsa?: number;
  vagasTotal: number;
  vagasPreenchidas: number;
  prazo: Date;
  contatoEmail: string;
  editalUrl?: string;
  orientador: { nome: string; departamento: string };
  areaIds: mongoose.Types.ObjectId[];
  status: 'ABERTA' | 'ENCERRADA';
  publicadorId: mongoose.Types.ObjectId;
  avisoPrazoEnviado?: boolean;
  criadoEm: Date;
  atualizadoEm: Date;
}

interface MetodosOportunidade {
  aceitaCandidaturas(): boolean;
}
type ModeloOportunidade = mongoose.Model<IOportunidade, {}, MetodosOportunidade>;

const schema = new mongoose.Schema<IOportunidade, ModeloOportunidade, MetodosOportunidade>({
  titulo: { type: String, required: true, trim: true },
  descricao: { type: String, required: true, trim: true },
  requisitos: { type: String, trim: true },
  cargaHorariaSemanal: { type: Number, required: true, min: 1 },
  programa: {
    id: { type: mongoose.Schema.Types.ObjectId, ref: 'Programa', required: true },
    nome: { type: String, required: true },
    categoria: { type: String, enum: ['PESQUISA', 'EXTENSAO', 'ENSINO', 'OUTRO'], required: true },
  },
  edicao: { type: Number, required: true, min: 2000 },
  modalidade: { type: String, enum: ['REMUNERADA', 'VOLUNTARIA'], required: true },
  valorBolsa: { type: Number, min: 0.01, required(this: any) { return this.modalidade === 'REMUNERADA'; }, validate: { validator(this: any, valor: number | null) { return this.modalidade !== 'VOLUNTARIA' || valor == null; }, message: 'Oportunidade voluntária não pode ter valor de bolsa' } },
  vagasTotal: { type: Number, required: true, min: 1, validate: { validator(this: any, valor: number) { return Number.isInteger(valor) && valor >= this.vagasPreenchidas; }, message: 'Vagas totais devem ser inteiras e não menores que as preenchidas' } },
  vagasPreenchidas: { type: Number, default: 0, min: 0, validate: Number.isInteger },
  prazo: { type: Date, required: true },
  contatoEmail: { type: String, required: true, trim: true, lowercase: true,
    match: [/^[^\s@]+@ufc\.br$/, 'Use um e-mail institucional @ufc.br'] },
  editalUrl: { type: String, trim: true, validate: { validator(valor: string) {
    if (!valor) return true;
    try { return ['http:', 'https:'].includes(new URL(valor).protocol); } catch { return false; }
  }, message: 'URL de edital inválida' } },
  orientador: {
    nome: { type: String, required: true, trim: true },
    departamento: { type: String, required: true, trim: true },
  },
  areaIds: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Area' }], validate: { validator: (areas: unknown[]) => areas.length > 0, message: 'Informe ao menos uma área' } },
  status: { type: String, enum: ['ABERTA', 'ENCERRADA'], default: 'ABERTA' },
  publicadorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true },
  // Controle interno da rotina de prazo próximo; não é exposto na API.
  avisoPrazoEnviado: { type: Boolean, default: false, select: false },
}, { timestamps: { createdAt: 'criadoEm', updatedAt: 'atualizadoEm' } });

schema.methods.aceitaCandidaturas = function (this: IOportunidade) {
  return this.status === 'ABERTA' && this.prazo >= new Date() && this.vagasPreenchidas < this.vagasTotal;
};
schema.index({ status: 1, prazo: 1 });
schema.index({ edicao: 1, 'programa.id': 1 });
schema.index({ titulo: 'text', descricao: 'text' });

export const Oportunidade = mongoose.model<IOportunidade, ModeloOportunidade>('Oportunidade', schema);
