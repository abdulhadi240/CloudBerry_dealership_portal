'use client'

interface SubmitButtonProps {
  loading: boolean
  label: string
  className?: string
  disabled?: boolean
  onClick?: () => void
  type?: 'submit' | 'button'
}

export function SubmitButton({
  loading,
  label,
  className = '',
  disabled,
  onClick,
  type = 'submit',
}: SubmitButtonProps) {
  return (
    <button
      type={type}
      disabled={loading || disabled}
      onClick={onClick}
      className={`relative cursor-pointer disabled:cursor-not-allowed ${className}`}
    >
      {/* Label — invisible when loading so width stays locked */}
      <span className={`transition-opacity duration-150 ${loading ? 'opacity-0' : 'opacity-100'}`}>
        {label}
      </span>

      {/* Spinner — absolutely centred, only visible when loading */}
      {loading && (
        <span className="absolute inset-0 flex items-center justify-center">
          <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-30" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        </span>
      )}
    </button>
  )
}
