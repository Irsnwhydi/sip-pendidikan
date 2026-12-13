import { Breadcrumb, type Crumb } from "./Breadcrumb";

export function PageHeader({ title, description, breadcrumb, actions, noPrint }: { noPrint?: boolean; title: string; description?: string; breadcrumb?: Crumb[]; actions?: React.ReactNode }) {
  return (
    <div className={`mb-6 flex flex-col gap-3 rounded-lg border border-white/70 bg-white/90 px-5 py-4 shadow-card sm:flex-row sm:items-end sm:justify-between${noPrint ? " no-print" : ""}`}>
      <div className="space-y-1">
        {breadcrumb && <Breadcrumb items={breadcrumb} />}
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="no-print flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
