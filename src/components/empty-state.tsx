export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-black/15 p-4 text-center">
      <p className="font-medium">{title}</p>
      {children ? <div className="mt-1 text-sm opacity-80">{children}</div> : null}
    </div>
  )
}
