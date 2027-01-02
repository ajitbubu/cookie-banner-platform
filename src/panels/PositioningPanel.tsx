import type { CookieConsentConfig, BannerPosition, ButtonPosition, Position } from "@ajitbubu/cookie-banner-sdk";
import { Choices } from "./ui";

type Props = {
  config: Partial<CookieConsentConfig>;
  onChange: (patch: Partial<CookieConsentConfig>) => void;
};

const DEFAULT: Position = { banner: "bottom", button: "bottom-left" };

export function BannerPositionPanel({ config, onChange }: Props) {
  const pos = { ...DEFAULT, ...config.position };
  return (
    <Choices<BannerPosition>
      label="Banner position"
      value={pos.banner}
      onChange={(banner) => onChange({ position: { ...pos, banner } })}
      options={[
        ["bottom", "Bottom"],
        ["top", "Top"],
      ]}
    />
  );
}

export function ButtonPositionPanel({ config, onChange }: Props) {
  const pos = { ...DEFAULT, ...config.position };
  return (
    <Choices<ButtonPosition>
      label="Cookie button corner"
      value={pos.button}
      onChange={(button) => onChange({ position: { ...pos, button } })}
      options={[
        ["top-left", "Top Left"],
        ["top-right", "Top Right"],
        ["bottom-left", "Bottom Left"],
        ["bottom-right", "Bottom Right"],
      ]}
    />
  );
}
