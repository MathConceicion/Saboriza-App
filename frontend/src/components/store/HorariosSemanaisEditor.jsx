import PropTypes from "prop-types"
import { Button } from "../ui/Button"
import { Input } from "../ui/Input"
import { DIAS_SEMANA, criarDia, rotuloDiaLongo } from "../../lib/horarios"

export function HorariosSemanaisEditor({ dias, onChange, erros }) {
  function alterar(indice, campo, valor) {
    onChange(dias.map((entrada, posicao) => (posicao === indice ? { ...entrada, [campo]: valor } : entrada)))
  }

  function adicionarDia() {
    const disponivel = DIAS_SEMANA.find((entrada) => !dias.some((existente) => existente.dia === entrada.dia))
    if (!disponivel) return
    onChange([...dias, criarDia(disponivel.dia)].sort((a, b) => a.dia - b.dia))
  }

  function removerDia(indice) {
    onChange(dias.filter((_, posicao) => posicao !== indice))
  }

  return (
    <fieldset className="space-y-3">
      <legend className="text-base font-semibold">Horários de funcionamento</legend>
      <p className="text-sm text-neutral-600">Defina um horário por dia. Desmarque o dia para ficar fechado.</p>
      {dias.map((entrada, indice) => (
        <div key={`${entrada.dia}-${indice}`} className="rounded-xl border border-neutral-200 p-3 space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] gap-2 items-center">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={entrada.ativo}
                onChange={(evento) => alterar(indice, "ativo", evento.target.checked)}
                aria-label={`Ativo ${rotuloDiaLongo(entrada.dia)}`}
                className="h-4 w-4 accent-primary"
              />
              <span>{rotuloDiaLongo(entrada.dia)}</span>
            </label>
            <Button type="button" variant="ghost" size="sm" onClick={() => removerDia(indice)} aria-label={`Remover ${rotuloDiaLongo(entrada.dia)}`}>
              Remover
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Input
              id={`abertura-${entrada.dia}-${indice}`}
              type="time"
              value={entrada.abertura ?? ""}
              onChange={(evento) => alterar(indice, "abertura", evento.target.value)}
              aria-label={`Abertura ${rotuloDiaLongo(entrada.dia)}`}
              disabled={!entrada.ativo}
            />
            <Input
              id={`fechamento-${entrada.dia}-${indice}`}
              type="time"
              value={entrada.fechamento ?? ""}
              onChange={(evento) => alterar(indice, "fechamento", evento.target.value)}
              aria-label={`Fechamento ${rotuloDiaLongo(entrada.dia)}`}
              disabled={!entrada.ativo}
            />
          </div>
          {erros?.[indice] ? <p className="text-danger text-sm" aria-live="polite">{erros[indice]}</p> : null}
        </div>
      ))}
      <Button type="button" variant="secondary" size="sm" onClick={adicionarDia} disabled={dias.length >= 7}>
        Adicionar dia
      </Button>
      {erros?._global ? <p className="text-danger text-sm" aria-live="polite">{erros._global}</p> : null}
    </fieldset>
  )
}

HorariosSemanaisEditor.propTypes = {
  dias: PropTypes.arrayOf(
    PropTypes.shape({
      dia: PropTypes.number.isRequired,
      abertura: PropTypes.string.isRequired,
      fechamento: PropTypes.string.isRequired,
      ativo: PropTypes.bool.isRequired,
    })
  ).isRequired,
  onChange: PropTypes.func.isRequired,
  erros: PropTypes.object,
}
