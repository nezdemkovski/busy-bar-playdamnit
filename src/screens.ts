// Now shows your status and game details. Friends lists people in game first. Sales shows wishlist discounts,
// with a card for each game. The server lays out the sale card text.
//
// Every list screen is a row built from lazybar-ui's primitives (src/ui): a picture on the left and two lines beside
// it, or a line over a row of avatars, with skeletons in their place while the data loads. A sale's card is lines of
// text the wheel scrolls through.
//
// Moving pictures are native animations (src/animations) the firmware plays by itself, and so is text too long
// for its place: the firmware scrolls it, so the app redraws only when something it shows has changed.
import { column, render, row, stack, textLayoutBox, type LeafNode } from "@busy-app/busy-lib";
import { duration, timeAgo } from "./kit/format";
import { avatarRowSkeleton, avatarStack } from "./ui/avatar";
import { Freshness, offlineBadge, withFreshness } from "./ui/freshness";
import {
  homeStatus,
  homeTransitionOverlay,
  type GamingIcon,
  type HomeTransition,
} from "./ui/home-status";
import { textWidth, plain } from "./ui/lib/font-width";
import { Align, anim, Font, id, text } from "./ui/lib/elements";
import type { Element } from "./ui/lib/screen";
import { color, grid, layer, type Status } from "./ui/lib/theme";
import { marquee, marqueeMask, MarqueeMode } from "./ui/marquee";
import { Picture, picture, pictureOf } from "./ui/picture";
import { progress } from "./ui/progress";
import { xpmSize } from "./ui/lib/xpm";
import { scrollArrows, within } from "./ui/scroll";
import { skeleton, SkeletonShape } from "./ui/skeleton";
import type { CardLine, Friend, Friends, Now, Presence, SaleGame, Sales } from "./steam";

/** Skeletons keep a pixel off each corner, so a block reads as a soft shape, not a hole in the screen. */
const SOFT = 1;
/** The least room a progress bar keeps beside its caption. */
const PROGRESS_MIN = 16;
const CARD_HEADING_Y = 2;

/** A list screen: a picture on the left and two lines beside it. A null line is a skeleton until its text comes. */
type Row = {
  picture: Picture;
  portrait?: boolean;
  status?: Status | null;
  title: string | null;
  caption?: string | Element[] | null;
  /** Where the caption ends, when something follows it on its line. */
  captionWidth?: number;
};

// Barback components emit screen elements. Use their offsets within each layout cell.
function leafAt({ x = 0, y = 0, ...element }: Element, originX = 0, originY = 0): LeafNode {
  const inkTop = element.type === "text" ? textLayoutBox(element.text, element.font).top : 0;
  const offset = { dx: x - originX, dy: y - originY + inkTop };
  if (element.type === "xpmbitmap") {
    const size = xpmSize(element.data) ?? { width: 0, height: 0 };
    return { ...element, ...offset, ...size };
  }
  if (element.type === "image" || element.type === "animation" || element.type === "countdown") {
    // Stacks place these at their own offset. The leaf size is only used by the layout engine.
    return { ...element, ...offset, width: 0, height: 0 };
  }
  return { ...element, ...offset };
}

function listRow(r: Row, t: number, roundPortrait = false): Element[] {
  const { x, width } = grid.text;
  const top = grid.line[0]!;
  const bottom = grid.line[1]!;
  const lineGap = bottom.y - top.y;
  const portrait = picture({
    picture: r.picture,
    status: r.status,
    statusSize: r.portrait ? "small" : undefined,
    radius:
      roundPortrait && r.portrait
        ? Math.floor(grid.picture.size / 2)
        : r.picture.kind === "loading"
          ? SOFT
          : 0,
  });
  const title =
    r.title === null
      ? skeleton({ shape: SkeletonShape.lineLong, x, y: top.caps, radius: SOFT })
      : [
          marquee({
            id: "title",
            text: r.title,
            x,
            y: top.y,
            width,
            t,
            mode: MarqueeMode.firmware,
          }),
        ];

  const caption =
    r.caption === null
      ? skeleton({ shape: SkeletonShape.lineShort, x, y: bottom.caps, radius: SOFT })
      : typeof r.caption === "string"
        ? [
            marquee({
              id: "caption",
              text: r.caption,
              x,
              y: bottom.y,
              width: r.captionWidth ?? width,
              t,
              mode: MarqueeMode.firmware,
              color: color.muted,
            }),
          ]
        : (r.caption ?? []);

  const elements = render(
    row({ align: "start" }, [
      stack(
        { width: x },
        portrait.map((element) => leafAt(element)),
      ),
      column({ width }, [
        stack(
          { height: lineGap },
          title.map((element) => leafAt(element, x)),
        ),
        stack(
          {},
          caption.map((element) => leafAt(element, x, lineGap)),
        ),
      ]),
    ]),
  );
  for (const element of elements) {
    if (element.type !== "xpmbitmap") continue;
    // XPM dimensions are part of the layout leaf, not of the display API payload.
    const bitmap = element as typeof element & { width?: number; height?: number };
    delete bitmap.width;
    delete bitmap.height;
  }
  return [marqueeMask({ x }), ...elements];
}

