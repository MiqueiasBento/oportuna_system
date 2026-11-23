import { z } from 'zod';
import { AppError } from '../../middlewares/AppError.js';
import { Area } from '../../models/Area.js';
import { Programa } from '../../models/Programa.js';
import { Usuario } from '../../models/Usuario.js';
import { idSchema, validar } from '../../utils/validacao.js';

const assinaturaSchema = z.object({
  modalidade: z.enum(['REMUNERADA', 'VOLUNTARIA', 'AMBAS']),
  avisoSistema: z.boolean(),
  avisoEmail: z.boolean(),
  areaIds: z.array(idSchema),
  programaIds: z.array(idSchema),
}).strict();

const unicos = (ids: string[]) => [...new Set(ids.map((id) => id.toLowerCase()))];

export async function consultarAssinatura(usuarioId: string) {
  const estudante = await Usuario.findById(usuarioId);
  if (!estudante) throw new AppError(401, 'Usuário não encontrado');
  return estudante.assinatura;
}

export async function atualizarAssinatura(usuarioId: string, entrada: unknown) {
  const dados = validar(assinaturaSchema, entrada);
  const areaIds = unicos(dados.areaIds);
  const programaIds = unicos(dados.programaIds);
  if (await Area.countDocuments({ _id: { $in: areaIds } }) !== areaIds.length) {
    throw new AppError(400, 'Uma ou mais áreas são inválidas');
  }
  if (await Programa.countDocuments({ _id: { $in: programaIds } }) !== programaIds.length) {
    throw new AppError(400, 'Um ou mais programas são inválidos');
  }
  const estudante = await Usuario.findByIdAndUpdate(
    usuarioId,
    { $set: { assinatura: { ...dados, areaIds, programaIds } } },
    { returnDocument: 'after', runValidators: true },
  );
  if (!estudante) throw new AppError(401, 'Usuário não encontrado');
  return estudante.assinatura;
}
