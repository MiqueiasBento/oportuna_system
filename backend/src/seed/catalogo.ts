import { Area } from '../models/Area.js';
import { Programa } from '../models/Programa.js';

export const programas = [
  { nome: 'PAIP', categoria: 'ENSINO', exigeEdital: true },
  { nome: 'PID', categoria: 'ENSINO', exigeEdital: true },
  { nome: 'Projetos de Extensão', categoria: 'EXTENSAO', exigeEdital: true },
  { nome: 'Iniciação Científica', categoria: 'PESQUISA', exigeEdital: true },
  { nome: 'PIBIC', categoria: 'PESQUISA', exigeEdital: true },
  { nome: 'PIBITI', categoria: 'PESQUISA', exigeEdital: true },
  { nome: 'Sem programa formal', categoria: 'OUTRO', exigeEdital: false },
];
export const areas = ['Computação', 'Engenharias', 'Matemática', 'Física', 'Química', 'Saúde', 'Humanidades', 'Artes'];

/** Cria programas e áreas que ainda não existem; pode ser repetido sem duplicar. */
export async function garantirCatalogo() {
  await Promise.all(programas.map((programa) => Programa.updateOne(
    { nome: programa.nome }, { $setOnInsert: programa }, { upsert: true },
  )));
  await Promise.all(areas.map((nome) => Area.updateOne(
    { nome }, { $setOnInsert: { nome } }, { upsert: true },
  )));
}
