export function CatalogLoading({ detail = false }: { detail?: boolean }) {
  return (
    <div role="status" aria-label="Loading products" className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <span className="sr-only">Loading products...</span>
      {detail ? (
        <div aria-hidden="true" className="grid lg:grid-cols-2 gap-8 motion-safe:animate-pulse">
          <div className="aspect-[3/4] rounded-2xl bg-neutral-100" />
          <div className="space-y-5 py-4">
            <div className="h-8 w-3/4 bg-neutral-100 rounded" />
            <div className="h-5 w-1/3 bg-neutral-100 rounded" />
            <div className="h-24 bg-neutral-100 rounded" />
            <div className="h-12 bg-neutral-100 rounded" />
          </div>
        </div>
      ) : (
        <div aria-hidden="true" className="motion-safe:animate-pulse">
          <div className="h-8 w-48 bg-neutral-100 rounded mb-8" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="rounded-xl border border-neutral-200 overflow-hidden">
                <div className="aspect-[3/4] bg-neutral-100" />
                <div className="p-3 space-y-3">
                  <div className="h-4 w-3/4 rounded bg-neutral-100" />
                  <div className="h-4 w-1/3 rounded bg-neutral-100" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
