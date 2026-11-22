import mongoose from 'mongoose';

const schema = new mongoose.Schema({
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
  valorBolsa: { type: Number, min: 0.01, required(this: { modalidade: string }) { return this.modalidade === 'REMUNERADA'; }, validate: { validator(this: { modalidade: string }, valor: number | null) { return this.modalidade !== 'VOLUNTARIA' || valor == null; }, message: 'Oportunidade voluntária não pode ter valor de bolsa' } },
  vagasTotal: { type: Number, required: true, min: 1, validate: { validator(this: { vagasPreenchidas: number }, valor: number) { return Number.isInteger(valor) && valor >= this.vagasPreenchidas; }, message: 'Vagas totais devem ser inteiras e não menores que as preenchidas' } },
  vagasPreenchidas: { type: Number, default: 0, min: 0 },
  prazo: { type: Date, required: true },
  contatoEmail: { type: String, required: true, trim: true, lowercase: true },
  editalUrl: { type: String, trim: true },
  orientador: {
    nome: { type: String, required: true, trim: true },
    departamento: { type: String, required: true, trim: true },
  },
  areaIds: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Area' }], validate: { validator: (areas: unknown[]) => areas.length > 0, message: 'Informe ao menos uma área' } },
  status: { type: String, enum: ['ABERTA', 'ENCERRADA'], default: 'ABERTA' },
  publicadorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true },
}, { timestamps: { createdAt: 'criadoEm', updatedAt: 'atualizadoEm' } });

schema.methods.aceitaCandidaturas = function () {
  return this.status === 'ABERTA' && this.prazo >= new Date() && this.vagasPreenchidas < this.vagasTotal;
};
schema.index({ status: 1, prazo: 1 });
schema.index({ edicao: 1, 'programa.id': 1 });
schema.index({ titulo: 'text', descricao: 'text' });

export const Oportunidade = mongoose.model('Oportunidade', schema);
