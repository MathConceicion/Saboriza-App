import PropTypes from "prop-types"
import { KPI_TONES } from "../../lib/dashboard"

export function KpiCard({ titulo, valor, variacao, tone, icon }) {
  return (
    <div className={["rounded-xl p-5 flex items-center justify-between shadow-sm", KPI_TONES[tone]].join(" ")}>
      <div className="min-w-0">
        <p className="break-words text-sm opacity-90">{titulo}</p>
        <p className="mt-1 truncate text-2xl font-bold">{valor}</p>
        {variacao ? <p className="mt-1 break-words text-xs opacity-80">{variacao}</p> : null}
      </div>
      <div className="shrink-0 rounded-full bg-white/20 p-3">{icon}</div>
    </div>
  )
}

KpiCard.propTypes = {
  titulo: PropTypes.string.isRequired,
  valor: PropTypes.string.isRequired,
  variacao: PropTypes.string,
  tone: PropTypes.oneOf(["blue", "green", "red", "orange"]).isRequired,
  icon: PropTypes.node,
}
