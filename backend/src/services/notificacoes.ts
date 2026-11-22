import type { HydratedDocument } from 'mongoose';
import type { IOportunidade } from '../models/Oportunidade.js';

export async function notificarNovaOportunidade(_oportunidade: HydratedDocument<IOportunidade>) {
  // Implementação das notificações a cargo do módulo correspondente.
}
