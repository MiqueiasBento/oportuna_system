/**
 * Dados fictícios de demonstração. Pode ser repetido: usuários, oportunidades e
 * candidaturas já existentes são mantidos (os prazos ficam os da primeira execução).
 * Senha de todos os usuários: senha1234.
 */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { Area } from './models/Area.js';
import { Candidatura } from './models/Candidatura.js';
import type { StatusCandidatura } from './models/Candidatura.js';
import { Oportunidade } from './models/Oportunidade.js';
import { Programa } from './models/Programa.js';
import { Usuario } from './models/Usuario.js';
import { garantirCatalogo } from './seed/catalogo.js';
import { notificarNovaOportunidade } from './services/notificacoes.js';
import { fimDoDiaEmFortaleza } from './utils/datas.js';

const SENHA = 'senha1234';

const publicadores = [
  { nome: 'Profa. Helena Martins', email: 'helena.martins@ufc.br', departamento: 'Computação' },
  { nome: 'Prof. Ricardo Alves', email: 'ricardo.alves@ufc.br', departamento: 'Engenharia Elétrica' },
];

const estudantes = [
  { nome: 'Ana Lima', email: 'ana.lima@alu.ufc.br', curso: 'Ciência da Computação',
    assinatura: { modalidade: 'AMBAS', avisoSistema: true, avisoEmail: false, areas: ['Computação'], programas: [] } },
  { nome: 'Pedro Souza', email: 'pedro.souza@alu.ufc.br', curso: 'Engenharia de Computação',
    assinatura: { modalidade: 'REMUNERADA', avisoSistema: true, avisoEmail: true, areas: ['Computação', 'Engenharias'], programas: ['PIBIC', 'PIBITI'] } },
  { nome: 'Júlia Rocha', email: 'julia.rocha@alu.ufc.br', curso: 'Design Digital',
    assinatura: { modalidade: 'VOLUNTARIA', avisoSistema: true, avisoEmail: false, areas: [], programas: [] } },
];

function dataEmDias(dias: number) {
  const data = new Date();
  data.setUTCDate(data.getUTCDate() + dias);
  return fimDoDiaEmFortaleza(data)!;
}

const edicao = Number(new Intl.DateTimeFormat('en-US', { year: 'numeric', timeZone: 'America/Fortaleza' }).format(new Date()));

interface OportunidadeDemo {
  titulo: string; descricao: string; requisitos?: string; publicador: number; programa: string;
  modalidade: 'REMUNERADA' | 'VOLUNTARIA'; valorBolsa?: number; vagasTotal: number; cargaHorariaSemanal: number;
  /** Dias a partir de hoje; negativo cria uma oportunidade vencida. */
  prazo: number; areas: string[]; encerrada?: boolean;
}

const oportunidades: OportunidadeDemo[] = [
  { titulo: 'Bolsista PIBIC em aprendizado de máquina', publicador: 0, programa: 'PIBIC', modalidade: 'REMUNERADA', valorBolsa: 700,
    vagasTotal: 2, prazo: 20, cargaHorariaSemanal: 20, areas: ['Computação'],
    descricao: 'Pesquisa em modelos de classificação aplicados a dados educacionais do campus.',
    requisitos: 'Python básico e interesse em estatística.' },
  { titulo: 'PIBITI: sensores de baixo custo para agricultura', publicador: 1, programa: 'PIBITI', modalidade: 'REMUNERADA', valorBolsa: 700,
    vagasTotal: 1, prazo: 12, cargaHorariaSemanal: 20, areas: ['Engenharias', 'Computação'],
    descricao: 'Desenvolvimento de protótipos com microcontroladores para monitorar a umidade do solo.',
    requisitos: 'Noções de eletrônica ou programação embarcada.' },
  { titulo: 'Monitoria de Programação I', publicador: 0, programa: 'PID', modalidade: 'REMUNERADA', valorBolsa: 400,
    vagasTotal: 3, prazo: 1, cargaHorariaSemanal: 12, areas: ['Computação'],
    descricao: 'Apoio às aulas práticas e plantões de dúvidas da disciplina Programação I.',
    requisitos: 'Aprovação em Programação I.' },
  { titulo: 'Extensão: robótica nas escolas públicas', publicador: 1, programa: 'Projetos de Extensão', modalidade: 'VOLUNTARIA',
    vagasTotal: 4, prazo: 30, cargaHorariaSemanal: 8, areas: ['Engenharias', 'Humanidades'],
    descricao: 'Oficinas de robótica educacional para estudantes do ensino médio da região.' },
  { titulo: 'Grupo de estudos em visualização de dados', publicador: 0, programa: 'Sem programa formal', modalidade: 'VOLUNTARIA',
    vagasTotal: 5, prazo: 25, cargaHorariaSemanal: 4, areas: ['Computação', 'Artes'],
    descricao: 'Encontros semanais para produzir visualizações sobre dados públicos da universidade.' },
  { titulo: 'PAIP: apoio a ingressantes de Cálculo', publicador: 1, programa: 'PAIP', modalidade: 'REMUNERADA', valorBolsa: 400,
    vagasTotal: 2, prazo: -5, cargaHorariaSemanal: 12, areas: ['Matemática'], encerrada: true,
    descricao: 'Acompanhamento de estudantes do primeiro semestre na disciplina de Cálculo I.' },
];

