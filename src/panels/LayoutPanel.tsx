import { useState } from "react";
import { DEFAULT_TITLE } from "../laws";
import type { BannerRecord } from "../store/banners";
import { Button, Choices, TextField } from "./ui";

const MAX_KB = 100; // the logo is saved in the browser and inside the downloaded file
const TYPES = ["image/png", "image/jpeg", "image/svg+xml", "image/webp"];

export function LayoutPanel({ banner, onMeta }: { banner: BannerRecord; onMeta: (patch: Partial<BannerRecord>) => void }) {
  const [error, setError] = useState("");

  function pick(file: File | undefined) {
    if (!file) return;
    if (!TYPES.includes(file.type)) return setError("Choose a PNG, JPG, SVG or WebP image.");
    if (file.size > MAX_KB * 1024) return setError(`Choose an image smaller than ${MAX_KB} KB.`);
    setError("");
    const reader = new FileReader();
    reader.onload = () => onMeta({ logo: reader.result as string });
    reader.onerror = () => setError("This image could not be read. Try another one.");
    reader.readAsDataURL(file);
  }

  return (
    <>
      <Choices<"simple" | "detailed">
        label="Banner layout"
        value={banner.layout ?? "simple"}
        onChange={(v) => onMeta({ layout: v === "detailed" ? v : undefined })}
        options={[["simple", "Simple"], ["detailed", "Detailed"]]}
      />
      {banner.layout === "detailed" && (
        <>
          <p className="text-muted">Visitors can switch categories in the banner itself, and see every cookie under Show details. Works with the Download install only.</p>
          <TextField label="Heading" value={banner.title ?? ""} placeholder={DEFAULT_TITLE} onChange={(v) => onMeta({ title: v || undefined })} />
          <div>
            <label htmlFor="logo" className="mb-1.5 block font-medium">Logo</label>
            {banner.logo && (
              <div className="mb-2 flex items-center gap-4">
                <img src={banner.logo} alt="Your logo" className="h-12 max-w-40 rounded border border-line object-contain p-1" />
                <Button variant="danger" onClick={() => onMeta({ logo: undefined })}>Remove Logo</Button>
              </div>
            )}
            <input
              id="logo"
              type="file"
              accept={TYPES.join(",")}
              aria-describedby="logo-hint"
              onChange={(e) => {
                pick(e.target.files?.[0]);
                e.target.value = ""; // so the same file can be picked again
              }}
              className="w-full text-sm file:mr-3 file:min-h-11 file:rounded-btn file:border file:border-solid file:border-line file:bg-white file:px-4 file:font-medium"
            />
            <p id="logo-hint" className="mt-1 text-[13px] text-muted">PNG, JPG, SVG or WebP, up to {MAX_KB} KB.</p>
            {error && <p role="alert" className="mt-1 text-bad-ink">{error}</p>}
          </div>
        </>
      )}
    </>
  );
}
