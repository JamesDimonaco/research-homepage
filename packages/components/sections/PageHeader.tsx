interface PageHeaderProps {
  title: string;
  /** One or two sentences under the title. */
  children?: React.ReactNode;
}

/** The title block at the top of a list page. */
export default function PageHeader({ title, children }: PageHeaderProps) {
  return (
    <header className="mb-10 space-y-4 md:mb-12">
      <h1 className="text-4xl font-semibold md:text-5xl">{title}</h1>
      {children && (
        <p className="max-w-[65ch] text-lg leading-relaxed text-muted-foreground">
          {children}
        </p>
      )}
    </header>
  );
}
