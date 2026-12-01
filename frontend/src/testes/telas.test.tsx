import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { rotas } from '../App';
import { ProvedorAutenticacao } from '../contextos/Autenticacao';
import { ProvedorCatalogo } from '../contextos/Catalogo';
import { ProvedorNotificacoes } from '../contextos/Notificacoes';

type Resposta = { status?: number; corpo: unknown };
type Rotas = Record<string, Resposta | ((init?: RequestInit) => Resposta)>;

const programas = [{ _id: 'p1', nome: 'PIBIC', categoria: 'PESQUISA', exigeEdital: true, ativo: true }];
const areas = [{ _id: 'a1', nome: 'Computação' }];
const oportunidade = {
  _id: 'o1',
  titulo: 'Bolsista em aprendizado de máquina',
  descricao: 'Pesquisa aplicada.',
  cargaHorariaSemanal: 20,
  programa: { id: 'p1', nome: 'PIBIC', categoria: 'PESQUISA' },
  edicao: 2026,
  modalidade: 'REMUNERADA',
  valorBolsa: 700,
  vagasTotal: 2,
  vagasPreenchidas: 0,
  prazo: '2099-12-21T02:59:59.999Z',
  contatoEmail: 'helena@ufc.br',
  orientador: { nome: 'Profa. Helena Martins', departamento: 'Computação' },
  areaIds: ['a1'],
  status: 'ABERTA',
  publicadorId: 'u-pub',
  criadoEm: '2026-11-20T12:00:00Z',
  atualizadoEm: '2026-11-20T12:00:00Z',
};

/** Simula a API: a chave é "MÉTODO /caminho" sem a query string. */
function simularApi(rotasApi: Rotas) {
  const chamadas: { chave: string; corpo?: unknown }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (entrada: string, init?: RequestInit) => {
      const url = new URL(entrada);
      const chave = `${init?.method ?? 'GET'} ${url.pathname}`;
      chamadas.push({ chave, corpo: init?.body ? JSON.parse(String(init.body)) : undefined });
      const rota = rotasApi[chave];
      const resposta = typeof rota === 'function' ? rota(init) : (rota ?? { status: 404, corpo: { erro: 'Rota não encontrada' } });
      return new Response(JSON.stringify(resposta.corpo), { status: resposta.status ?? 200 });
    }),
  );
  return chamadas;
}

const catalogo: Rotas = {
  'GET /programas': { corpo: programas },
  'GET /areas': { corpo: areas },
};

