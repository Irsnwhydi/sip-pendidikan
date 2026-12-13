/** Transisi halus lewat CSS (tanpa pustaka animasi). Otomatis dimatikan oleh aturan prefers-reduced-motion di globals.css. */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return <div className="animate-in fade-in-0 slide-in-from-bottom-1 duration-200">{children}</div>;
}
