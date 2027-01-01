import { useRef } from "react";
import { getChecks } from "../lib/checks";
import { Badge, Button, PageTitle } from "../panels/ui";
import type { BannerRecord } from "../store/banners";

export function WebsitesScreen({
  banners,
  importError,
  onOpen,
  onAdd,
  onDelete,
  onImport,
}: {
  banners: BannerRecord[];
  importError: string | null;
  onOpen: (id: string) => void;
  onAdd: () => void;
  onDelete: (id: string) => void;
  onImport: (f: File) => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  return (
    <>
      <PageTitle
        title="Websites"
        sub="Every website you have a banner for, and what each one still needs."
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
      <ul className="overflow-hidden rounded-card border border-line bg-white">
        {banners.map((b) => {
          const todo = getChecks(b).filter((c) => !c.ok);
          return (
            <li key={b.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line px-5 py-2.5 first:border-t-0">
              <span className="min-w-0 flex-1 basis-52">
                <strong className="block font-semibold break-words">{b.name}</strong>
                <span className="text-muted break-words">
                  {b.siteUrl ? `${b.siteUrl} · ` : ""}Edited {new Date(b.updatedAt).toLocaleDateString()}
                </span>
              </span>
              <Badge tone={todo.some((c) => c.tone === "bad") ? "bad" : todo.length ? "warn" : "ok"}>
                {todo.length ? `${todo.length} to Do` : "Ready"}
              </Badge>
              <Button variant="link" aria-label={`Open ${b.name}`} className="px-2" onClick={() => onOpen(b.id)}>Open</Button>
              <Button
                variant="danger"
                aria-label={`Delete ${b.name}`}
                className="px-2"
                onClick={() => {
                  if (window.confirm(`Delete "${b.name}"? This can't be undone.`)) onDelete(b.id);
                }}
              >
                Delete
              </Button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
