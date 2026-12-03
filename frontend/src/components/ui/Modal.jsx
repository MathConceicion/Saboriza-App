import { useEffect } from "react"
import PropTypes from "prop-types"
import { Icon } from "./Icon"

export function Modal({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return

    function fecharComEscape(event) {
      if (event.key === "Escape") onClose()
    }

    document.addEventListener("keydown", fecharComEscape)
    return () => document.removeEventListener("keydown", fecharComEscape)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <button aria-label="Fechar" onClick={onClose} className="absolute inset-0 bg-neutral-900/50" />
      <div className="relative max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-4 shadow-lg sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 className="min-w-0 break-words pr-2 text-lg font-semibold sm:text-xl">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-neutral-600 hover:bg-neutral-100 hover:text-primary"
          >
            <Icon name="x" className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

Modal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  title: PropTypes.string.isRequired,
  children: PropTypes.node.isRequired,
}
