import { useState } from "react";
import { isWebAddress } from "../lib/checks";
import { DEFAULT_PAGE_THEME } from "../pageThemes";
import { PageThemePicker } from "../panels/PageThemePanel";
import { TemplatesPanel } from "../panels/TemplatesPanel";
import { Button, Card, TextField } from "../panels/ui";
import { newBanner, type BannerRecord } from "../store/banners";

const hostOf = (url: string) => url.trim().replace(/^https?:\/\//i, "").replace(/\/.*$/, "");

export function AddWebsiteScreen({
  onCreate,
  onCancel,
}: {
  onCreate: (b: BannerRecord) => void;
  onCancel?: () => void;
}) {
  const [draft, setDraft] = useState<BannerRecord>(() => newBanner(""));
  const [error, setError] = useState(false);

  function create() {
    const siteUrl = draft.siteUrl?.trim();
    if (!siteUrl || !isWebAddress(siteUrl)) {
      setError(true);
      return;
    }
    onCreate({ ...draft, siteUrl, name: draft.name.trim() || hostOf(siteUrl) });
  }

  return (
    <form
      className="mx-auto flex w-full max-w-[760px] flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        create();
      }}
    >
      <div>
        <h1 className="text-[32px] leading-tight font-semibold">Which website needs a banner?</h1>
        <p className="mt-2 text-base text-muted">
          Answer these to start, then change anything in the editor. Your work stays in this browser.
        </p>
      </div>
      <Card>
        <div>
          <TextField
            label="Website address"
            value={draft.siteUrl ?? ""}
            placeholder="www.example.com"
            onChange={(siteUrl) => {
              setDraft((d) => ({ ...d, siteUrl }));
              setError(false);
            }}
          />
          {error && <p role="alert" className="mt-1 text-bad-ink">Enter an address like www.example.com.</p>}
        </div>
        <TextField
          label="Name (optional)"
          hint="Only you see this. Leave blank to use the address."
          value={draft.name}
          onChange={(name) => setDraft((d) => ({ ...d, name }))}
        />
      </Card>
      <Card title="Choose a starting banner" sub="Ask your legal team which one fits your visitors.">
        <TemplatesPanel
          config={draft.config}
          onChange={(patch) => setDraft((d) => ({ ...d, config: { ...d.config, ...patch } }))}
        />
      </Card>
      <Card title="What does your website look like?" sub="The preview uses this, so you can judge the two together.">
        <PageThemePicker
          value={draft.pageTheme ?? DEFAULT_PAGE_THEME}
          onChange={(pageTheme) => setDraft((d) => ({ ...d, pageTheme }))}
        />
      </Card>
      <div className="flex justify-end gap-2">
        {onCancel && <Button variant="outline" onClick={onCancel}>Cancel</Button>}
        <Button type="submit">Create Banner</Button>
      </div>
    </form>
  );
}
