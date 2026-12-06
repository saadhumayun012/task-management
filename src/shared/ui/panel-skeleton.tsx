/** Loading state for list-style modal panels (Notifications, Trash). */
export function PanelSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" aria-label={label} className="flex animate-pulse flex-col gap-4 p-7">
      <div className="h-6 w-36 rounded-lg bg-sunken" />
      <div className="h-14 rounded-2xl bg-sunken" />
      <div className="h-10 rounded-xl bg-sunken" />
    </div>
  )
}
