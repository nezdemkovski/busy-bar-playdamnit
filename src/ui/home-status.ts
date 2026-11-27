import { idleTitle } from "./idle-status";
import { anim, text } from "./lib/elements";
import { layer } from "./lib/theme";

export const GAMING_ICON_ASSETS = {
  health: "gaming_health",
  d20: "gaming_d20",
  blade: "gaming_icon",
} as const;
export type GamingIcon = keyof typeof GAMING_ICON_ASSETS;

export type HomeTransition = {
  fromGaming: boolean;
  phase: "cover" | "reveal";
};

export const homeTransitionOverlay = (phase: HomeTransition["phase"]) => ({
  ...anim(`home.transition.${phase}`, `home_${phase}`, 0, 0, layer.scrim),
  loop: false,
});

type HomeStatus = {
  gaming: boolean;
  gamingIcon: GamingIcon;
  animations: boolean;
};

export function homeStatus({ gaming, gamingIcon, animations }: HomeStatus) {
  // The firmware can keep the previous section when a widget ID stays the same.
  const playback = animations ? "" : ".still";
  if (!gaming) {
    return [anim(`home.scene.idle${playback}`, "idle_glow", 0, 0, layer.background + 1), idleTitle];
  }

  const iconInset = gamingIcon === "health" ? 0 : 1;
  return [
    anim(`home.scene.gaming${playback}`, "gaming", 0, 0, layer.background + 1),
    anim(
      `home.gaming.icon.${gamingIcon}${playback}`,
      GAMING_ICON_ASSETS[gamingIcon],
      iconInset,
      iconInset,
      layer.picture,
    ),
    // The font draws its 10-pixel capitals two pixels below the text origin.
    text("home.status", "GAMING", "extra_large", "#FFAE9AFF", 18, 1, layer.content),
  ];
}
