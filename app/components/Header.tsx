import Link from 'next/link'

interface HeaderProps {
  showBack?: boolean
}

export default function Header({ showBack = false }: HeaderProps) {
  return (
    <header className="bg-slate-900 text-white">
      <div className="max-w-3xl mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-baseline gap-3">
          <h1 className="text-2xl font-bold tracking-tight">rebuttal</h1>
          <span className="text-slate-400 text-sm hidden sm:inline">
            AI-powered chargeback intelligence
          </span>
        </div>
        {showBack && (
          <Link
            href="/"
            className="text-slate-400 hover:text-white text-sm transition-colors"
          >
            ← New Analysis
          </Link>
        )}
      </div>
    </header>
  )
}
