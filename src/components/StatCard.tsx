interface Props {
  label: string
  value: number | string
  icon: React.ReactNode
  accent?: boolean
  active?: boolean
  onClick?: () => void
}

export default function StatCard({ label, value, icon, accent, active, onClick }: Props) {
  const clickable = !!onClick
  return (
    <div
      onClick={onClick}
      className={`bg-card border rounded-card p-4 flex items-center gap-4 transition-colors ${
        active
          ? 'border-primary ring-1 ring-primary/40'
          : accent
          ? 'border-primary/40'
          : 'border-border'
      } ${clickable ? 'cursor-pointer hover:border-primary/60' : ''}`}
    >
      <div className={`p-2.5 rounded-xl ${active || accent ? 'bg-primary/15 text-primary' : 'bg-border/60 text-subtext'}`}>
        {icon}
      </div>
      <div>
        <p className="text-subtext text-xs mb-0.5">{label}</p>
        <p className="text-text text-xl font-semibold">{value}</p>
      </div>
    </div>
  )
}
