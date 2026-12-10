import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Campo } from './Campo';

export function MotivoDialog({
  titulo,
  descricao,
  campo,
  placeholder,
  max,
  textoConfirmar = 'Confirmar',
  carregando = false,
  erro = '',
  onConfirmar,
  onCancelar,
}) {
  const [texto, setTexto] = useState('');
  const [erroLocal, setErroLocal] = useState('');

  useEffect(() => {
    if (carregando) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onCancelar?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [carregando, onCancelar]);

  function enviar(e) {
    e.preventDefault();
    const limpo = texto.trim();
    if (!limpo) {
      setErroLocal('Informe o texto para continuar.');
      return;
    }
    if (limpo.length > max) {
      setErroLocal(`O texto deve ter no máximo ${max} caracteres.`);
      return;
    }
    setErroLocal('');
    onConfirmar(limpo);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
      onClick={carregando ? undefined : onCancelar}
      role="dialog"
      aria-modal="true"
      aria-labelledby="motivo-dialog-titulo"
    >
      <form
        onSubmit={enviar}
        noValidate
        onClick={(e) => e.stopPropagation()}
        className="bg-card border border-line rounded-2xl shadow-card w-full max-w-md p-6"
      >
        <h3 id="motivo-dialog-titulo" className="text-ink font-semibold text-base">
          {titulo}
        </h3>
        {descricao && <p className="text-muted text-sm mt-2">{descricao}</p>}

        <div className="mt-4">
          <Campo
            label={campo}
            tipo="textarea"
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value);
              if (erroLocal) setErroLocal('');
            }}
            erro={erroLocal || erro}
            placeholder={placeholder}
            maxLength={max}
            linhas={4}
            autoFocus
            obrigatorio
            disabled={carregando}
          />
          <p className="mt-1 text-right text-xs text-muted">
            {texto.length}/{max}
          </p>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button
            type="button"
            onClick={onCancelar}
            disabled={carregando}
            className="px-4 py-2 rounded-lg text-ink border border-line hover:bg-canvas disabled:opacity-60 disabled:cursor-not-allowed"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={carregando || !texto.trim()}
            className="px-4 py-2 rounded-lg text-white inline-flex items-center gap-2 bg-accent hover:bg-accent-strong disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {carregando && <Loader2 className="w-4 h-4 animate-spin" />}
            {carregando ? 'Processando…' : textoConfirmar}
          </button>
        </div>
      </form>
    </div>
  );
}