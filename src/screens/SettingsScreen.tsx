import type { ScreenProps } from "../App";
import { isWebAddress } from "../lib/checks";
import { Card, PageTitle, TextField, ToggleRow } from "../panels/ui";

export function SettingsScreen({ banner, onConfig, onMeta }: ScreenProps) {
  const { config } = banner;
  const gtm = {
    consentMode: config.gtm?.consentMode ?? true,
    dataLayerEvent: config.gtm?.dataLayerEvent ?? "cookie_consent_update",
  };
  const badAddress = !!banner.siteUrl && !isWebAddress(banner.siteUrl);
  return (
    <>
      <PageTitle title="Settings" sub="Where the banner belongs, and how it works with your Google tags." />
      <Card title="Website">
        <TextField label="Banner name" value={banner.name} onChange={(name) => onMeta({ name })} />
        <div>
          <TextField label="Website address" value={banner.siteUrl ?? ""} placeholder="www.example.com" onChange={(v) => onMeta({ siteUrl: v || undefined })} />
          {badAddress && <p role="alert" className="mt-1 text-bad-ink">Enter an address like www.example.com.</p>}
        </div>
      </Card>
      <Card title="Privacy">
        <ToggleRow
          label="Respect browser privacy signals"
          hint="Turn marketing off by default for visitors who send Global Privacy Control."
          checked={config.honorGpc ?? true}
          onChange={(honorGpc) => onConfig({ honorGpc })}
        />
      </Card>
      <Card title="Google tags" sub="Tell Google what each visitor allowed.">
        <ToggleRow
          label="Google Consent Mode v2"
          hint="Google tags wait for the visitor's choice."
          checked={gtm.consentMode}
          onChange={(consentMode) => onConfig({ gtm: { ...gtm, consentMode } })}
        />
        <TextField
          label="Tag Manager container ID"
          hint="Only used by the CDN snippet on the Install screen. Leave blank if you don't use Tag Manager."
          value={banner.gtmContainerId ?? ""}
          placeholder="GTM-XXXXXXX"
          onChange={(v) => onMeta({ gtmContainerId: v || undefined })}
        />
        <TextField
          label="Event name"
          hint="The dataLayer event sent after each choice."
          value={gtm.dataLayerEvent}
          onChange={(dataLayerEvent) => onConfig({ gtm: { ...gtm, dataLayerEvent } })}
        />
      </Card>
    </>
  );
}
