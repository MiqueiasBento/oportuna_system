import { createBrowserRouter, RouterProvider } from 'react-router';
import { Layout } from './componentes/Layout';
import { RotaProtegida } from './componentes/RotaProtegida';
import { ProvedorAutenticacao } from './contextos/Autenticacao';
import { ProvedorCatalogo } from './contextos/Catalogo';
import { ProvedorNotificacoes } from './contextos/Notificacoes';
import { Cadastro } from './paginas/Cadastro';
import { Candidatos } from './paginas/Candidatos';
import { ComoFunciona } from './paginas/ComoFunciona';
import { DetalheOportunidade } from './paginas/DetalheOportunidade';
import { Entrar } from './paginas/Entrar';
import { Feed } from './paginas/Feed';
import { FormularioOportunidade } from './paginas/FormularioOportunidade';
import { Interesses } from './paginas/Interesses';
import { MinhasCandidaturas } from './paginas/MinhasCandidaturas';
import { MinhasVagas } from './paginas/MinhasVagas';
import { NaoEncontrada } from './paginas/NaoEncontrada';
import { Notificacoes } from './paginas/Notificacoes';

export const rotas = [
  {
    element: <Layout />,
    children: [
      { index: true, element: <Feed /> },
      { path: 'como-funciona', element: <ComoFunciona /> },
      { path: 'entrar', element: <Entrar /> },
      { path: 'cadastro', element: <Cadastro /> },
      {
        element: <RotaProtegida papel="PUBLICADOR" />,
        children: [
          { path: 'oportunidades/nova', element: <FormularioOportunidade /> },
          { path: 'oportunidades/:id/editar', element: <FormularioOportunidade /> },
          { path: 'minhas-vagas', element: <MinhasVagas /> },
          { path: 'minhas-vagas/:id/candidatos', element: <Candidatos /> },
        ],
      },
      { path: 'oportunidades/:id', element: <DetalheOportunidade /> },
      {
        element: <RotaProtegida papel="ESTUDANTE" />,
        children: [
          { path: 'minhas-candidaturas', element: <MinhasCandidaturas /> },
          { path: 'interesses', element: <Interesses /> },
        ],
      },
      {
        element: <RotaProtegida />,
        children: [{ path: 'notificacoes', element: <Notificacoes /> }],
      },
      { path: '*', element: <NaoEncontrada /> },
    ],
  },
];

const roteador = createBrowserRouter(rotas);

export function App() {
  return (
    <ProvedorAutenticacao>
      <ProvedorCatalogo>
        <ProvedorNotificacoes>
          <RouterProvider router={roteador} />
        </ProvedorNotificacoes>
      </ProvedorCatalogo>
    </ProvedorAutenticacao>
  );
}
