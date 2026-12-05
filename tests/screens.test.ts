import { describe, expect, test } from "vitest";
import { draw, prioritizeFriends, screenCount, type Tab, type View } from "../src/screens";
import type { Friend, Now, Sales } from "../src/steam";
import type { Element } from "../src/ui/lib/screen";

const NUMBERS = ["x", "y", "width", "height", "z_index", "radius", "border_width", "opacity"];

function problems(elements: Element[]): string[] {
  const out: string[] = [];
  const ids = new Set<string>();
  for (const e of elements) {
    const r = e as unknown as Record<string, unknown>;
    if (ids.has(e.id)) out.push(`${e.id}: the id is used twice`);
    ids.add(e.id);
    for (const k of NUMBERS)
      if (k in r && !Number.isFinite(r[k])) out.push(`${e.id}: ${k} is ${String(r[k])}`);
    if (e.type === "rectangle" && r.border_width === undefined)
      out.push(`${e.id}: no border_width`);
  }
  return out;
}

const empty = (): View => ({
  avatar: null,
  avatarPending: true,
  gamingIcon: "health",
  now: null,
  nowProblem: null,
  friends: null,
  friendsProblem: null,
  rankedFriends: null,
  notice: null,
  sales: null,
  salesProblem: null,
  open: null,
});

const playing = (achievements: { done: number; total: number; last: string | null } | null): Now =>
  ({
    presence: "play",
    game: {
      appId: 730,
      name: "Counter-Strike 2 with a name far too long for its place",
      since: 0,
      icon: null,
      achievements,
    },
    last: null,
  }) as Now;

const friend = (name: string, gameId: number | null): Friend =>
  ({
    name,
    presence: gameId ? "play" : "online",
    game: gameId ? "A game" : null,
    gameId,
    avatar: null,
    face: null,
  }) as Friend;

const sales: Sales = {
  total: 1,
  summary: { title: "1 on sale", line: "Hades -50%" },
  games: [
    {
      appId: 1145360,
      name: "Hades",
      discount: "-50%",
      price: "12,49 EUR",
      icon: null,
    },
  ],
  private: false,
};

const open: NonNullable<View["open"]> = {
  game: sales.games[0]!,
  failed: false,
  lines: [
    { text: "Hades", font: "bold", kind: "title" },
    { text: "-50% 12,49 EUR", font: "small", kind: "accent" },
    { text: "A rogue-like dungeon crawler.", font: "small", kind: "body" },
  ],
};

const views: [string, View, Tab][] = [
  ["home", empty(), "home"],
  ["loading", empty(), "now"],
  ["playing", { ...empty(), now: playing({ done: 12, total: 40, last: "Headshot" }) }, "now"],
  ["no achievements", { ...empty(), now: playing({ done: 0, total: 0, last: null }) }, "now"],
  ["notice", { ...empty(), nowProblem: "socket error" }, "now"],
  [
    "friends",
    {
      ...empty(),
      now: playing(null),
      friends: {
        friends: [friend("Ann", null), friend("Bo", 730)],
        online: 2,
        inGame: 1,
        private: false,
      },
    },
    "friends",
  ],
  ["friends loading", empty(), "friends"],
  ["sales", { ...empty(), sales }, "sales"],
  ["sale card", { ...empty(), sales, open }, "sales"],
];

describe("every screen draws elements the bar accepts", () => {
  for (const [name, view, tab] of views)
    for (const animations of [false, true])
      test(`${name}, animations ${animations}`, () => {
        for (let i = 0; i < screenCount(view, tab); i++)
          expect(problems(draw(animations, view, tab, i, 0))).toEqual([]);
      });
});

const texts = (els: Element[]) =>
  els.filter((e) => e.type === "text").map((e) => (e as { text: string }).text);

const backdrop = (view: View, animations = false) =>
  draw(animations, view, "home", 0, 0).find((element) => element.id.startsWith("home.scene"));

