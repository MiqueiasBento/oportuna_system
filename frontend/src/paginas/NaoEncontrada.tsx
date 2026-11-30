import { Link } from 'react-router';
import { EstadoVazio } from '../componentes/Avisos';
import { useTitulo } from '../componentes/Layout';

export function NaoEncontrada() {
  useTitulo('Página não encontrada');
  return (
    <div className="pagina">
      <EstadoVazio
        titulo="Página não encontrada"
        acao={
          <Link to="/" className="botao botao--primario">
            Ver oportunidades
          </Link>
        }
      >
        O endereço pode estar incorreto ou a página foi removida.
      </EstadoVazio>
    </div>
  );
}
