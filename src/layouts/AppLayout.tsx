import type { ReactNode } from 'react'

interface Props {
  children: ReactNode
}

export default function AppLayout({ children }: Props) {
  return (
    <div className="min-h-screen bg-background text-text flex flex-col">
      {children}
    </div>
  )
}
