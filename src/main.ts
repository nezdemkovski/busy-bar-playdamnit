import { systemStatusGet, wifiStatusGet } from "@busy-app/busy-lib";
import { client } from "@shared/device";
import { loadValues } from "@shared/settings";
import manifest from "./appmeta/manifest.json";
import { createApp, Key, Press } from "./kit/app";
import { createNav } from "./kit/nav";
import { createNet } from "./kit/net";
import { createPoller } from "./kit/poll";
import { readSettings, setting } from "./kit/settings";
import { keep, keepCached, load } from "./kit/store";
import {
  cardPositions,
  draw,
  isGaming,
  prioritizeFriends,
  screenCount,
  type Tab,
  type View,
} from "./screens";
import {
  errorText,
  serverFriends,
  serverNow,
  serverProfile,
  serverSaleCard,
  serverSales,
  setClient,
} from "./steam";
import { GAMING_ICON_ASSETS, type GamingIcon, type HomeTransition } from "./ui/home-status";
import { rect, text } from "./ui/lib/elements";
import { color, grid, layer } from "./ui/lib/theme";

// Home shows your status; Game shows your activity, Friends shows who is online, and Sales shows wishlist
// deals. Start switches tabs; the wheel steps through the screens within a tab. OK opens a sale's card;
// the wheel and OK scroll it a line at a time. Back closes the card or exits. Holding Start toggles animations.
//
// The app kit (src/kit) runs it: createApp for the buttons, the timers and a clean exit, createNav for the tabs,
// the wheel and the cards, createPoller for asking only the tab on screen, createNet for one request at a time.

const APP = manifest.id;
/** Reads Steam with your key and answers with only what the bar shows; keeps no key. The app asks nothing else. */
const PROFILE_SERVER = "https://playdamnit.com";

/** Friends: once a minute while their tab is on screen. */
const FRIENDS_MS = 60 * 1000;
/** Sales change a few times a day; the server keeps them half an hour too. */
const SALES_MS = 30 * 60 * 1000;
const TABS: readonly Tab[] = ["home", "now", "friends", "sales"];
type PollTab = Exclude<Tab, "home">;
const pollTab = (tab: Tab): PollTab => (tab === "home" ? "now" : tab);
/** Your avatar comes with the profile, asked once a day. */
const PROFILE_MAX_AGE_MS = 24 * 3600 * 1000;
/** After a failed check, the next one comes sooner, then later and later, never later than the normal refresh. */
const RETRY_MS = [3, 6, 12, 24, 48, 60].map((s) => s * 1000);

const GREEN = "#90BA3CFF";
const HOME_TRANSITION_MS = 670;

const SETTINGS = {
  api_key: setting.text(""),
  steam_id: setting.text(""),
  refresh_seconds: setting.integer(60, { min: 30, max: 600 }),
  blink: setting.flag(true),
  animations: setting.flag(true),
  gaming_icon: setting.choice(Object.keys(GAMING_ICON_ASSETS) as GamingIcon[], "health"),
};

type SavedAvatar = { at: number; value: { steamId: string; image: string } };

