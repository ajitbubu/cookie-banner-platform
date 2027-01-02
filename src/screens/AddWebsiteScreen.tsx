import { useState } from "react";
import { isWebAddress } from "../lib/checks";
import { configFor } from "../lib/export";
import { LAWS, lawOf, newRule, type LawKey } from "../laws";
import { Button, Card, TextField, ring } from "../panels/ui";
import { PreviewPane } from "../preview/PreviewPane";
import { VisitorBar, type Device, type PreviewState } from "../preview/VisitorBar";
import { newBanner, type BannerRecord } from "../store/banners";

const hostOf = (url: string) => url.trim().replace(/^https?:\/\//i, "").replace(/\/.*$/, "");

export function AddWebsiteScreen({
  onCreate,
  onCancel,
}: {
  onCreate: (b: BannerRecord) => void;
  onCancel?: () => void;
}) {
  const [step, setStep] = useState<1 | 2>(1);
  const [draft] = useState<BannerRecord>(() => newBanner(""));
  const [siteUrl, setSiteUrl] = useState("");
  const [error, setError] = useState(false);
  const [visitors, setVisitors] = useState<LawKey[]>(["dpdp"]);
  const [at, setAt] = useState(0);
  const [device, setDevice] = useState<Device>("desktop");
  const [view, setView] = useState<PreviewState>("banner");

  const law = visitors[at];
  const spare = (["us", "gdpr", "dpdp", ...LAWS.map((l) => l.key)] as LawKey[]).find((k) => !visitors.includes(k));
  const banner: BannerRecord = {
    ...draft,
    siteUrl: siteUrl.trim(),
    name: hostOf(siteUrl),
    rules: Object.fromEntries(visitors.map((k) => [k, newRule(k)])),
    // Places without a rule get an opt-in one when there is a choice.
    fallback: visitors.find((k) => !lawOf(k).optOut) ?? visitors[0],
  };

  function next() {
    if (!isWebAddress(siteUrl)) return setError(true);
    setStep(2);
  }
  function remove(i: number) {
    setVisitors(visitors.filter((_, j) => j !== i));
    setAt(i < at ? at - 1 : Math.min(at, visitors.length - 2));
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-white px-4 py-3 md:px-8">
        <ol className="flex gap-2">
          {(["Website", "Visitors"] as const).map((label, i) => {
            const on = step === i + 1;
            return (
              <li key={label}>
                <button
                  type="button"
                  aria-current={on ? "step" : undefined}
                  onClick={i === 0 ? () => setStep(1) : next}
                  className={`flex min-h-11 items-center gap-2.5 rounded-btn px-3 font-medium ${on ? "bg-tint text-tint-ink" : "hover:bg-page"}`}
                >
                  <span aria-hidden className={`grid size-6 place-items-center rounded-full text-[13px] ${step > i ? "bg-primary text-white" : "bg-page"}`}>{step > i + 1 ? "✓" : i + 1}</span>
                  {label}
                </button>
              </li>
            );
          })}
        </ol>
        <div className="flex gap-2">
          {onCancel && <Button variant="outline" onClick={onCancel}>Cancel</Button>}
          {step === 2 && <Button onClick={() => onCreate(banner)}>Create Banner</Button>}
        </div>
      </div>

      {step === 1 ? (
        <form
          className="flex flex-col gap-6 px-4 pt-8 pb-12 md:px-8"
          onSubmit={(e) => {
            e.preventDefault();
            next();
          }}
        >
          <div>
            <h1 className="text-[28px] leading-tight font-semibold">Which website needs a banner?</h1>
            <p className="mt-1.5 text-muted">Enter the address. Next, you choose who will see the banner.</p>
          </div>
          <Card>
            <div>
              <TextField
                label="Website address"
                value={siteUrl}
                placeholder="www.example.com"
                onChange={(v) => {
                  setSiteUrl(v);
                  setError(false);
                }}
              />
              {error && <p role="alert" className="mt-1 text-bad-ink">Enter an address like www.example.com.</p>}
            </div>
          </Card>
          <div><Button type="submit">Next: Choose Visitors</Button></div>
        </form>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          <VisitorBar
            law={law}
            rule={banner.rules[law]!}
            laws={LAWS.map((l) => l.key).filter((k) => k === law || !visitors.includes(k))}
            onLaw={(k) => setVisitors(visitors.map((v, i) => (i === at ? k : v)))}
            device={device}
            onDevice={setDevice}
            state={view}
            onState={setView}
          >
            <h1 className="text-2xl font-semibold text-ink">Who will see the banner?</h1>
            <p className="mt-1 text-ink">Add a visitor for each place your customers come from. Select one to see their banner.</p>
            <ul aria-label="Visitors" className="my-4 flex flex-wrap gap-2">
              {visitors.map((k, i) => (
                <li key={k} className={`flex items-center rounded-btn bg-white text-ink ${ring(i === at)}`}>
                  <button type="button" aria-pressed={i === at} onClick={() => setAt(i)} className="min-h-11 rounded-btn px-4 font-medium">{lawOf(k).region}</button>
                  {visitors.length > 1 && (
                    <button type="button" aria-label={`Remove ${lawOf(k).region}`} onClick={() => remove(i)} className="size-11 rounded-btn text-lg">×</button>
                  )}
                </li>
              ))}
              {spare && (
                <li>
                  <Button
                    variant="link"
                    className="px-2"
                    onClick={() => {
                      setVisitors([...visitors, spare]);
                      setAt(visitors.length);
                    }}
                  >
                    Add Another Visitor
                  </Button>
                </li>
              )}
            </ul>
          </VisitorBar>
          <div className="min-h-0 flex-1">
            <PreviewPane config={configFor(banner, law)} hidden={false} state={view} device={device} />
          </div>
        </div>
      )}
    </>
  );
}
