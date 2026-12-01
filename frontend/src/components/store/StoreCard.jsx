import PropTypes from "prop-types"
import { formatDistancia } from "../../lib/formatters"
import { formatarHorariosSemanais } from "../../lib/horarios"
import { Icon } from "../ui/Icon"

export function StoreCard({ fotoUrl, nome, categoria, distanciaKm, avaliacao, endereco, descricao, abertoAgora, horarioAbertura, horarioFechamento, horariosSemanais, onSelect }) {
  const resumoSemanal = formatarHorariosSemanais(horariosSemanais)
  return (
    <button onClick={onSelect} aria-label={`Ver portfólio de ${nome}`} className="bg-white rounded-xl border border-neutral-200 overflow-hidden text-left hover:shadow-md transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
      <img src={fotoUrl} alt={nome} loading="lazy" className="h-32 w-full object-cover" />
      <div className="p-4">
        <div className="flex items-center gap-2 flex-wrap">
          <h3 className="min-w-0 flex-1 break-words font-semibold">{nome}</h3>
          {abertoAgora === true ? <span className="shrink-0 rounded-full bg-success/10 px-2 py-0.5 text-xs font-bold text-success">Aberto agora</span> : null}
          {abertoAgora === false ? <span className="shrink-0 rounded-full bg-neutral-200 px-2 py-0.5 text-xs font-bold text-neutral-600">Fechado</span> : null}
        </div>
        {descricao ? <p className="text-sm text-neutral-600 line-clamp-2 mt-1">{descricao}</p> : null}
        <p className="text-sm text-neutral-600">{categoria}{distanciaKm != null ? ` • ${formatDistancia(distanciaKm)}` : null}</p>
        {resumoSemanal ? <p className="text-xs text-neutral-500 mt-0.5 line-clamp-1" title={resumoSemanal}>{resumoSemanal}</p> : horarioAbertura && horarioFechamento ? <p className="text-xs text-neutral-500 mt-0.5">{horarioAbertura} às {horarioFechamento}</p> : null}
        {avaliacao != null ? <p className="text-sm mt-1 inline-flex items-center gap-1"><Icon name="star" className="h-4 w-4 text-accent-dark" />{avaliacao}</p> : null}
        {endereco ? <p className="text-sm text-neutral-600 mt-1">{endereco}</p> : null}
      </div>
    </button>
  )
}

StoreCard.propTypes = {
  fotoUrl: PropTypes.string.isRequired,
  nome: PropTypes.string.isRequired,
  categoria: PropTypes.string,
  distanciaKm: PropTypes.number,
  avaliacao: PropTypes.number,
  endereco: PropTypes.string,
  descricao: PropTypes.string,
  abertoAgora: PropTypes.bool,
  horarioAbertura: PropTypes.string,
  horarioFechamento: PropTypes.string,
  horariosSemanais: PropTypes.arrayOf(
    PropTypes.shape({
      dia: PropTypes.number,
      abertura: PropTypes.string,
      fechamento: PropTypes.string,
      ativo: PropTypes.bool,
    })
  ),
  onSelect: PropTypes.func.isRequired,
}
