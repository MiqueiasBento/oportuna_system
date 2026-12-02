import { Candidatura } from '../models/Candidatura.js';
import type { QueryFilter } from 'mongoose';
import { Oportunidade } from '../models/Oportunidade.js';
import type { IOportunidade } from '../models/Oportunidade.js';
import { avisarCompativeis, notificar } from '../services/notificacoes.js';

const UM_DIA_MS = 24 * 60 * 60 * 1000;

/** RN-22: encerra as oportunidades abertas cujo prazo já terminou e avisa o publicador. */
export async function encerrarVencidas(agora = new Date()): Promise<number> {
  const vencidas = Oportunidade.find({ status: 'ABERTA', prazo: { $lt: agora } }).select('_id').lean().cursor();
  let encerradas = 0;
  for await (const { _id } of vencidas) {
    // Atualização condicional: só quem efetivamente muda o status gera a notificação.
    const encerrada = await Oportunidade.findOneAndUpdate(
      { _id, status: 'ABERTA', prazo: { $lt: agora } },
      { $set: { status: 'ENCERRADA' } },
      { returnDocument: 'after' },
    );
    if (!encerrada) continue;
    encerradas++;
    await notificar(encerrada.publicadorId, 'OPORTUNIDADE_ENCERRADA',
      `"${encerrada.titulo}" foi encerrada porque o prazo de inscrição terminou`,
      { oportunidadeId: encerrada._id });
  }
  return encerradas;
}

/** Aviso desejável: prazo termina em até 1 dia; vai a compatíveis que ainda não se candidataram, uma única vez. */
export async function avisarPrazoProximo(agora = new Date()): Promise<number> {
  const limite = new Date(agora.getTime() + UM_DIA_MS);
  const filtro: QueryFilter<IOportunidade> = {
    status: 'ABERTA', prazo: { $gte: agora, $lte: limite }, avisoPrazoEnviado: { $ne: true },
  };
  const proximas = Oportunidade.find(filtro).select('_id').lean().cursor();
  let avisadas = 0;
  for await (const { _id } of proximas) {
    const oportunidade = await Oportunidade.findOneAndUpdate(
      { _id, ...filtro }, { $set: { avisoPrazoEnviado: true } }, { returnDocument: 'after' },
    );
    if (!oportunidade) continue;
    try {
      const candidatos = await Candidatura.distinct('estudanteId', { oportunidadeId: oportunidade._id });
      await avisarCompativeis(oportunidade, 'PRAZO_PROXIMO',
        `O prazo de inscrição de "${oportunidade.titulo}" termina em menos de 1 dia`,
        `Oportuna: prazo de ${oportunidade.titulo} terminando`, candidatos);
      avisadas++;
    } catch (erro) {
      console.error('Falha ao avisar prazo próximo:', erro);
    }
  }
  return avisadas;
}

export async function executarRotinas(agora = new Date()) {
  const encerradas = await encerrarVencidas(agora);
  const avisadas = await avisarPrazoProximo(agora);
  return { encerradas, avisadas };
}

/** Executa as rotinas na partida e periodicamente. Retorna a função que interrompe o agendamento. */
export function iniciarRotinas(intervaloMs = Number(process.env.ROTINA_INTERVALO_MS ?? 60_000)): () => void {
  let emExecucao = false;
  const rodar = async () => {
    if (emExecucao) return;
    emExecucao = true;
    try {
      await executarRotinas();
    } catch (erro) {
      console.error('Falha nas rotinas de prazo:', erro);
    } finally {
      emExecucao = false;
    }
  };
  void rodar();
  const temporizador = setInterval(rodar, intervaloMs);
  temporizador.unref();
  return () => clearInterval(temporizador);
}
