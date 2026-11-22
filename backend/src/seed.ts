import 'dotenv/config';
import mongoose from 'mongoose';
import { Programa } from './models/Programa.js';
import { Area } from './models/Area.js';

const programas = [
  { nome: 'PAIP', categoria: 'ENSINO', exigeEdital: true },
  { nome: 'PID', categoria: 'ENSINO', exigeEdital: true },
  { nome: 'Projetos de Extensão', categoria: 'EXTENSAO', exigeEdital: true },
  { nome: 'Iniciação Científica', categoria: 'PESQUISA', exigeEdital: true },
  { nome: 'PIBIC', categoria: 'PESQUISA', exigeEdital: true },
  { nome: 'PIBITI', categoria: 'PESQUISA', exigeEdital: true },
  { nome: 'Sem programa formal', categoria: 'OUTRO', exigeEdital: false },
];
const areas = ['Computação', 'Engenharias', 'Matemática', 'Física', 'Química', 'Saúde', 'Humanidades', 'Artes'];

if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI não definida');

try {
  await mongoose.connect(process.env.MONGODB_URI);
  await Promise.all(programas.map((programa) => Programa.updateOne(
    { nome: programa.nome }, { $setOnInsert: programa }, { upsert: true },
  )));
  await Promise.all(areas.map((nome) => Area.updateOne(
    { nome }, { $setOnInsert: { nome } }, { upsert: true },
  )));
  console.log('Programas e áreas disponíveis');
} finally {
  await mongoose.disconnect();
}
