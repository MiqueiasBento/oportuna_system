import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  usuarioId: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true },
  tipo: { type: String, enum: ['NOVA_OPORTUNIDADE', 'STATUS_CANDIDATURA', 'NOVA_CANDIDATURA', 'OPORTUNIDADE_ENCERRADA', 'PRAZO_PROXIMO'], required: true },
  mensagem: { type: String, required: true, trim: true },
  oportunidadeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Oportunidade' },
  candidaturaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Candidatura' },
  lida: { type: Boolean, default: false },
  criadoEm: { type: Date, default: Date.now },
});

schema.index({ usuarioId: 1, lida: 1, criadoEm: -1 });
export const Notificacao = mongoose.model('Notificacao', schema);
