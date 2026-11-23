import { Router } from 'express';
import { z } from 'zod';
import { AppError } from '../../middlewares/AppError.js';
import { autenticar, exigirPapel } from '../../middlewares/autenticacao.js';
import { Area } from '../../models/Area.js';
import { Programa } from '../../models/Programa.js';
import { Usuario } from '../../models/Usuario.js';
import { idSchema, validar } from '../../utils/validacao.js';

export const assinaturasRouter = Router();

const assinaturaSchema = z.object({
  modalidade: z.enum(['REMUNERADA', 'VOLUNTARIA', 'AMBAS']),
  avisoSistema: z.boolean(),
  avisoEmail: z.boolean(),
  areaIds: z.array(idSchema),
  programaIds: z.array(idSchema),
}).strict();

const unicos = (ids: string[]) => [...new Set(ids.map((id) => id.toLowerCase()))];

assinaturasRouter.use(autenticar, exigirPapel('ESTUDANTE'));

assinaturasRouter.get('/', async (req, res) => {
  const estudante = await Usuario.findById(req.usuario!.id);
  if (!estudante) throw new AppError(401, 'Usuário não encontrado');
  res.json(estudante.assinatura);
});

assinaturasRouter.put('/', async (req, res) => {
  const dados = validar(assinaturaSchema, req.body);
  const areaIds = unicos(dados.areaIds);
  const programaIds = unicos(dados.programaIds);
  if (await Area.countDocuments({ _id: { $in: areaIds } }) !== areaIds.length) {
    throw new AppError(400, 'Uma ou mais áreas são inválidas');
  }
  if (await Programa.countDocuments({ _id: { $in: programaIds } }) !== programaIds.length) {
    throw new AppError(400, 'Um ou mais programas são inválidos');
  }
  const estudante = await Usuario.findByIdAndUpdate(
    req.usuario!.id,
    { $set: { assinatura: { ...dados, areaIds, programaIds } } },
    { returnDocument: 'after', runValidators: true },
  );
  if (!estudante) throw new AppError(401, 'Usuário não encontrado');
  res.json(estudante.assinatura);
});
