import { useUi } from "../../context/UiContext"

const typeClasses = {
  success: "bg-success text-white",
  danger: "bg-danger text-white",
  warning: "bg-warning text-white",
  info: "bg-info text-white",
}

export function Toast() {
  const { toast } = useUi()
  if (!toast) return null
  return (
    <div aria-live="polite" className={["fixed bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] left-4 right-4 z-50 max-w-md rounded-xl px-4 py-3 text-sm font-semibold shadow-lg sm:left-1/2 sm:right-auto sm:-translate-x-1/2 lg:bottom-4", typeClasses[toast.type] ?? typeClasses.success].join(" ")}>
      {toast.message}
    </div>
  )
}