describe("time on the screens", () => {
  test("how long a game runs, in whole minutes", () => {
    const now = Date.now();
    const view: View = {
      ...empty(),
      now: { ...playing(null), game: { ...playing(null).game!, since: (now - 5_160_000) / 1000 } },
    };
    expect(texts(draw(false, view, "now", 0, 0))).toContain("for 1h 26m");
    view.now!.game!.since = (now - 10_000) / 1000;
    expect(texts(draw(false, view, "now", 0, 0))).toContain("for 1m");
  });

  test("when the last game was played", () => {
    const view: View = {
      ...empty(),
      now: {
        presence: "online",
        game: null,
        last: { name: "Hades", at: (Date.now() - 4 * 3600_000) / 1000 },
      } as Now,
    };
    expect(texts(draw(false, view, "now", 0, 0))).toContain("played 4h ago");
    view.now!.last!.at = Date.now() / 1000 - 5;
    expect(texts(draw(false, view, "now", 0, 0))).toContain("played 1m ago");
  });
});

describe("screens", () => {
  test("system notices center the message even when an avatar is cached or loading", () => {
    const notice = { title: "Pairing ended", line: "Reopen app" };
    const view = { ...empty(), notice };
    const elements = draw(false, view, "home", 0, 0);
    expect(elements).toHaveLength(2);
    expect(texts(elements)).toEqual([notice.title, notice.line]);
    for (const element of elements) {
      expect(element.type).toBe("text");
      if (element.type === "text")
        expect(Math.abs(72 - 2 * (element.x ?? 0) - (element.width ?? 0))).toBeLessThanOrEqual(1);
    }
    const cachedAvatar = "! XPM2\n1 1 1 1\n. c #FFFFFF\n.\n";
    expect(draw(false, { ...view, avatar: cachedAvatar }, "home", 0, 0)).toEqual(elements);
  });

  test("Home shows the Gaming icon or the centered YOU DIED screen", () => {
    const view = {
      ...empty(),
      avatar: "! XPM2\n14 14 1 1",
      now: playing({ done: 12, total: 40, last: "Headshot" }),
    };
    const gaming = draw(true, view, "home", 0, 0);
    expect(texts(gaming)).toEqual(["GAMING"]);
    expect(screenCount(view, "home")).toBe(1);
    expect(draw(true, view, "home", 1, 0)).toEqual(gaming);
    expect(gaming.some((element) => element.id === "down0")).toBe(false);
    expect(texts(draw(true, view, "now", 1, 0))).toContain("Headshot");
    expect(gaming.find((element) => element.id === "home.gaming.icon.health")).toMatchObject({
      type: "animation",
      path: "animations/gaming_health.anim",
      section: "loop",
      loop: true,
    });
    expect(gaming.some((element) => element.id === "home.picture")).toBe(false);
    const still = draw(false, view, "home", 0, 0);
    expect(still.find((element) => element.id === "home.gaming.icon.health.still")).toMatchObject({
      section: "still",
      loop: false,
    });

    const idle: View = { ...view, now: { presence: "online", game: null, last: null } };
    const chilling = draw(false, idle, "home", 0, 0);
    expect(chilling.find((element) => element.id === "home.idle.you-died")).toMatchObject({
      type: "xpmbitmap",
      y: 3,
    });
    expect(chilling.some((element) => element.id === "home.picture")).toBe(false);
    expect(screenCount(idle, "home")).toBe(1);
  });

  test.each([
    { gamingIcon: "health", asset: "gaming_health", inset: 0 },
    { gamingIcon: "d20", asset: "gaming_d20", inset: 1 },
    { gamingIcon: "blade", asset: "gaming_icon", inset: 1 },
  ] as const)(
    "Gaming uses the selected $gamingIcon icon in still and animated playback",
    ({ gamingIcon, asset, inset }) => {
      const view: View = { ...empty(), now: playing(null), gamingIcon };
      const still = draw(false, view, "home", 0, 0);
      const moving = draw(true, { ...view, now: playing(null) }, "home", 0, 0);
      const id = `home.gaming.icon.${gamingIcon}`;
      const path = `animations/${asset}.anim`;
      expect(still.find((element) => element.id === `${id}.still`)).toMatchObject({
        path,
        x: inset,
        y: inset,
        section: "still",
        loop: false,
      });
      expect(moving.find((element) => element.id === id)).toMatchObject({
        path,
        x: inset,
        y: inset,
        section: "loop",
        loop: true,
      });
    },
  );

  test("cold home shows the complete YOU DIED screen before the Steam request resolves", () => {
    const chilling: View = { ...empty(), now: { presence: "online", game: null, last: null } };
    const cold = draw(false, empty(), "home", 0, 0);
    expect(cold).toEqual(draw(false, chilling, "home", 0, 0));
    expect(cold.some((element) => element.id === "home.idle.you-died")).toBe(true);
    expect(cold.some((element) => element.id.includes("skeleton"))).toBe(false);
    expect(backdrop(chilling)).toMatchObject({
      path: "animations/idle_glow.anim",
      section: "still",
      loop: false,
    });
    expect(backdrop(chilling, true)).toMatchObject({ section: "loop", loop: true });
  });

  test("home swaps titles between the cover and reveal phases", () => {
    const view = { ...empty(), now: playing(null) };
    const cover = draw(true, view, "home", 0, 0, { fromGaming: false, phase: "cover" });
    const reveal = draw(true, view, "home", 0, 0, { fromGaming: false, phase: "reveal" });
    expect(cover.some((element) => element.id === "home.idle.you-died")).toBe(true);
    expect(cover.find((element) => element.id === "home.transition.cover")).toMatchObject({
      path: "animations/home_cover.anim",
      loop: false,
    });
    expect(texts(reveal)).toEqual(["GAMING"]);
    expect(reveal.find((element) => element.id === "home.transition.reveal")).toMatchObject({
      path: "animations/home_reveal.anim",
      loop: false,
    });
    const still = draw(false, view, "home", 0, 0, { fromGaming: false, phase: "cover" });
    expect(texts(still)).toEqual(["GAMING"]);
    expect(still.some((element) => element.id.startsWith("home.transition"))).toBe(false);
  });

  test("a game with no achievements draws no NaN", () => {
    const view = { ...empty(), now: playing({ done: 0, total: 0, last: null }) };
    expect(screenCount(view, "now")).toBe(2);
    expect(problems(draw(false, view, "now", 1, 0))).toEqual([]);
  });

  test("your avatar is square and individual friend avatars are round", () => {
    const avatar = "! XPM2\n14 14 1 1";
    const view: View = {
      ...empty(),
      avatar,
      now: {
        presence: "online",
        game: null,
        last: { name: "Hades", at: Date.now() / 1000 },
      },
      friends: {
        friends: [{ ...friend("Ann", null), avatar }],
        online: 1,
        inGame: 0,
        private: false,
      },
    };
    const locations = [
      { tab: "now", index: 0, round: false },
      { tab: "friends", index: 0, round: false },
      { tab: "friends", index: 1, round: true },
    ] as const;
    for (const { tab, index, round } of locations) {
      const screen = draw(false, view, tab, index, 0);
      expect(screen.find((element) => element.id === "picture")).toMatchObject({ data: avatar });
      expect(screen.some((element) => element.id === "picture.mask.corners")).toBe(round);
    }
  });

  test("Friends overlaps four circular avatars and counts the rest", () => {
    const people = Array.from({ length: 6 }, (_, i) => friend(`Friend ${i}`, null));
    const view = {
      ...empty(),
      friends: { friends: people, online: 6, inGame: 0, private: false },
    };
    const overview = draw(false, view, "friends", 0, 0);
    expect(overview.filter((element) => element.id.endsWith(".ring"))).toHaveLength(4);
    expect(texts(overview)).toEqual(["6 ONLINE", "+2"]);
  });

  test("a friend in your game comes first", () => {
    const view: View = {
      ...empty(),
      now: playing(null),
      friends: {
        friends: [friend("Ann", null), friend("Bo", 730)],
        online: 2,
        inGame: 1,
        private: false,
      },
    };
    view.rankedFriends = prioritizeFriends(view.friends, view.now?.game?.appId);
    expect(texts(draw(false, view, "friends", 1, 0))).toContain("Bo");
    expect(view.friends?.friends[0]?.name).toBe("Ann");
  });

  test("a long title is scrolled by the firmware, not redrawn", () => {
    const view = { ...empty(), now: playing(null) };
    const title = draw(false, view, "now", 0, 0).find((e) => e.id === "title") as Record<
      string,
      unknown
    >;
    expect(title.scroll_rate).toBeGreaterThan(0);
    expect(draw(false, view, "now", 0, 5000).find((e) => e.id === "title")).toEqual(title);
  });

  test("a sale card loads with one skeleton aligned to the loaded heading", () => {
    const view = { ...empty(), sales, open };
    const pending = draw(false, { ...view, open: { ...open, lines: null } }, "sales", 0, 0);
    const ready = draw(false, view, "sales", 0, 0);
    const heading = ready.find((element) => element.id === "card0");
    expect(heading).toMatchObject({ text: "Hades", x: 1, y: 2 });
    expect(pending).toHaveLength(1);
    expect(pending[0]).toMatchObject({
      id: "card.skeleton.line_long",
      type: "animation",
      x: heading?.x,
      y: 6,
    });
  });

  test("a sale's card has a screen per wheel position", () => {
    const view = { ...empty(), sales, open };
    expect(screenCount(view, "sales")).toBe(2);
  });

  test("a single fact after a big title has its own page", () => {
    const view = { ...empty(), sales, open: { ...open, lines: open.lines!.slice(0, 2) } };
    expect(screenCount(view, "sales")).toBe(2);
    expect(texts(draw(false, view, "sales", 1, 0))).toContain("-50% 12,49 EUR");
  });

  test("animations off keeps icons and skeletons visible as still frames", () => {
    const view = { ...empty(), now: playing(null) };
    const still = draw(false, view, "now", 0, 0);
    const moving = draw(true, view, "now", 0, 0);
    expect(still.some((element) => element.id === "aurora")).toBe(false);
    expect(moving.some((element) => element.id === "aurora")).toBe(true);
    expect(still.find((element) => element.id === "picture.anim")).toMatchObject({
      section: "still",
      loop: false,
    });
    expect(moving.find((element) => element.id === "picture.anim")).toMatchObject({
      section: "loop",
      loop: true,
    });
    expect(
      draw(false, empty(), "home", 0, 0).find((element) => element.id === "home.scene.idle.still"),
    ).toMatchObject({ section: "still", loop: false });
  });

  test("a failed refresh marks retained data without replacing it", () => {
    const live = { ...empty(), now: playing(null) };
    const offline = { ...live, nowProblem: "No connection" };
    const ready = draw(true, live, "now", 0, 0);
    const stale = draw(true, offline, "now", 0, 0);
    expect(texts(stale)).toEqual(texts(ready));
    expect(stale.some((element) => element.id === "offline")).toBe(true);
    expect(stale.find((element) => element.id === "title")).not.toEqual(
      ready.find((element) => element.id === "title"),
    );
    expect(draw(true, offline, "home", 0, 0)).toEqual(draw(true, live, "home", 0, 0));
  });

  test("a failed Now request does not hide loaded Sales", () => {
    const view = { ...empty(), sales, nowProblem: "socket error" };
    expect(texts(draw(false, view, "now", 0, 0))).toContain("socket error");
    expect(screenCount(view, "sales")).toBe(2);
    expect(texts(draw(false, view, "sales", 1, 0))).toContain("Hades");
  });

  test("an open card keeps showing the selected game after sales reorder", () => {
    const moved = { ...sales, games: [{ ...open.game, appId: 1, name: "Other" }, open.game] };
    const view = { ...empty(), sales: moved, open };
    expect(texts(draw(false, view, "sales", 0, 0))).toContain("Hades");
  });
});
