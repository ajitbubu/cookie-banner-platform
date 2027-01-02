import type { CategoryKey, CookieConsentConfig, Labels } from "@ajitbubu/cookie-banner-sdk";
import { CATEGORIES } from "../lib/services";
import { TextField } from "./ui";

export function CategoriesPanel({
  config,
  onChange,
}: {
  config: Partial<CookieConsentConfig>;
  onChange: (patch: Partial<CookieConsentConfig>) => void;
}) {
  const labels = (config.labels ?? {}) as Partial<Labels>;
  const names = (labels.categoryNames ?? {}) as Partial<Record<CategoryKey, string>>;

  // A blank name drops the key: the SDK would show a stored "" as an empty title.
  function setName(key: CategoryKey, value: string) {
    const { [key]: _old, ...rest } = names;
    onChange({ labels: { ...labels, categoryNames: value ? { ...rest, [key]: value } : rest } as Labels });
  }
  function setPurpose(key: CategoryKey, value: string) {
    const categories = { ...config.categories } as CookieConsentConfig["categories"];
    categories[key] = { ...categories[key], cookies: categories[key]?.cookies ?? [], description: value || undefined };
    onChange({ categories });
  }

  return (
    <>
      {CATEGORIES.map(([key, name]) => (
        <fieldset key={key} className="flex flex-col gap-3 border-t border-line pt-4 first-of-type:border-t-0 first-of-type:pt-0">
          <legend className="sr-only">{name}</legend>
          <TextField label={`${name}: name`} value={names[key] ?? ""} placeholder="Standard name" onChange={(v) => setName(key, v)} />
          <TextField label={`${name}: purpose`} rows={2} value={config.categories?.[key]?.description ?? ""} placeholder="Standard wording" onChange={(v) => setPurpose(key, v)} />
        </fieldset>
      ))}
    </>
  );
}
