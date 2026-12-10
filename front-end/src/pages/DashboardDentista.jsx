import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { RefreshCw, Loader2, AlertCircle, Clock, FilePlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { listarPedidosPorDentista } from '../services/pedidoService';
import { ApiError } from '../services/api';
import { ESTADOS, TIPOS_PROTESE, MATERIAIS, labelDe } from '../constants/enums';
import { formatarData, formatarDataHora } from '../utils/formatadores';
import { Card } from '../components/Card';
import { EstadoBadge } from '../components/EstadoBadge';
import { PrioridadeBadge } from '../components/PrioridadeBadge';
import { IndicadorPrazo } from '../components/IndicadorPrazo';
import { Tabela } from '../components/Tabela';
import { usePolling } from '../hooks/usePolling';

export function DashboardDentista() {
  const { id } = useAuth();
  const navigate = useNavigate();
  const [pedidos, setPedidos] = useState([]);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);

  async function buscar() {
    try {
      const lista = await listarPedidosPorDentista(id);
      setPedidos(Array.isArray(lista) ? lista : []);
      setErro('');
    } catch (e) {
      if (pedidos.length === 0) {
        if (e instanceof ApiError) {
          setErro(e.mensagens[0] ?? 'Erro ao carregar pedidos.');
        } else {
          setErro('Não foi possível conectar ao servidor. Tente novamente.');
        }
      }
    } finally {
      setCarregando(false);
    }
  }

  const { ultimaAtualizacao, atualizando, atualizarAgora } = usePolling(buscar, 30000);

  const total = pedidos.length;
  const aguardando = pedidos.filter((p) => ESTADOS[p.estado]?.grupo === 'aguardando').length;
  const emProducao = pedidos.filter((p) => ESTADOS[p.estado]?.grupo === 'producao').length;
  const finalizados = pedidos.filter((p) => p.estado === 'FINALIZADO').length;

  const recentes = [...pedidos]
    .sort((a, b) => new Date(b.dataCriacao) - new Date(a.dataCriacao))
    .slice(0, 10);

  const colunas = [
    { chave: 'id', rotulo: 'Nº', render: (v) => <span className="font-medium">#{v}</span> },
    { chave: 'tipoProtese', rotulo: 'Tipo', render: (v) => labelDe(TIPOS_PROTESE, v) },
    { chave: 'material', rotulo: 'Material', render: (v) => labelDe(MATERIAIS, v) },
    { chave: 'estado', rotulo: 'Estado', render: (v) => <EstadoBadge estado={v} /> },
    { chave: 'prioridade', rotulo: 'Prioridade', render: (v) => <PrioridadeBadge prioridade={v} /> },
    { chave: 'prazoEntrega', rotulo: 'Prazo', render: (v) => <IndicadorPrazo prazo={v} /> },
    { chave: 'dataCriacao', rotulo: 'Criado em', render: (v) => <span className="text-muted whitespace-nowrap">{formatarData(v)}</span> },
  ];

  function verDetalhe(pedido) {
    navigate(`/app/pedidos/${pedido.id}`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Meu Dashboard</h1>
          <p className="text-sm text-muted mt-1">Visão geral dos seus pedidos</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <Link
            to="/app/pedidos/novo"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-accent hover:bg-accent-strong text-white font-medium rounded-lg text-sm transition shadow-card"
          >
            <FilePlus className="w-4 h-4" /> Novo pedido
          </Link>
          {ultimaAtualizacao && (
            <span className="text-xs text-muted flex items-center gap-1 whitespace-nowrap">
              <Clock className="w-3.5 h-3.5" />
              Atualizado às {formatarDataHora(ultimaAtualizacao)}
            </span>
          )}
          <button
            type="button"
            onClick={atualizarAgora}
            disabled={atualizando || carregando}
            className="inline-flex items-center justify-center gap-2 px-3 py-2 border border-line rounded-lg text-ink hover:bg-canvas text-sm transition disabled:opacity-60"
            title="Atualizar agora"
          >
            <RefreshCw className={`w-4 h-4 ${atualizando ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Atualizar</span>
          </button>
        </div>
      </div>

      {carregando ? (
        <Card>
          <div className="flex items-center justify-center gap-2 py-12 text-muted">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-sm">Carregando seus pedidos…</span>
          </div>
        </Card>
      ) : erro ? (
        <Card>
          <div className="flex flex-col items-center justify-center gap-3 py-12 text-danger">
            <AlertCircle className="w-6 h-6" />
            <p className="text-sm text-center">{erro}</p>
            <button
              type="button"
              onClick={atualizarAgora}
              disabled={atualizando}
              className="inline-flex items-center gap-2 text-accent-strong text-sm font-medium hover:underline disabled:opacity-60"
            >
              {atualizando && <Loader2 className="w-4 h-4 animate-spin" />}
              {atualizando ? 'Tentando novamente…' : 'Tentar novamente'}
            </button>
          </div>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-card border border-line rounded-2xl shadow-card p-5">
              <p className="text-sm text-muted">Total de pedidos</p>
              <p className="text-3xl font-bold text-ink mt-2">{total}</p>
            </div>
            <div className="bg-card border border-line rounded-2xl shadow-card p-5">
              <p className="text-sm text-muted">Aguardando</p>
              <p className="text-3xl font-bold text-ink mt-2">{aguardando}</p>
            </div>
            <div className="bg-card border border-line rounded-2xl shadow-card p-5">
              <p className="text-sm text-muted">Em produção</p>
              <p className="text-3xl font-bold text-ink mt-2">{emProducao}</p>
            </div>
            <div className="bg-card border border-line rounded-2xl shadow-card p-5">
              <p className="text-sm text-muted">Finalizados</p>
              <p className="text-3xl font-bold text-ink mt-2">{finalizados}</p>
            </div>
          </div>

          <Card titulo="Pedidos recentes">
            <Tabela
              colunas={colunas}
              dados={recentes}
              carregando={false}
              vazioTexto="Você ainda não tem pedidos. Clique em 'Novo pedido' para criar o primeiro."
              acoes={(linha) => (
                <button
                  type="button"
                  onClick={() => verDetalhe(linha)}
                  className="text-accent text-sm font-medium hover:underline"
                >
                  Ver
                </button>
              )}
            />
          </Card>
        </>
      )}
    </div>
  );
}