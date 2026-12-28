/**
 * Header block used on top of interior pages (Dashboard, History, About).
 * A small component but centralizing it keeps the eyebrow/title/subtitle
 * treatment identical everywhere.
 */
export function PageHeader({
  eyebrow,
  title,
  description,
  trailing,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  trailing?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
      <div>
        {eyebrow && (
          <div className="text-xs font-mono uppercase tracking-wide text-cyber-cyan">
            {eyebrow}
          </div>
        )}
        <h1 className="mt-2 text-4xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="text-muted-foreground mt-1">{description}</p>}
      </div>
      {trailing}
    </div>
  );
}