export function cardPositions(lines: CardLine[] | null): number {
  if (!lines || lines.length < 2) return 1;
  const last = lines.length - 1;
  return lines[last - 1]?.font === Font.small && lines[last]?.font === Font.small
    ? last
    : lines.length;
}

/** A large line fills the screen; two small lines can share it. */
function card(lines: CardLine[], offset: number): Element[] {
  const { x, width } = grid.full;
  const at = (k: number, l: CardLine, y: number) =>
    text(`card${k}`, l.text, l.font, CARD_COLOR[l.kind], x, y, layer.content, width);
  const first = lines[offset];
  if (!first) return [];
  if (first.font !== Font.small) return [at(0, first, CARD_HEADING_Y)];
  const second = lines[offset + 1];
  return second?.font === Font.small
    ? [at(0, first, grid.line[0]!.y), at(1, second, grid.line[1]!.y)]
    : [at(0, first, grid.line[0]!.y)];
}

export type Tab = "home" | "now" | "friends" | "sales";

export const isGaming = (now: Now) => !!now.game || now.presence === "play";

export type OpenSale = { game: SaleGame; lines: CardLine[] | null; failed: boolean };

export type View = {
  avatar: string | null;
  avatarPending: boolean;
  gamingIcon: GamingIcon;
  /** The server's latest answer about you: status, the game running or the game played last. Null until it comes. */
  now: Now | null;
  nowProblem: string | null;
  friends: Friends | null;
  /** Why there are no friends to show: the server's error. Null while they load. */
  friendsProblem: string | null;
  rankedFriends: Friend[] | null;
  /** Something went wrong and nothing else can be shown: the words to show instead. */
  notice: { title: string; line: string } | null;
  sales: Sales | null;
  /** Why there are no sales to show: the server's error. Null while they load. */
  salesProblem: string | null;
  /** The selected sale and its card, or null while on the list. */
  open: OpenSale | null;
};

type Screen =
  | { id: "notice"; title: string; line: string }
  | { id: "now-loading" }
  | { id: "now-home" }
  | { id: "now-game" }
  | { id: "now-ach" }
  | { id: "now-idle" }
  | { id: "friends-loading" }
  | { id: "friends-all" }
  | { id: "friends-none" }
  | { id: "friend"; friend: Friend }
  | { id: "sales-loading" }
  | { id: "sales-all" }
  | { id: "sales-none" }
  | { id: "sale"; game: SaleGame }
  | { id: "card" };

/** "1h 26m", "26m": whole minutes, since the screen changes on the minute. */
const minutes = (ms: number) => duration(Math.max(60, Math.floor(ms / 60000) * 60));

export function prioritizeFriends(friends: Friends | null, appId: number | undefined) {
  const list = friends?.friends;
  if (!list || !appId || !list.some((friend) => friend.gameId === appId)) return null;
  const ranked = list.filter((friend) => friend.gameId === appId);
  for (const friend of list) if (friend.gameId !== appId) ranked.push(friend);
  return ranked;
}

export function screenCount(v: View, tab: Tab, open = v.open): number {
  if (v.notice || tab === "home") return 1;
  if (tab === "sales") return open ? cardPositions(open.lines) : 1 + (v.sales?.games.length ?? 0);
  if (tab === "friends") return 1 + (v.friends?.friends.length ?? 0);
  return v.now?.game?.achievements ? 2 : 1;
}

function screenAt(v: View, tab: Tab, index: number): Screen {
  if (v.notice) return { id: "notice", ...v.notice };
  if (tab === "sales") {
    if (v.open) return { id: "card" };
    const game = v.sales?.games[index - 1];
    if (game) return { id: "sale", game };
    if (v.sales?.games.length) return { id: "sales-all" };
    if (v.sales) return { id: "sales-none" };
    if (v.salesProblem) return { id: "notice", title: "Wishlist", line: v.salesProblem };
    return { id: "sales-loading" };
  }
  if (tab === "home") return { id: "now-home" };
  if (tab === "now") {
    if (!v.now) {
      if (v.nowProblem) return { id: "notice", title: "Steam ?", line: v.nowProblem };
      return { id: "now-loading" };
    }
    if (!v.now.game) return { id: "now-idle" };
    return { id: index === 1 ? "now-ach" : "now-game" };
  }
  const friend = (v.rankedFriends ?? v.friends?.friends)?.[index - 1];
  if (friend) return { id: "friend", friend };
  if (v.friends?.friends.length) return { id: "friends-all" };
  if (v.friends) return { id: "friends-none" };
  if (v.friendsProblem) return { id: "notice", title: "Friends", line: v.friendsProblem };
  return { id: "friends-loading" };
}

