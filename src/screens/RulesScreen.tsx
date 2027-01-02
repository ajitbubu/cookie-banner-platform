import { useState } from "react";
import type { ScreenProps } from "../App";
import { LAWS, lawLabel, lawOf, newRule, ruleWarning, type LawKey, type Rule } from "../laws";
import { Button, DataTable, PageTitle, Select, ToggleRow, ring } from "../panels/ui";

export function RulesScreen({ banner, onMeta, onPreview }: ScreenProps & { onPreview: (k: LawKey) => void }) {
  const [editing, setEditing] = useState<LawKey | null>(null);
  const { rules, fallback } = banner;
  const keys = Object.keys(rules) as LawKey[];
  const rule = editing && rules[editing];
  const law = editing && lawOf(editing);

  const set = (k: LawKey, patch: Partial<Rule>) => onMeta({ rules: { ...rules, [k]: { ...rules[k]!, ...patch } } });
  function add(k: LawKey) {
    onMeta({ rules: { ...rules, [k]: newRule(k) } });
    setEditing(k);
  }
  function remove(k: LawKey) {
    const { [k]: _gone, ...left } = rules;
    onMeta({ rules: left, fallback: fallback === k ? (Object.keys(left)[0] as LawKey) : fallback });
    setEditing(null);
  }
  const option = (label: string, hint: string, on: boolean, pick: () => void) => (
    <button type="button" aria-pressed={on} onClick={pick} className={`block w-full rounded-btn bg-white p-3.5 text-left ${ring(on)}`}>
      <strong className="block font-semibold">{label}</strong>
      {hint}
    </button>
  );

  return (
    <>
      <PageTitle title="Rules by location" sub="Each visitor gets the rule for the place they are in. Ask your legal team to confirm every rule." />
      <div className="flex flex-col items-start gap-6 xl:flex-row">
        <div className="flex w-full min-w-0 flex-1 flex-col gap-4">
          <DataTable
            columns={["Visitors In", "Law", "First Visit", "Optional Cookies", ""]}
            rows={keys.map((k) => {
              const { region, name } = lawOf(k);
              return {
                key: k,
                cells: [
                  <strong className="font-semibold">{region}</strong>,
                  name,
                  rules[k]!.show ? "Shows the banner" : "Hidden until asked",
                  rules[k]!.start ? "Start on" : "Start off",
                  <span className="flex gap-4">
                    <Button variant="link" aria-label={`Edit rule for ${region}`} onClick={() => setEditing(k)}>Edit</Button>
                    <Button variant="link" aria-label={`Preview the banner in ${region}`} onClick={() => onPreview(k)}>Preview</Button>
                  </span>,
                ],
              };
            })}
          />
          <section className="grid gap-5 rounded-card border border-line bg-white p-5 md:grid-cols-2">
            <div>
              <h2 className="mb-1.5 font-medium">Add a location</h2>
              <Select<LawKey>
                label="Add a location"
                value=""
                onChange={add}
                options={[["" as LawKey, "Select"], ...LAWS.filter((l) => !rules[l.key]).map((l): [LawKey, string] => [l.key, lawLabel(l)])]}
              />
            </div>
            <div>
              <h2 className="mb-1.5 font-medium">Everywhere else uses the rule for</h2>
              <Select<LawKey> label="Rule for everywhere else" value={fallback} onChange={(k) => onMeta({ fallback: k })} options={keys.map((k) => [k, lawLabel(lawOf(k))])} />
            </div>
          </section>
          <p className="text-muted">
            The banner works out the place from the time zone on the visitor's device. It can be wrong for travellers or unusual settings. Anyone it can't place gets the rule for everywhere else.
          </p>
        </div>
        {rule && law && (
          <section aria-label="Edit rule" className="flex w-full flex-col gap-5 rounded-card border border-line bg-white p-5 xl:w-[340px] xl:shrink-0">
            <div>
              <h2 className="text-lg font-semibold">{law.region}</h2>
              <p className="text-muted">{law.name}. {law.sum}</p>
            </div>
            <div role="group" aria-label="On the first visit" className="flex flex-col gap-2">
              <h3 className="font-medium">On the first visit</h3>
              {option("Show the banner", "Visitors are asked straight away.", rule.show, () => set(law.key, { show: true }))}
              {option("Hide it until asked", "Visitors open it with the cookie button.", !rule.show, () => set(law.key, { show: false }))}
            </div>
            <div role="group" aria-label="Before the visitor chooses" className="flex flex-col gap-2">
              <h3 className="font-medium">Before the visitor chooses</h3>
              {option("Optional cookies start off", "Google tags wait until they agree.", !rule.start, () => set(law.key, { start: false }))}
              {option("Optional cookies start on", "They run until the visitor opts out.", rule.start, () => set(law.key, { start: true }))}
            </div>
            <ToggleRow label="Respect browser privacy signals" hint="Treat Global Privacy Control as a rejection." checked={rule.gpc} onChange={(gpc) => set(law.key, { gpc })} />
            {ruleWarning(law.key, rule) && <p role="status" className="rounded-lg bg-warn-bg p-3 text-warn-ink">{ruleWarning(law.key, rule)}</p>}
            <div className="flex items-center justify-between gap-3">
              {keys.length > 1 ? <Button variant="danger" onClick={() => remove(law.key)}>Remove Location</Button> : <span />}
              <Button onClick={() => setEditing(null)}>Done</Button>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