const candidaturas: { estudante: number; oportunidade: number; status: StatusCandidatura; mensagem?: string }[] = [
  { estudante: 0, oportunidade: 0, status: 'EM_ANALISE', mensagem: 'Tenho interesse em aprendizado de máquina.' },
  { estudante: 1, oportunidade: 0, status: 'RECEBIDA' },
  { estudante: 1, oportunidade: 1, status: 'APROVADA', mensagem: 'Já trabalhei com Arduino em projetos da disciplina.' },
  { estudante: 2, oportunidade: 4, status: 'RECEBIDA' },
  { estudante: 0, oportunidade: 5, status: 'RECUSADA' },
  { estudante: 2, oportunidade: 3, status: 'CANCELADA' },
];

async function idsPorNome(modelo: typeof Area | typeof Programa, nomes: string[]) {
  const documentos: { _id: mongoose.Types.ObjectId; nome: string }[] = await (modelo as typeof Area)
    .find({ nome: { $in: nomes } }).select('_id nome');
  const mapa = new Map(documentos.map((doc) => [doc.nome, doc._id]));
  return nomes.map((nome) => {
    const id = mapa.get(nome);
    if (!id) throw new Error(`Cadastro não encontrado: ${nome}`);
    return id;
  });
}

async function garantirUsuario(dados: Record<string, unknown> & { email: string }) {
  return await Usuario.findOne({ email: dados.email })
    ?? await Usuario.create({ ...dados, senhaHash: await bcrypt.hash(SENHA, 12) });
}

if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI não definida');

try {
  await mongoose.connect(process.env.MONGODB_URI);
  await garantirCatalogo();

  const docsPublicadores = [];
  for (const publicador of publicadores) docsPublicadores.push(await garantirUsuario({ ...publicador, papel: 'PUBLICADOR' }));

  const docsEstudantes = [];
  for (const { assinatura, ...estudante } of estudantes) {
    docsEstudantes.push(await garantirUsuario({ ...estudante, papel: 'ESTUDANTE', assinatura: {
      modalidade: assinatura.modalidade, avisoSistema: assinatura.avisoSistema, avisoEmail: assinatura.avisoEmail,
      areaIds: await idsPorNome(Area, assinatura.areas), programaIds: await idsPorNome(Programa, assinatura.programas),
    } }));
  }

  const docsOportunidades = [];
  let novas = 0;
  for (const { publicador: indice, programa: nomePrograma, areas, prazo, encerrada, ...dados } of oportunidades) {
    const publicador = docsPublicadores[indice];
    const programa = (await Programa.findOne({ nome: nomePrograma }))!;
    const existente = await Oportunidade.findOne({ titulo: dados.titulo, publicadorId: publicador._id });
    if (existente) {
      docsOportunidades.push(existente);
      continue;
    }
    // create valida o documento completo (as regras do modelo dependem de outros campos).
    const oportunidade = await Oportunidade.create({
      ...dados, publicadorId: publicador._id, edicao, prazo: dataEmDias(prazo), status: encerrada ? 'ENCERRADA' : 'ABERTA',
      programa: { id: programa._id, nome: programa.nome, categoria: programa.categoria },
      areaIds: await idsPorNome(Area, areas), contatoEmail: publicador.email,
      orientador: { nome: publicador.nome, departamento: publicador.departamento! },
      editalUrl: programa.exigeEdital ? 'https://www.ufc.br/editais/exemplo' : undefined,
    });
    novas++;
    if (!encerrada) await notificarNovaOportunidade(oportunidade);
    docsOportunidades.push(oportunidade);
  }

  for (const candidatura of candidaturas) {
    const filtro = { oportunidadeId: docsOportunidades[candidatura.oportunidade]._id,
      estudanteId: docsEstudantes[candidatura.estudante]._id };
    if (!await Candidatura.exists(filtro)) {
      await Candidatura.create({ ...filtro, status: candidatura.status, mensagem: candidatura.mensagem });
    }
  }
  // Mantém o contador de vagas coerente com as candidaturas aprovadas.
  for (const oportunidade of docsOportunidades) {
    const aprovadas = await Candidatura.countDocuments({ oportunidadeId: oportunidade._id, status: 'APROVADA' });
    await Oportunidade.updateOne({ _id: oportunidade._id }, { $set: { vagasPreenchidas: aprovadas } });
  }

  console.log(`Demonstração pronta: ${publicadores.length} publicadores, ${estudantes.length} estudantes, `
    + `${oportunidades.length} oportunidades (${novas} novas) e ${candidaturas.length} candidaturas. Senha: ${SENHA}`);
} finally {
  await mongoose.disconnect();
}