/** Steam's sale green, on the discount alone. */
const SALE = "#A4D007FF";
const GOLD = "#F2C14EFF";
/** Steam's presences as the theme's statuses: their dots and colours. */
const STATUS_OF: Record<Presence, Status> = {
  play: "active",
  online: "online",
  busy: "busy",
  away: "away",
  offline: "offline",
};
const WORDS: Record<Presence, string> = {
  play: "in game",
  online: "online",
  busy: "busy",
  away: "away",
  offline: "offline",
};
/** Animated detail-screen backgrounds, by colour. */
type Aurora = "green" | "gold" | "blue" | "red" | "orange" | "grey";
const AURORA_OF: Record<Presence, Aurora> = {
  play: "green",
  online: "blue",
  busy: "red",
  away: "orange",
  offline: "grey",
};

/** What a list screen shows: a list row, and anything drawn beside it (a progress bar). */
type Layout = { aurora: Aurora; row: Row; extra?: Element[] };

const CARD_COLOR: Record<CardLine["kind"], string> = {
  title: color.foreground,
  fact: color.muted,
  accent: SALE,
  body: color.body,
  gap: color.muted,
};

function layout(v: View, s: Exclude<Screen, { id: "card" | "now-home" | "notice" }>): Layout {
  const now = Date.now();
  const status = v.now ? STATUS_OF[v.now.presence] : null;
  // your avatar, or its skeleton until the profile comes
  const you = pictureOf(v.avatar, v.avatarPending ? Picture.loading : Picture.empty);
  const saleTag = Picture.anim("sale");
  switch (s.id) {
    case "now-loading":
      return { aurora: "grey", row: { picture: Picture.loading, title: null, caption: null } };
    case "now-game": {
      const g = v.now?.game;
      return {
        aurora: "green",
        row: {
          picture: pictureOf(g?.icon, Picture.anim("gamepad")),
          status,
          title: g?.name ?? "",
          caption: `for ${minutes(now - (g ? g.since * 1000 : now))}`,
        },
      };
    }
    case "now-ach": {
      const a = v.now?.game?.achievements;
      const trophy = Picture.anim("trophy");
      if (!a) return { aurora: "gold", row: { picture: trophy, title: null, caption: null } };
      // "12/40" and a bar taking the rest of the line
      const caption = `${a.done}/${a.total}`;
      const width = Math.min(textWidth(plain(caption)), grid.text.width - PROGRESS_MIN - 3);
      return {
        aurora: "gold",
        row: {
          picture: trophy,
          title: a.last ?? "No achievements yet",
          caption,
          captionWidth: width,
        },
        extra: progress({
          x: grid.text.x + width + 3,
          value: a.total > 0 ? a.done / a.total : 0,
          color: GOLD,
        }),
      };
    }
    case "now-idle": {
      // the game played last; with none (or a private library), your status
      const n = v.now!,
        last = n.last;
      return {
        aurora: AURORA_OF[n.presence],
        row: {
          picture: you,
          portrait: true,
          status,
          title: last ? last.name : "Steam",
          caption: last
            ? `played ${timeAgo(last.at * 1000, now, { now: "1m ago", suffix: " ago" })}`
            : WORDS[n.presence],
        },
      };
    }
    case "friends-loading":
      return {
        aurora: "grey",
        row: {
          picture: you,
          portrait: true,
          status,
          title: null,
          caption: avatarRowSkeleton({ count: 4, gap: -2, radius: 3 }),
        },
      };
    case "friends-all": {
      const f = v.friends!;
      return {
        aurora: "green",
        row: {
          picture: you,
          portrait: true,
          status,
          // caps: no descenders, so the avatars below keep a clear row from the words
          title: f.inGame ? `${f.inGame} IN GAME` : `${f.online} ONLINE`,
          caption: avatarStack({
            avatars: (v.rankedFriends ?? f.friends).map((friend) => ({ image: friend.face })),
            max: 4,
            radius: 3,
            ringColor: "#141C2AFF",
          }),
        },
      };
    }
    case "friends-none":
      return {
        aurora: "grey",
        row: {
          picture: you,
          portrait: true,
          status,
          title: "Friends",
          caption: v.friends?.private ? "list is private" : "all offline",
        },
      };
    case "friend": {
      const f = s.friend;
      return {
        aurora: AURORA_OF[f.presence],
        row: {
          picture: pictureOf(f.avatar, Picture.empty),
          portrait: true,
          status: STATUS_OF[f.presence],
          title: f.name,
          caption: f.presence === "play" ? (f.game ?? "in game") : WORDS[f.presence],
        },
      };
    }
    case "sales-loading":
      // the price tag already: it stays when the summary comes
      return { aurora: "green", row: { picture: saleTag, title: null, caption: null } };
    case "sales-all": {
      // "79 ON SALE / in your wishlist": plain words, no number to puzzle over
      const sum = v.sales?.summary;
      return {
        aurora: "green",
        row: { picture: saleTag, title: sum?.title ?? "", caption: sum?.line ?? "" },
      };
    }
    case "sales-none":
      return {
        aurora: "grey",
        row: {
          picture: saleTag,
          title: "Wishlist",
          caption: v.sales?.private ? "list is private" : "nothing on sale",
        },
      };
    case "sale": {
      // the discount the one word in Steam's sale green, the price grey 2 px after it (the server sized both)
      const { x, width } = grid.text,
        y = grid.line[1]!.y,
        px = x + textWidth(s.game.discount) + 2;
      return {
        aurora: "green",
        row: {
          picture: pictureOf(s.game.icon, Picture.empty),
          title: s.game.name,
          caption: [
            text(
              id(undefined, "discount"),
              plain(s.game.discount),
              "small",
              SALE,
              x,
              y,
              layer.content,
              width,
            ),
            text(
              id(undefined, "price"),
              plain(s.game.price),
              "small",
              color.muted,
              px,
              y,
              layer.content,
              x + width - px,
            ),
          ],
        },
      };
    }
  }
}

