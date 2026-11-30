import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { Oportunidade } from '../api/tipos';
import { useCatalogo } from '../contextos/Catalogo';
import { formatarData } from '../utils/datas';
import { formatarMoeda, plural } from '../utils/formatos';
import { situacaoDaOportunidade } from '../utils/rotulos';
import { EtiquetaCategoria, EtiquetaModalidade, EtiquetaPrograma, EtiquetaSituacao } from './Etiquetas';
import { IconeCalendario, IconeMoeda, IconePessoas, IconeRelogio } from './Icones';

export function CartaoOportunidade({ oportunidade, rodape }: { oportunidade: Oportunidade; rodape?: ReactNode }) {
  const { nomeDaArea } = useCatalogo();
  const situacao = situacaoDaOportunidade(oportunidade);
  const areas = oportunidade.areaIds.map(nomeDaArea).filter(Boolean) as string[];

  return (
    <article className={`cartao cartao-oportunidade${situacao.tipo === 'ENCERRADA' ? ' cartao-oportunidade--encerrada' : ''}`}>
      <div className="cartao-oportunidade__topo">
        <div className="etiquetas">
          <EtiquetaCategoria categoria={oportunidade.programa.categoria} />
          <EtiquetaPrograma nome={oportunidade.programa.nome} />
          <EtiquetaModalidade modalidade={oportunidade.modalidade} />
        </div>
        <EtiquetaSituacao oportunidade={oportunidade} />
      </div>

      <h3 className="cartao-oportunidade__titulo">
        <Link to={`/oportunidades/${oportunidade._id}`} className="cartao-oportunidade__link">
          {oportunidade.titulo}
        </Link>
      </h3>
      <p className="cartao-oportunidade__orientador">
        {oportunidade.orientador.nome} · {oportunidade.orientador.departamento}
      </p>
      <p className="cartao-oportunidade__descricao">{oportunidade.descricao}</p>

      <dl className="fatos">
        <div className={`fatos__item${situacao.tipo === 'PRAZO_PROXIMO' ? ' fatos__item--atencao' : ''}`}>
          <dt>
            <IconeCalendario tamanho={16} />
            <span className="visualmente-oculto">Prazo</span>
          </dt>
          <dd>até {formatarData(oportunidade.prazo)}</dd>
        </div>
        <div className="fatos__item">
          <dt>
            <IconePessoas tamanho={16} />
            <span className="visualmente-oculto">Vagas</span>
          </dt>
          <dd>
            {situacao.vagasRestantes} de {plural(oportunidade.vagasTotal, 'vaga')}
            {oportunidade.vagasTotal === 1 ? ' disponível' : ' disponíveis'}
          </dd>
        </div>
        <div className="fatos__item">
          <dt>
            <IconeRelogio tamanho={16} />
            <span className="visualmente-oculto">Carga horária</span>
          </dt>
          <dd>{oportunidade.cargaHorariaSemanal} h/semana</dd>
        </div>
        {oportunidade.modalidade === 'REMUNERADA' && oportunidade.valorBolsa != null && (
          <div className="fatos__item">
            <dt>
              <IconeMoeda tamanho={16} />
              <span className="visualmente-oculto">Bolsa mensal</span>
            </dt>
            <dd>{formatarMoeda(oportunidade.valorBolsa)}/mês</dd>
          </div>
        )}
      </dl>

      {areas.length > 0 && (
        <ul className="areas" aria-label="Áreas">
          {areas.map((area) => (
            <li key={area}>{area}</li>
          ))}
        </ul>
      )}

      {rodape && <div className="cartao-oportunidade__rodape">{rodape}</div>}
    </article>
  );
}
