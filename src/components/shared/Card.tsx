export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-slate-700 bg-slate-900/60 p-6 ${className}`}>{children}</div>;
}

export function CardHeading({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-3 text-2xl font-bold text-slate-50">{children}</h2>;
}