/** Draws one screen of a tab. `t` is milliseconds since the screen came up, for sliding text. */
function drawScreen(
  animations: boolean,
  v: View,
  tab: Tab,
  index: number,
  t: number,
  transition?: HomeTransition,
): Element[] {
  const count = screenCount(v, tab);
  const i = within(index, count);
  const s = screenAt(v, tab, i);
  const aurora = (name: Aurora) =>
    animations ? [anim("aurora", `aurora_${name}`, 0, 0, layer.background)] : [];
  if (s.id === "notice") {
    const line = (id: string, value: string, y: number, color: string) =>
      marquee({
        id,
        text: value,
        x: 2,
        y,
        width: grid.width - 4,
        align: Align.center,
        mode: MarqueeMode.firmware,
        color,
      });
    return [
      ...aurora("orange"),
      line("notice.title", s.title, grid.line[0]!.y, color.foreground),
      line("notice.line", s.line, grid.line[1]!.y, color.muted),
    ];
  }
  const arrows = scrollArrows({ index: i, count });
  if (s.id === "now-home") {
    const gaming =
      transition?.phase === "cover" ? transition.fromGaming : v.now !== null && isGaming(v.now);
    return [
      ...homeStatus({
        gaming,
        gamingIcon: v.gamingIcon,
        animations,
      }),
      ...(transition ? [homeTransitionOverlay(transition.phase)] : []),
    ];
  }
  if (s.id === "card") {
    const { game, lines, failed } = v.open!;
    if (lines?.length) return [...aurora("green"), ...card(lines, i), ...arrows];
    if (!lines && !failed) {
      return [
        ...aurora("green"),
        ...skeleton({
          shape: SkeletonShape.lineLong,
          x: grid.full.x,
          y: CARD_HEADING_Y + 4,
          key: "card",
        }),
      ];
    }
    return [
      ...aurora(failed ? "orange" : "green"),
      ...listRow(
        {
          picture: pictureOf(game.icon, Picture.empty),
          title: game.name,
          caption: failed ? "Card unavailable" : "No details",
        },
        t,
      ),
    ];
  }
  const l = layout(v, s);
  return [
    ...aurora(l.aurora),
    ...listRow(l.row, t, s.id === "friend"),
    ...(l.extra ?? []),
    ...arrows,
  ];
}

export function draw(
  animations: boolean,
  v: View,
  tab: Tab,
  index: number,
  t: number,
  transition?: HomeTransition,
): Element[] {
  const screen = drawScreen(animations, v, tab, index, t, animations ? transition : undefined);
  const elements = animations
    ? screen
    : screen.map((element) =>
        element.type === "animation" ? { ...element, section: "still", loop: false } : element,
      );
  const stale =
    !v.notice &&
    tab !== "home" &&
    v[tab] &&
    (tab === "now" ? v.nowProblem : tab === "friends" ? v.friendsProblem : v.salesProblem);
  return stale
    ? [...withFreshness(elements, Freshness.stale), ...offlineBadge({ x: 62, y: 0, size: 4 })]
    : elements;
}