function abrir(caminho: string) {
  const roteador = createMemoryRouter(rotas, { initialEntries: [caminho] });
  render(
    <ProvedorAutenticacao>
      <ProvedorCatalogo>
        <ProvedorNotificacoes>
          <RouterProvider router={roteador} />
        </ProvedorNotificacoes>
      </ProvedorCatalogo>
    </ProvedorAutenticacao>,
  );
  return roteador;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('telas', () => {
  it('abre a página Como funciona pelo rodapé', async () => {
    simularApi({ ...catalogo, 'GET /oportunidades': { corpo: [] } });
    const roteador = abrir('/');
    await userEvent.setup().click(screen.getByRole('link', { name: 'Como funciona' }));
    expect(roteador.state.location.pathname).toBe('/como-funciona');
    expect(screen.getByRole('heading', { name: 'Para estudantes' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Para professores e servidores' })).toBeInTheDocument();
  });

  it('o feed lista as oportunidades com programa, modalidade e bolsa', async () => {
    simularApi({ ...catalogo, 'GET /oportunidades': { corpo: [oportunidade] } });
    abrir('/');
    expect(await screen.findByRole('link', { name: 'Bolsista em aprendizado de máquina' })).toBeInTheDocument();
    const cartao = within(screen.getByRole('article'));
    expect(cartao.getByText('PIBIC')).toBeInTheDocument();
    expect(cartao.getByText('Remunerada')).toBeInTheDocument();
    expect(cartao.getByText(/R\$\s700,00\/mês/)).toBeInTheDocument();
    expect(screen.getByText('1 oportunidade encontrada')).toBeInTheDocument();
  });

  it('visitante que abre uma área restrita vai para "Entrar"', async () => {
    simularApi(catalogo);
    const roteador = abrir('/minhas-candidaturas');
    await waitFor(() => expect(roteador.state.location.pathname).toBe('/entrar'));
    expect(screen.getByRole('heading', { name: 'Entrar na Oportuna' })).toBeInTheDocument();
  });

  it('mostra o erro da API quando o login falha', async () => {
    simularApi({ ...catalogo, 'POST /auth/login': { status: 401, corpo: { erro: 'E-mail ou senha inválidos' } } });
    abrir('/entrar');
    const usuario = userEvent.setup();
    await usuario.type(screen.getByLabelText(/E-mail institucional/), 'ana@alu.ufc.br');
    await usuario.type(screen.getByLabelText(/^Senha/), 'errada123');
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha inválidos');
  });

  it('o estudante entra, se candidata e vê o status', async () => {
    const usuario = { id: 'u1', nome: 'Ana Lima', email: 'ana@alu.ufc.br', papel: 'ESTUDANTE', curso: 'Computação' };
    const chamadas = simularApi({
      ...catalogo,
      'POST /auth/login': { corpo: { usuario, token: 'token-de-teste' } },
      'GET /notificacoes': { corpo: { notificacoes: [], naoLidas: 2 } },
      'GET /oportunidades/o1': { corpo: oportunidade },
      'GET /candidaturas/minhas': { corpo: [] },
      'POST /candidaturas': {
        status: 201,
        corpo: { _id: 'c1', oportunidadeId: 'o1', estudanteId: 'u1', status: 'RECEBIDA', criadoEm: '2026-11-26T12:00:00Z', atualizadoEm: '2026-11-26T12:00:00Z' },
      },
    });
    const roteador = abrir('/entrar');
    const pessoa = userEvent.setup();
    await pessoa.type(screen.getByLabelText(/E-mail institucional/), 'ana@alu.ufc.br');
    await pessoa.type(screen.getByLabelText(/^Senha/), 'senha1234');
    await pessoa.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('link', { name: 'Notificações, 2 não lidas' })).toBeInTheDocument();
    expect(localStorage.getItem('oportuna.token')).toBe('token-de-teste');

    await roteador.navigate('/oportunidades/o1');
    await pessoa.click(await screen.findByRole('button', { name: 'Candidatar-se' }));
    await pessoa.type(screen.getByLabelText(/Mensagem ao orientador/), 'Tenho interesse.');
    await pessoa.type(screen.getByLabelText(/Link do currículo/), 'lattes.cnpq.br/1');
    await pessoa.click(screen.getByRole('button', { name: 'Enviar candidatura' }));

    expect(await screen.findByText('Candidatura enviada')).toBeInTheDocument();
    expect(screen.getByText('Recebida')).toBeInTheDocument();
    expect(chamadas.find((chamada) => chamada.chave === 'POST /candidaturas')?.corpo).toEqual({
      oportunidadeId: 'o1',
      mensagem: 'Tenho interesse.',
      curriculoUrl: 'https://lattes.cnpq.br/1',
    });
  });
  it('o cadastro pede departamento para e-mail @ufc.br e cria a conta de publicador', async () => {
    const chamadas = simularApi({
      ...catalogo,
      'POST /auth/cadastro': {
        status: 201,
        corpo: {
          usuario: { id: 'u2', nome: 'Helena', email: 'helena@ufc.br', papel: 'PUBLICADOR', departamento: 'Computação' },
          token: 'token-de-teste',
        },
      },
      'GET /notificacoes': { corpo: { notificacoes: [], naoLidas: 0 } },
      'GET /minhas-oportunidades': { corpo: [] },
    });
    const roteador = abrir('/cadastro');
    const pessoa = userEvent.setup();
    await pessoa.type(screen.getByLabelText(/Nome completo/), 'Helena');
    await pessoa.type(screen.getByLabelText(/E-mail institucional/), 'helena@ufc.br');
    expect(screen.queryByLabelText(/Curso/)).not.toBeInTheDocument();
    await pessoa.type(screen.getByLabelText(/Departamento/), 'Computação');
    await pessoa.type(screen.getByLabelText(/^Senha/), 'curta');
    await pessoa.click(screen.getByRole('button', { name: 'Criar conta' }));
    expect(screen.getByText('A senha precisa de pelo menos 8 caracteres.')).toBeInTheDocument();

    await pessoa.type(screen.getByLabelText(/^Senha/), '-mais-longa');
    await pessoa.click(screen.getByRole('button', { name: 'Criar conta' }));
    await waitFor(() => expect(roteador.state.location.pathname).toBe('/minhas-vagas'));
    expect(chamadas.find((chamada) => chamada.chave === 'POST /auth/cadastro')?.corpo).toEqual({
      nome: 'Helena',
      email: 'helena@ufc.br',
      senha: 'curta-mais-longa',
      departamento: 'Computação',
    });
  });

  it('mudar um filtro logo depois de digitar não perde a busca nem o filtro', async () => {
    simularApi({ ...catalogo, 'GET /oportunidades': { corpo: [] } });
    const roteador = abrir('/');
    const pessoa = userEvent.setup();
    const busca = await screen.findByRole('searchbox', { name: 'Buscar oportunidades' });
    await pessoa.type(busca, 'dados');
    await pessoa.selectOptions(screen.getByLabelText('Categoria'), 'PESQUISA');
    await waitFor(() => {
      const params = new URLSearchParams(roteador.state.location.search);
      expect(params.get('q')).toBe('dados');
      expect(params.get('categoria')).toBe('PESQUISA');
    });
    expect(busca).toHaveValue('dados');
  });

  it('limpar a busca e logo mudar um filtro mantém a busca vazia', async () => {
    simularApi({ ...catalogo, 'GET /oportunidades': { corpo: [] } });
    const roteador = abrir('/?q=robotica');
    const pessoa = userEvent.setup();
    const busca = await screen.findByRole('searchbox', { name: 'Buscar oportunidades' });
    expect(busca).toHaveValue('robotica');
    await pessoa.clear(busca);
    await pessoa.selectOptions(screen.getByLabelText('Categoria'), 'PESQUISA');
    await waitFor(() => {
      const params = new URLSearchParams(roteador.state.location.search);
      expect(params.get('q')).toBeNull();
      expect(params.get('categoria')).toBe('PESQUISA');
    });
    expect(busca).toHaveValue('');
  });

  it('"Sair" numa página restrita leva ao início, não à tela de login', async () => {
    localStorage.setItem('oportuna.token', 'token-de-teste');
    simularApi({
      ...catalogo,
      'GET /auth/me': { corpo: { usuario: { id: 'u1', nome: 'Ana Lima', email: 'ana@alu.ufc.br', papel: 'ESTUDANTE' } } },
      'GET /notificacoes': { corpo: { notificacoes: [], naoLidas: 0 } },
      'GET /oportunidades': { corpo: [] },
    });
    const roteador = abrir('/notificacoes');
    const pessoa = userEvent.setup();
    await pessoa.click(await screen.findByRole('button', { name: /Abrir menu da conta/ }));
    await pessoa.click(screen.getByRole('button', { name: 'Sair' }));
    await waitFor(() => expect(roteador.state.location.pathname).toBe('/'));
    expect(localStorage.getItem('oportuna.token')).toBeNull();

    // Depois de sair, outra área restrita continua pedindo login.
    await roteador.navigate('/interesses');
    await waitFor(() => expect(roteador.state.location.pathname).toBe('/entrar'));
  });

  it('o cadastro com e-mail já usado aponta o campo de e-mail', async () => {
    simularApi({ ...catalogo, 'POST /auth/cadastro': { status: 409, corpo: { erro: 'Registro já existe' } } });
    abrir('/cadastro');
    const pessoa = userEvent.setup();
    await pessoa.type(screen.getByLabelText(/Nome completo/), 'Ana');
    await pessoa.type(screen.getByLabelText(/E-mail institucional/), 'ana@alu.ufc.br');
    await pessoa.type(screen.getByLabelText(/Curso/), 'Computação');
    await pessoa.type(screen.getByLabelText(/^Senha/), 'senha-longa');
    await pessoa.click(screen.getByRole('button', { name: 'Criar conta' }));
    expect(await screen.findByText(/Já existe uma conta com este e-mail/)).toBeInTheDocument();
    expect(screen.getByLabelText(/E-mail institucional/)).toHaveAttribute('aria-invalid', 'true');
  });
});
