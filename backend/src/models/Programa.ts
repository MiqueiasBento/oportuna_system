import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  nome: { type: String, required: true, trim: true, unique: true },
  categoria: { type: String, enum: ['PESQUISA', 'EXTENSAO', 'ENSINO', 'OUTRO'], required: true },
  exigeEdital: { type: Boolean, required: true },
  ativo: { type: Boolean, default: true },
});

export const Programa = mongoose.model('Programa', schema);
