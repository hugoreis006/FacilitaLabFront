import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, FilePlus, Pencil } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { listarPedidosPorDentista } from '../services/pedidoService';
import { ApiError } from '../services/api';
import { ESTADOS, GRUPOS_ESTADO, MATERIAIS, TIPOS_PROTESE, labelDe, listaDe } from '../constants/enums';
import { formatarData } from '../utils/formatadores';
import { Card } from '../components/Card';
import { Campo } from '../components/Campo';
import { Tabela } from '../components/Tabela';
import { EstadoBadge } from '../components/EstadoBadge';
import { PrioridadeBadge } from '../components/PrioridadeBadge';
import { IndicadorPrazo } from '../components/IndicadorPrazo';

const INTERVALO_MS = 30000;

const OPCOES_ORDENACAO = [
  { valor: 'recente', rotulo: 'Mais recentes' },
  { valor: 'antigo', rotulo: 'Mais antigos' },
  { valor: 'prazo', rotulo: 'Prazo mais próximo' },
  { valor: 'urgente', rotulo: 'Urgentes primeiro' },
];

const OPCOES_GRUPO = GRUPOS_ESTADO.map((g) => ({ valor: g.id, rotulo: g.label }));

function encerrado(pedido) {
  return ESTADOS[pedido.estado]?.grupo === 'encerrados';
}

function porPrazo(a, b) {
  return (a.prazoEntrega ?? '').localeCompare(b.prazoEntrega ?? '');
}

function porCriacaoDesc(a, b) {
  return (b.dataCriacao ?? '').localeCompare(a.dataCriacao ?? '') || b.id - a.id;
}

function ordenar(lista, ordem) {
  const copia = [...lista];
  const ativosPrimeiro = (a, b) => Number(encerrado(a)) - Number(encerrado(b));
  if (ordem === 'antigo') return copia.sort((a, b) => porCriacaoDesc(b, a));
  if (ordem === 'prazo') return copia.sort((a, b) => ativosPrimeiro(a, b) || porPrazo(a, b));
  if (ordem === 'urgente') {
    return copia.sort(
      (a, b) =>
        ativosPrimeiro(a, b) ||
        Number(b.prioridade === 'URGENTE') - Number(a.prioridade === 'URGENTE') ||
        porPrazo(a, b)
    );
  }
  return copia.sort(porCriacaoDesc);
}