function main(): void {
  const app = createApp({ id: APP, client });
  const report = (err: unknown) => console.error(`${APP}: ${errorText(err)}`);
  // One network request at a time, and never beside a draw: while a request runs the bar's own web server
  // answers slowly, and a draw sent meanwhile stalls until the firmware gives up on it.
  const net = createNet({ idle: () => app.screen.idle() });

  const view: View = {
    avatar: null,
    avatarPending: true,
    gamingIcon: SETTINGS.gaming_icon.read(load("gamingIcon")),
    now: null,
    nowProblem: null,
    friends: null,
    friendsProblem: null,
    rankedFriends: null,
    notice: null,
    sales: null,
    salesProblem: null,
    open: null,
  };
  let animations = false;
  let animationsToggled = false;
  let clearAnimationHint: (() => void) | null = null;
  let homeTransition: (HomeTransition & { started?: boolean }) | undefined;
  let cancelHomeTransition: (() => void) | undefined;
  let shownAt = Date.now();
  /** Starts asking for the tab on screen, and only for it; set once the settings are read. */
  let poll: ((tab: PollTab) => void) | null = null;
  let loadCard: (() => void) | null = null;
  let enrichStartup: (() => void) | null = null;

  const nav = createNav({
    tabs: TABS,
    count: (tab) => screenCount(view, tab, null),
    // a sale's card: the list's first screen is the summary, the games come after it
    canOpen: (tab, at) => tab === "sales" && at >= 1 && at <= (view.sales?.games.length ?? 0),
    openCount: () => cardPositions(view.open?.lines ?? null),
    onChange: () => {
      const nextPoll = pollTab(nav.tab);
      if (nextPoll !== polled) {
        polled = nextPoll;
        poll?.(nextPoll);
      }
      if (nav.opened !== null && !view.open) {
        const game = view.sales?.games[nav.opened - 1];
        if (game) {
          view.open = { game, lines: null, failed: false };
          loadCard?.();
        }
      } else if (nav.opened === null && view.open) {
        const appId = view.open.game.appId;
        view.open = null;
        if (nav.tab === "sales") {
          const at = (view.sales?.games.findIndex((game) => game.appId === appId) ?? -1) + 1;
          if (at > 0 && at !== nav.listIndex) {
            nav.select(at);
            return;
          }
        }
      }
      show();
    },
  });
  let polled = pollTab(nav.tab);

  /** A draw asked for while a request ran: it goes out when the request ends. */
  let waiting: { led: string | null } | null = null;
  let cancelMinute: (() => void) | null = null;

  function syncMinuteTimer(): void {
    const timed =
      nav.tab === "now" &&
      nav.index === 0 &&
      !view.nowProblem &&
      (view.now?.game || view.now?.last);
    if (!timed) {
      cancelMinute?.();
      cancelMinute = null;
    } else if (!cancelMinute) {
      cancelMinute = app.after(60_000 - (Date.now() % 60_000), () => {
        cancelMinute = null;
        render();
      });
    }
  }
  /**
   * Draws the screen as it is now. A draw of the app's own (an answer that came, the minute) waits while a
   * request runs; one the person asked for with a button (`now`) goes out at once: a press must change the screen
   * right away, and a single draw beside a request is fine, unlike a stream of them.
   */
  function render(led: string | null = null, now = false): void {
    if (app.exited) return;
    syncMinuteTimer();
    if (net.busy && !now) {
      if (!waiting) net.whenIdle(drawWaiting);
      waiting = { led: led ?? waiting?.led ?? null };
      return;
    }
    if (!animations || nav.tab !== "home") {
      cancelHomeTransition?.();
      cancelHomeTransition = undefined;
      homeTransition = undefined;
    }
    const transition = homeTransition;
    const elements = draw(animations, view, nav.tab, nav.index, Date.now() - shownAt, transition);
    if (clearAnimationHint) {
      elements.push(
        rect(
          "animations.hint.background",
          0,
          0,
          grid.width,
          grid.height,
          color.background,
          layer.overlay,
        ),
        text(
          "animations.hint.label",
          animations ? "Animations on" : "Animations off",
          "small",
          color.foreground,
          4,
          3,
          layer.overlay + 1,
        ),
      );
    }
    void app.screen.draw(elements, led);
    if (transition && !transition.started) {
      transition.started = true;
      void app.screen
        .idle()
        .then(() => {
          if (app.exited || homeTransition !== transition) return;
          cancelHomeTransition = app.after(HOME_TRANSITION_MS, () => {
            cancelHomeTransition = undefined;
            homeTransition =
              transition.phase === "cover"
                ? { fromGaming: transition.fromGaming, phase: "reveal" }
                : undefined;
            render();
          });
        })
        .catch(report);
    }
    if (!transition && enrichStartup && view[pollTab(nav.tab)]) {
      const enrich = enrichStartup;
      enrichStartup = null;
      enrich();
    }
  }
  function drawWaiting(): void {
    if (!waiting) return;
    const { led } = waiting;
    waiting = null;
    render(led);
  }
  /** After a press: a new screen, drawn at once. */
  function show(): void {
    shownAt = Date.now();
    render(null, true);
  }

  nav.bind(app);
  app.on(Key.start, Press.long, () => {
    animations = !animations;
    animationsToggled = true;
    clearAnimationHint?.();
    clearAnimationHint = app.after(1200, () => {
      clearAnimationHint = null;
      render();
    });
    show();
  });

  // Show the idle screen immediately while local settings are read.
  const savedAvatar = load<SavedAvatar>("avatar");
  render();

  void (async () => {
    await app.screen.idle(); // the bar's web server stalls when a draw and a request run together
    let values = await loadValues();
    for (let retry = 0; values === null && !app.exited && retry < 2; retry++) {
      await new Promise<void>((done) => app.after(500 * 2 ** retry, done));
      if (app.exited) return;
      values = await loadValues();
    }
    if (app.exited) return;
    if (values === null) {
      view.avatarPending = false;
      view.notice = { title: "Settings unavailable", line: "Restart app" };
      render();
      return;
    }
    const s = readSettings(values, SETTINGS);
    if (!animationsToggled) animations = s.animations;
    view.gamingIcon = s.gaming_icon;
    keep("gamingIcon", s.gaming_icon);
    const refreshMs = s.refresh_seconds * 1000;

    if (!s.api_key || !s.steam_id) {
      view.avatarPending = false;
      view.notice = { title: manifest.name, line: s.api_key ? "Set Steam profile" : "Set API key" };
      render();
      return; // the input listener keeps the app open until Back
    }
    const { api_key: key, steam_id: steamId } = s;
    const cachedAvatar = savedAvatar?.value?.steamId === steamId ? savedAvatar : null;
    view.avatar = cachedAvatar?.value.image ?? null;
    view.avatarPending = !view.avatar;

    // Probe the bar after a failed request. Normal polls need only a single HTTP request.
    let checkWifi = false;
    let offline = false;
    let nextWifiCheck = 0;
    async function requestSteam<T>(task: () => Promise<T>): Promise<T> {
      const now = Date.now();
      if (checkWifi && now >= nextWifiCheck) {
        nextWifiCheck = now + RETRY_MS[0]!;
        try {
          const { state } = await wifiStatusGet(client);
          offline = state !== "connected" && state !== "unknown";
        } catch {
          // Older firmware may not report Wi-Fi state. A Steam request can still work.
          offline = false;
        }
      }
      if (offline) throw new Error("No connection");
      try {
        const result = await task();
        checkWifi = false;
        return result;
      } catch (error) {
        checkWifi = true;
        throw error;
      }
    }

    let installId = load<string>("install");
    if (!installId) {
      installId = "";
      for (let k = 0; k < 16; k += 1) installId += Math.floor(Math.random() * 16).toString(16);
      keep("install", installId);
    }
    const clientName = `lazy-gaben/${manifest.version}`;
    setClient(clientName, null, installId);

    // Kept by earlier versions, which asked Steam themselves: the server knows these now
    for (const old of ["profile", "session", "last"]) keep(old, null);
    render();

    // The first screen's Steam data takes precedence over optional avatar and firmware metadata.
    enrichStartup = () => {
      void net
        .runIf(
          () => !app.exited,
          async () => {
            const status = await systemStatusGet(client);
            return status.firmware?.version ?? null;
          },
        )
        .then((firmware) => {
          if (firmware && !app.exited) setClient(clientName, firmware, installId);
        })
        .catch(report);

      if (!cachedAvatar || Date.now() - cachedAvatar.at > PROFILE_MAX_AGE_MS) {
        void net
          .runIf(
            () => !app.exited,
            () => requestSteam(() => serverProfile(PROFILE_SERVER, key, steamId)),
          )
          .then((p) => {
            if (app.exited || !p?.avatar) return;
            view.avatar = p.avatar;
            keepCached("avatar", { steamId, image: p.avatar });
          })
          .catch(report)
          .finally(() => {
            if (app.exited) return;
            view.avatarPending = false;
            render();
          });
      }
    };

    /** Tabs whose last check failed: one log line per outage, not one per retry. */
    const failing = new Set<PollTab>();
    const failed = (tab: PollTab, e: unknown) => {
      if (!failing.has(tab)) report(e);
      failing.add(tab);
    };

    const active = (tab: PollTab) => !app.exited && pollTab(nav.tab) === tab;

    let loadingCard = false;
    const requestOpenCard = () => {
      const open = view.open;
      if (!open || loadingCard || !active("sales")) return;
      loadingCard = true;
      const current = () => active("sales") && view.open === open;
      void net
        .runIf(current, () =>
          requestSteam(() => serverSaleCard(PROFILE_SERVER, key, steamId, open.game.appId)),
        )
        .then((lines) => {
          if (lines && current()) open.lines = lines;
        })
        .catch((error: unknown) => {
          if (!current()) return;
          open.failed = true;
          report(error);
        })
        .finally(() => {
          loadingCard = false;
          if (current()) render();
          else requestOpenCard();
        });
    };
    loadCard = requestOpenCard;

    const fetchFriends = async (): Promise<void> => {
      try {
        const friends = await net.runIf(
          () => active("friends"),
          () => requestSteam(() => serverFriends(PROFILE_SERVER, key, steamId)),
        );
        if (!friends || app.exited) return;
        view.friends = friends;
        view.rankedFriends = prioritizeFriends(friends, view.now?.game?.appId);
        view.friendsProblem = null;
        failing.delete("friends");
      } catch (e) {
        if (app.exited) return;
        failed("friends", e);
        view.friendsProblem = errorText(e);
        throw e;
      } finally {
        if (active("friends")) render();
      }
    };

    const fetchSales = async (): Promise<void> => {
      try {
        const sales = await net.runIf(
          () => active("sales"),
          () => requestSteam(() => serverSales(PROFILE_SERVER, key, steamId)),
        );
        if (!sales || app.exited) return;
        view.sales = sales;
        view.salesProblem = null;
        failing.delete("sales");
        if (view.open) {
          const appId = view.open.game.appId;
          const game = sales.games.find((g) => g.appId === appId);
          if (game) view.open.game = game;
          else nav.close();
        }
      } catch (e) {
        if (app.exited) return;
        failed("sales", e);
        view.salesProblem = errorText(e);
        throw e;
      } finally {
        if (active("sales")) render();
      }
    };

    /** One check of what you are doing on Steam. */
    const fetchNow = async (): Promise<void> => {
      let n;
      try {
        n = await net.runIf(
          () => active("now"),
          () => requestSteam(() => serverNow(PROFILE_SERVER, key, steamId)),
        );
      } catch (e) {
        if (app.exited) return;
        failed("now", e);
        view.nowProblem = errorText(e);
        if (active("now")) render();
        throw e;
      }
      if (!n || app.exited) return;
      failing.delete("now");
      const was = view.now?.game?.appId ?? null;
      const game = n.game;
      const fromGaming = view.now !== null && isGaming(view.now);
      if (animations && nav.tab === "home" && fromGaming !== isGaming(n)) {
        cancelHomeTransition?.();
        cancelHomeTransition = undefined;
        homeTransition = { fromGaming, phase: "cover" };
      }
      view.now = n;
      view.nowProblem = null;
      const changedGame = (game?.appId ?? null) !== was;
      if (changedGame) view.rankedFriends = prioritizeFriends(view.friends, game?.appId);
      // a game that started just now (not one running before the app) blinks the light once
      const started =
        !!game && game.appId !== was && Date.now() / 1000 - game.since < (2 * refreshMs) / 1000;
      if (active("now")) {
        if (changedGame && nav.tab === "now") nav.select(0);
        render(started && s.blink ? GREEN : null);
      } else if (active("friends") && changedGame) render();
    };

    // Each tab asks the server only while it is on screen. Switching tabs stops the one that left and asks for the
    // new one at once, unless it was asked a moment ago.
    const poller = createPoller<PollTab>({
      app,
      backoff: RETRY_MS,
      coalesce: true,
      tasks: {
        now: { every: refreshMs, run: fetchNow, fresh: refreshMs / 2 },
        friends: { every: FRIENDS_MS, run: fetchFriends, fresh: FRIENDS_MS / 2 },
        sales: { every: SALES_MS, run: fetchSales, fresh: SALES_MS },
      },
    });
    poll = (tab) => poller.switchTo(tab);
    poller.switchTo(polled);
  })().catch(report);
}

main();
