export function Logo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const sizes = { sm: 'text-lg', md: 'text-xl', lg: 'text-3xl' }
  const iconSizes = { sm: 'w-6 h-6', md: 'w-8 h-8', lg: 'w-10 h-10' }

  return (
    <div className="flex items-center gap-2">
      <svg className={iconSizes[size]} viewBox="0 0 40 40" fill="none">
        <defs>
          <linearGradient id="cloudGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </linearGradient>
        </defs>
        <path
          d="M30 26H10a8 8 0 01-1.5-15.86A10 10 0 0128.5 18H30a6 6 0 010 12z"
          fill="url(#cloudGrad)"
        />
      </svg>
      <span className={`font-bold ${sizes[size]} cb-gradient-text`}>Cloudberry</span>
    </div>
  )
}
