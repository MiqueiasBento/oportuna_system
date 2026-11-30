import type { ReactNode } from 'react';
import { ErroApi, mensagemDeErro } from '../api';
import { IconeAlerta, IconeCheck, IconeInfo } from './Icones';

type TipoAlerta = 'info' | 'sucesso' | 'atencao' | 'erro';

export function Alerta({ tipo = 'info', titulo, children }: { tipo?: TipoAlerta; titulo?: string; children?: ReactNode }) {
  const Icone = tipo === 'sucesso' ? IconeCheck : tipo === 'info' ? IconeInfo : IconeAlerta;
  return (
    <div className={`alerta alerta--${tipo}`} role={tipo === 'erro' ? 'alert' : 'status'}>
      <Icone className="alerta__icone" tamanho={20} />
      <div className="alerta__corpo">
        {titulo && <p className="alerta__titulo">{titulo}</p>}
        {children && <div>{children}</div>}
      </div>
    </div>
  );
}

const ROTULOS_CAMPOS: Record<string, string> = {
  titulo: 'Título',
  descricao: 'Descrição',
  requisitos: 'Requisitos',
  cargaHorariaSemanal: 'Carga horária',
  programaId: 'Programa',
  edicao: 'Edição',
  modalidade: 'Modalidade',
  valorBolsa: 'Valor da bolsa',
  vagasTotal: 'Vagas',
  prazo: 'Prazo',
  contatoEmail: 'E-mail de contato',
  editalUrl: 'Link do edital',
  areaIds: 'Áreas',
  'orientador.nome': 'Nome do orientador',
  'orientador.departamento': 'Departamento do orientador',
  mensagem: 'Mensagem',
  curriculoUrl: 'Link do currículo',
  nome: 'Nome',
  email: 'E-mail',
  senha: 'Senha',
  curso: 'Curso',
  departamento: 'Departamento',
};

/** Mostra o erro da API com a lista de campos inválidos, quando houver. */
export function AlertaErro({ erro, titulo }: { erro: unknown; titulo?: string }) {
  if (!erro) return null;
  const detalhes = erro instanceof ErroApi ? erro.detalhes : [];
  return (
    <Alerta tipo="erro" titulo={titulo ?? mensagemDeErro(erro)}>
      {titulo && <p>{mensagemDeErro(erro)}</p>}
      {detalhes.length > 0 && (
        <ul className="alerta__lista">
          {detalhes.map((detalhe, indice) => (
            <li key={indice}>
              {ROTULOS_CAMPOS[detalhe.campo] ?? detalhe.campo}: {detalhe.mensagem}
            </li>
          ))}
        </ul>
      )}
    </Alerta>
  );
}

export function Carregando({ texto = 'Carregando…' }: { texto?: string }) {
  return (
    <div className="carregando" role="status">
      <span className="carregando__giro" aria-hidden="true" />
      <span>{texto}</span>
    </div>
  );
}

export function EsqueletoCartoes({ quantidade = 3 }: { quantidade?: number }) {
  return (
    <div className="lista-cartoes" aria-hidden="true">
      {Array.from({ length: quantidade }, (_, indice) => (
        <div key={indice} className="cartao esqueleto">
          <div className="esqueleto__linha esqueleto__linha--curta" />
          <div className="esqueleto__linha esqueleto__linha--titulo" />
          <div className="esqueleto__linha" />
          <div className="esqueleto__linha esqueleto__linha--media" />
        </div>
      ))}
    </div>
  );
}

export function EstadoVazio({ titulo, children, acao }: { titulo: string; children?: ReactNode; acao?: ReactNode }) {
  return (
    <div className="vazio">
      <svg className="vazio__ilustracao" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="5" fill="currentColor" />
        <path d="M41.19 24.29 A12 12 0 0 1 41.19 39.71" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" opacity=".6" />
        <path d="M22.81 39.71 A12 12 0 0 1 22.81 24.29" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" opacity=".6" />
        <path d="M48.85 17.86 A22 22 0 0 1 48.85 46.14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" opacity=".3" />
        <path d="M15.15 46.14 A22 22 0 0 1 15.15 17.86" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" opacity=".3" />
      </svg>
      <h2 className="vazio__titulo">{titulo}</h2>
      {children && <div className="vazio__texto">{children}</div>}
      {acao && <div className="vazio__acao">{acao}</div>}
    </div>
  );
}

export function ErroCarregamento({ erro, tentarDeNovo }: { erro: unknown; tentarDeNovo?: () => void }) {
  return (
    <div className="vazio vazio--erro" role="alert">
      <IconeAlerta tamanho={32} className="vazio__icone" />
      <h2 className="vazio__titulo">Não foi possível carregar</h2>
      <p className="vazio__texto">{mensagemDeErro(erro)}</p>
      {tentarDeNovo && (
        <div className="vazio__acao">
          <button type="button" className="botao botao--secundario" onClick={tentarDeNovo}>
            Tentar de novo
          </button>
        </div>
      )}
    </div>
  );
}
