/* Instant skeleton for every navigation inside (app) — without this, a click
   on the nav gives zero feedback until the server finishes fetching. */
export default function Loading() {
  return (
    <div aria-busy className="mx-auto max-w-4xl space-y-6">
      <div className="space-y-2">
        <div className="h-8 w-56 animate-pulse rounded-(--radius) bg-border/70" />
        <div className="h-4 w-36 animate-pulse rounded-(--radius) bg-border/50" />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-(--radius) border border-border bg-surface"
          />
        ))}
      </div>
      <div className="h-48 animate-pulse rounded-(--radius) border border-border bg-surface" />
    </div>
  );
}
