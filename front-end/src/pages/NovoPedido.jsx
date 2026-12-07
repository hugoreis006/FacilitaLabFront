import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Loader2, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { criarPedido } from '../services/pedidoService';
import { tratarErroDeFormulario } from '../utils/errosApi';
import { mapearErroParaCampoPedido } from '../utils/pedidoErros';
import { TIPOS_PROTESE, MATERIAIS, listaDe } from '../constants/enums';
import { Card } from '../components/Card';
import { Campo } from '../components/Campo';
import { UploadStl } from '../components/UploadStl';
import { useToast } from '../components/Toast';

const COR_MAX = 50;
const OBS_MAX = 500;

function amanha() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}

function validarCor(v) {
  if (!v.trim()) return 'Informe a cor/shade.';
  if (v.length > COR_MAX) return `Cor deve ter no máximo ${COR_MAX} caracteres.`;
  return '';
}

function validarTipo(v) {
  if (!v) return 'Selecione o tipo de prótese.';
  return '';
}

function validarMaterial(v) {
  if (!v) return 'Selecione o material.';
  return '';
}

function validarPrazo(v) {
  if (!v) return 'Informe o prazo de entrega.';
  const data = new Date(v + 'T00:00:00');
  if (Number.isNaN(data.getTime())) return 'Data inválida.';
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  if (data.getTime() <= hoje.getTime()) return 'O prazo deve ser uma data futura (a partir de amanhã).';
  return '';
}

function validarObservacoes(v) {
  if (v && v.length > OBS_MAX) return `Observações devem ter no máximo ${OBS_MAX} caracteres.`;
  return '';
}

export function NovoPedido() {
  const { id: dentistaId } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    cor: '',
    tipoProtese: '',
    material: '',
    prazoEntrega: '',
    observacoes: '',
  });
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [arquivoStl, setArquivoStl] = useState(null);

  const opcoesTipo = listaDe(TIPOS_PROTESE).map((t) => ({ valor: t.valor, rotulo: t.label }));
  const opcoesMaterial = listaDe(MATERIAIS).map((m) => ({ valor: m.valor, rotulo: m.label }));

  function setCampo(chave, valor) {
    setForm((f) => ({ ...f, [chave]: valor }));
    if (erros[chave]) {
      setErros((e) => {
        const copia = { ...e };
        delete copia[chave];
        return copia;
      });
    }
  }

  function handleArquivo(arquivo) {
    setArquivoStl(arquivo);
    if (arquivo && erros.arquivo) {
      setErros((e) => {
        const copia = { ...e };
        delete copia.arquivo;
        return copia;
      });
    }
  }

  function handleChange(chave) {
    return (e) => setCampo(chave, e.target.value);
  }

  function validarTudo() {
    const validacoes = {
      cor: validarCor(form.cor),
      tipoProtese: validarTipo(form.tipoProtese),
      material: validarMaterial(form.material),
      prazoEntrega: validarPrazo(form.prazoEntrega),
      observacoes: validarObservacoes(form.observacoes),
    };
    const novos = {};
    for (const [k, v] of Object.entries(validacoes)) {
      if (v) novos[k] = v;
    }
    if (!arquivoStl) novos.arquivo = 'O arquivo STL é obrigatório.';
    setErros(novos);
    return Object.keys(novos).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErroGeral('');
    if (!validarTudo()) return;

    setEnviando(true);
    try {
      const dados = {
        cor: form.cor.trim(),
        tipoProtese: form.tipoProtese,
        material: form.material,
        prioridade: 'NORMAL',
        prazoEntrega: form.prazoEntrega,
        observacoes: form.observacoes.trim() || null,
        dentistaId,
      };
      await criarPedido(dados, arquivoStl);
      toast.sucesso('Pedido criado com sucesso.');
      navigate('/app/meus-pedidos', { replace: true });
    } catch (err) {
      const { errosPorCampo, erroGeral: geral } = tratarErroDeFormulario(err, mapearErroParaCampoPedido);
      const visiveis = ['cor', 'tipoProtese', 'material', 'prazoEntrega', 'observacoes', 'arquivo'];
      const nosCampos = {};
      const restantes = geral ? [geral] : [];
      Object.entries(errosPorCampo ?? {}).forEach(([campo, msg]) => {
        if (visiveis.includes(campo)) nosCampos[campo] = msg;
        else restantes.push(msg);
      });
      setErros(nosCampos);
      setErroGeral(restantes.join(' '));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <Link to="/app/meus-pedidos" className="inline-flex items-center gap-1 text-sm text-muted hover:text-accent transition-colors mb-2">
          <ArrowLeft className="w-4 h-4" /> Voltar para meus pedidos
        </Link>
        <h1 className="text-2xl font-bold text-ink">Novo pedido</h1>
        <p className="text-sm text-muted mt-1">Preencha os dados e anexe o arquivo STL do scan</p>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <h2 className="text-base font-semibold text-ink mb-4">Dados do pedido</h2>

            {erroGeral && (
              <div className="mb-4 px-4 py-2.5 rounded-lg bg-danger-soft border border-danger-line text-danger text-sm">
                {erroGeral}
              </div>
            )}

            <div className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <Campo
                  label="Cor / Shade"
                  obrigatorio
                  value={form.cor}
                  onChange={handleChange('cor')}
                  erro={erros.cor}
                  placeholder="Ex.: A2"
                  maxLength={COR_MAX}
                  autoFocus
                />
                <Campo
                  label="Prazo de entrega"
                  tipo="date"
                  obrigatorio
                  value={form.prazoEntrega}
                  onChange={handleChange('prazoEntrega')}
                  erro={erros.prazoEntrega}
                  min={amanha()}
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <Campo
                  label="Tipo de prótese"
                  tipo="select"
                  obrigatorio
                  value={form.tipoProtese}
                  onChange={handleChange('tipoProtese')}
                  erro={erros.tipoProtese}
                  placeholder="Selecione um tipo"
                  opcoes={opcoesTipo}
                />
                <Campo
                  label="Material"
                  tipo="select"
                  obrigatorio
                  value={form.material}
                  onChange={handleChange('material')}
                  erro={erros.material}
                  placeholder="Selecione um material"
                  opcoes={opcoesMaterial}
                />
              </div>

              <Campo
                label="Observações"
                tipo="textarea"
                value={form.observacoes}
                onChange={handleChange('observacoes')}
                erro={erros.observacoes}
                placeholder="Detalhes adicionais sobre o pedido (opcional)"
                maxLength={OBS_MAX}
                linhas={4}
              />
            </div>
          </Card>

          <Card>
            <h2 className="text-base font-semibold text-ink mb-4">Arquivo STL</h2>
            <UploadStl modo="criar" podeEnviar onArquivoEnviado={handleArquivo} />
            {erros.arquivo && (
              <p className="text-xs text-danger mt-2">{erros.arquivo}</p>
            )}
            <p className="text-xs text-muted mt-3">
              O scan é obrigatório para enviar o pedido à triagem. Formato aceito: .stl (até 100 MB).
            </p>
          </Card>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 mt-6">
          <Link
            to="/app/meus-pedidos"
            className="px-4 py-2.5 rounded-lg text-ink border border-line hover:bg-canvas text-sm font-medium text-center"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={enviando}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-accent hover:bg-accent-strong disabled:opacity-60 disabled:cursor-not-allowed text-white font-medium rounded-lg text-sm transition shadow-card"
          >
            {enviando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {enviando ? 'Enviando para triagem…' : 'Enviar para triagem'}
          </button>
        </div>
      </form>
    </div>
  );
}