function horaDe(data) {
  return data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

export function MeusPedidos() {
  const { id: dentistaId } = useAuth();

  const [pedidos, setPedidos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [atualizadoEm, setAtualizadoEm] = useState(null);
  const [tentativa, setTentativa] = useState(0);

  const [busca, setBusca] = useState('');
  const [ordem, setOrdem] = useState('recente');
  const [grupo, setGrupo] = useState('');
  const [estado, setEstado] = useState('');

  useEffect(() => {
    let ativo = true;

    async function buscar(silencioso) {
      try {
        const lista = await listarPedidosPorDentista(dentistaId);
        if (!ativo) return;
        setPedidos(Array.isArray(lista) ? lista : []);
        setErro('');
        setAtualizadoEm(new Date());
      } catch (err) {
        if (ativo && !silencioso) {
          setErro(err instanceof ApiError ? err.mensagens[0] : 'Erro ao carregar pedidos.');
        }
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    function aoVoltarParaAba() {
      if (!document.hidden) buscar(true);
    }

    buscar(false);
    const intervalo = setInterval(() => {
      if (!document.hidden) buscar(true);
    }, INTERVALO_MS);
    document.addEventListener('visibilitychange', aoVoltarParaAba);

    return () => {
      ativo = false;
      clearInterval(intervalo);
      document.removeEventListener('visibilitychange', aoVoltarParaAba);
    };
  }, [dentistaId, tentativa]);

  function tentarNovamente() {
    setErro('');
    setCarregando(true);
    setTentativa((t) => t + 1);
  }

  function handleGrupo(e) {
    const novo = e.target.value;
    setGrupo(novo);
    if (novo && estado && ESTADOS[estado]?.grupo !== novo) setEstado('');
  }

  const opcoesEstado = listaDe(ESTADOS)
    .filter((e) => !grupo || e.grupo === grupo)
    .map((e) => ({ valor: e.valor, rotulo: e.label }));

  const visiveis = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const filtrados = pedidos.filter((p) => {
      if (grupo && ESTADOS[p.estado]?.grupo !== grupo) return false;
      if (estado && p.estado !== estado) return false;
      if (!termo) return true;
      const idStr = p.id != null ? String(p.id).toLowerCase() : '';
      const pacienteStr = (p.nomePaciente ?? '').toLowerCase();
      const tipoStr = (p.tipoProtese ?? '').toLowerCase();
      return idStr.includes(termo) || pacienteStr.includes(termo) || tipoStr.includes(termo);
    });
    return ordenar(filtrados, ordem);
  }, [pedidos, busca, grupo, estado, ordem]);

  const filtrosAtivos = Boolean(busca.trim() || grupo || estado);

  const colunas = [
    { chave: 'id', rotulo: 'Nº', render: (v) => <span className="font-medium">#{v}</span> },
    { chave: 'nomePaciente', rotulo: 'Paciente', render: (v) => v || '—' },
    { chave: 'tipoProtese', rotulo: 'Tipo', render: (v) => labelDe(TIPOS_PROTESE, v) },
    { chave: 'material', rotulo: 'Material', render: (v) => labelDe(MATERIAIS, v) },
    { chave: 'cor', rotulo: 'Cor' },
    { chave: 'estado', rotulo: 'Estado', render: (v) => <EstadoBadge estado={v} /> },
    { chave: 'prioridade', rotulo: 'Prioridade', render: (v) => <PrioridadeBadge prioridade={v} /> },
    {
      chave: 'prazoEntrega',
      rotulo: 'Prazo',
      render: (v, p) => (encerrado(p) ? formatarData(v) : <IndicadorPrazo prazo={v} />),
    },
    { chave: 'dataCriacao', rotulo: 'Criado em', render: (v) => formatarData(v) },
  ];

  const vazioTexto = pedidos.length === 0
    ? 'Você ainda não tem pedidos. Clique em "Novo pedido" para começar.'
    : 'Nenhum pedido corresponde aos filtros selecionados.';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Meus pedidos</h1>
          <p className="text-sm text-muted mt-1">
            Acompanhe o andamento dos seus pedidos
            {atualizadoEm && ` · atualizado às ${horaDe(atualizadoEm)}`}
          </p>
        </div>
        <Link
          to="/app/pedidos/novo"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-accent hover:bg-accent-strong text-white font-medium rounded-lg text-sm transition shadow-card"
        >
          <FilePlus className="w-4 h-4" /> Novo pedido
        </Link>
      </div>

      <Card>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-4">
          <Campo
            label="Buscar"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Nº, paciente ou tipo…"
          />
          <Campo
            label="Grupo"
            tipo="select"
            value={grupo}
            onChange={handleGrupo}
            placeholder="Todos os grupos"
            opcoes={OPCOES_GRUPO}
          />
          <Campo
            label="Estado"
            tipo="select"
            value={estado}
            onChange={(e) => setEstado(e.target.value)}
            placeholder="Todos os estados"
            opcoes={opcoesEstado}
          />
          <Campo
            label="Ordenar por"
            tipo="select"
            value={ordem}
            onChange={(e) => setOrdem(e.target.value)}
            opcoes={OPCOES_ORDENACAO}
          />
        </div>

        {!carregando && !erro && (
          <div className="flex items-center justify-between text-xs text-muted mb-2">
            <span>
              {visiveis.length} de {pedidos.length} {pedidos.length === 1 ? 'pedido' : 'pedidos'}
            </span>
            {filtrosAtivos && (
              <button
                type="button"
                onClick={() => {
                  setBusca('');
                  setGrupo('');
                  setEstado('');
                }}
                className="text-accent hover:underline font-medium"
              >
                Limpar filtros
              </button>
            )}
          </div>
        )}

        <Tabela
          colunas={colunas}
          dados={visiveis}
          carregando={carregando}
          erro={erro}
          vazioTexto={vazioTexto}
          onTentarNovamente={tentarNovamente}
          acoes={(p) => (
            <div className="inline-flex items-center gap-1">
              <Link
                to={`/app/pedidos/${p.id}`}
                title="Ver detalhes"
                aria-label={`Ver detalhes do pedido ${p.id}`}
                className="rounded-lg p-2 text-muted hover:bg-accent-soft hover:text-accent"
              >
                <Eye className="w-4 h-4" />
              </Link>
              {!encerrado(p) && (
                <Link
                  to={`/app/pedidos/${p.id}/editar`}
                  title="Editar"
                  aria-label={`Editar pedido ${p.id}`}
                  className="rounded-lg p-2 text-muted hover:bg-accent-soft hover:text-accent"
                >
                  <Pencil className="w-4 h-4" />
                </Link>
              )}
            </div>
          )}
        />
      </Card>
    </div>
  );
}