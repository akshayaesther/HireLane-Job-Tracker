const styles = {
  error: 'border-red-200 bg-red-50 text-red-800',
  info: 'border-accent-200 bg-accent-50 text-accent-900',
};

export default function Alert({ kind = 'error', children, className = '' }) {
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={`rounded-lg border px-3.5 py-3 text-sm ${styles[kind]} ${className}`}>
      {children}
    </div>
  );
}
