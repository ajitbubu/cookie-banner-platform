import type { CookieConsentConfig, Labels } from "@ajitbubu/cookie-banner-sdk";
import { TextField } from "./ui";

const FIELDS: { key: keyof Labels; label: string; placeholder: string; rows?: number }[] = [
  { key: "bannerText", label: "Banner message", placeholder: "We use cookies to improve your experience. Choose which categories to allow.", rows: 5 },
  { key: "acceptAll", label: "Accept button", placeholder: "Accept All" },
  { key: "rejectAll", label: "Reject button", placeholder: "Reject All" },
  { key: "preferences", label: "Preferences button", placeholder: "Preferences" },
  { key: "savePreferences", label: "Save choices button", placeholder: "Save Preferences" },
  { key: "modalTitle", label: "Preferences title", placeholder: "Cookie Preferences" },
];

export function TextPanel({
  config,
  defaults,
  onChange,
}: {
  defaults: Partial<Labels>; // wording the current visitor's law uses when a field is blank
  config: Partial<CookieConsentConfig>;
  onChange: (patch: Partial<CookieConsentConfig>) => void;
}) {
  const labels = (config.labels ?? {}) as Partial<Labels>;
  // A blank field drops the key: the SDK would show a stored "" as an empty label.
  const set = (key: keyof Labels, value: string) => {
    const { [key]: _old, ...rest } = labels;
    onChange({ labels: (value ? { ...rest, [key]: value } : rest) as Labels });
  };

  return (
    <>
      {FIELDS.map((f) => (
        <TextField
          key={f.key}
          label={f.label}
          rows={f.rows}
          value={(labels[f.key] as string) ?? ""}
          placeholder={(defaults[f.key] as string) ?? f.placeholder}
          onChange={(v) => set(f.key, v)}
        />
      ))}
      <TextField
        label="Privacy policy link"
        hint="Shown in the preferences window."
        value={config.policyUrl ?? ""}
        placeholder="https://example.com/privacy"
        onChange={(v) => onChange({ policyUrl: v || undefined })}
      />
    </>
  );
}
