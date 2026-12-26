import Spinner from './Spinner.jsx';

const variants = {
  primary: 'bg-accent-700 text-white hover:bg-accent-800 disabled:hover:bg-accent-700',
  secondary: 'border border-stone-300 bg-white text-stone-800 hover:bg-stone-100 disabled:hover:bg-white',
  ghost: 'text-stone-700 hover:bg-stone-200/70 disabled:hover:bg-transparent',
  danger: 'bg-red-700 text-white hover:bg-red-800 disabled:hover:bg-red-700',
};

/**
 * `loading` shows a spinner and disables the button, so a form cannot be submitted twice.
 */
export default function Button({
  variant = 'primary',
  loading = false,
  disabled = false,
  className = '',
  children,
  ...props
}) {
  return (
    <button
      type="button"
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-base font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${className}`}
    >
      {loading && <Spinner className="h-4 w-4" />}
      {children}
    </button>
  );
}
