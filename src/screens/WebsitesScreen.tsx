import { useRef } from "react";
import { getChecks, type Check } from "../lib/checks";
import { Badge, Button, DataTable, PageTitle, RowButton } from "../panels/ui";
import type { BannerRecord } from "../store/banners";

export function WebsitesScreen({
  banners,
  importError,
  onOpen,
  onFix,
  onAdd,
  onDelete,
  onImport,
}: {
  banners: BannerRecord[];
  importError: string | null;
  onOpen: (id: string) => void;
  onFix: (id: string, check: Check["id"]) => void;
  onAdd: () => void;
  onDelete: (id: string) => void;
  onImport: (f: File) => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const todoOf = (b: BannerRecord) => getChecks(b).filter((c) => !c.ok);
  // The most serious open item of each website.
  const attention = banners.flatMap((b) => {
    const todo = todoOf(b);
    const top = todo.find((c) => c.tone === "bad") ?? todo[0];
    return top ? [{ b, top }] : [];
  });
  return (
    <>
      <PageTitle
        title="Websites"
        sub="Every website that uses your banner, and what each one needs from you."
        action={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => fileInput.current?.click()}>Import</Button>
            <Button onClick={onAdd}>Add Website</Button>
          </div>
        }
      />
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        aria-label="Import a banner file"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onImport(f);
          e.target.value = "";
        }}
      />
      {importError && <p role="alert" className="rounded-lg bg-bad-bg p-3 text-bad-ink">{importError}</p>}
      {attention.length > 0 && (
        <section className="overflow-hidden rounded-card border border-line bg-white">
          <h2 className="px-5 py-4 text-base font-semibold">Needs your attention</h2>
          {attention.map(({ b, top }) => (
            <RowButton key={b.id} text={b.name} why={top.why} onClick={() => onFix(b.id, top.id)} badge={<Badge tone={top.tone}>{top.todo}</Badge>} />
          ))}
        </section>
      )}
      <DataTable
        columns={["Website", "Banner", "Locations", "Edited", ""]}
        rows={banners.map((b) => {
          const todo = todoOf(b);
          const places = Object.keys(b.rules).length;
          return {
            key: b.id,
            cells: [
              <span className="min-w-0 max-md:text-right">
                <strong className="block font-semibold break-words">{b.name}</strong>
                {b.siteUrl && b.siteUrl !== b.name && <span className="break-words text-muted">{b.siteUrl}</span>}
              </span>,
              <Badge tone={todo.some((c) => c.tone === "bad") ? "bad" : todo.length ? "warn" : "ok"}>{todo.length ? `${todo.length} to Do` : "Ready"}</Badge>,
              `${places} ${places === 1 ? "location" : "locations"}`,
              new Date(b.updatedAt).toLocaleDateString(),
              <span className="flex gap-4">
                <Button variant="link" aria-label={`Open ${b.name}`} onClick={() => onOpen(b.id)}>Open</Button>
                <Button
                  variant="danger"
                  aria-label={`Delete ${b.name}`}
                  onClick={() => {
                    if (window.confirm(`Delete "${b.name}"? This can't be undone.`)) onDelete(b.id);
                  }}
                >
                  Delete
                </Button>
              </span>,
            ],
          };
        })}
      />
    </>
  );
}
