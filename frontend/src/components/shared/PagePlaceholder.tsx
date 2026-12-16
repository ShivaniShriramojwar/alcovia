type PagePlaceholderProps = {
  title: string;
  description?: string;
};

export function PagePlaceholder({ title, description }: PagePlaceholderProps) {
  return (
    <main className="min-h-screen p-8">
      <h1 className="text-2xl font-semibold">{title}</h1>

      <p className="mt-2 text-muted-foreground">
        {description ?? "This page will be implemented soon."}
      </p>
    </main>
  );
}
