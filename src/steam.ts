// Everything comes from the profile server, which reads Steam with your key and answers with only what the bar
// shows: a few words and numbers, and pictures already made for the bar in XPM. The app asks Steam nothing itself.

/** Steam's status as the bar shows it: in a game, online, busy, away or offline. */
export type Presence = "play" | "online" | "busy" | "away" | "offline";

/** Turns any rejection (a string on 1.3.1, a TypeError on 1.4.1) into a message. */
export function errorText(e: unknown): string {
  const any = e as { message?: unknown } | null;
  return String(any?.message ?? e);
}

async function getJson(url: string, headers: Record<string, string>): Promise<unknown> {
  const res = await fetch(url, { headers });
  if (res.status === 401 || res.status === 403) throw new Error("Bad API key");
  if (res.status === 404) throw new Error("No such SteamID");
  if (res.status === 429) throw new Error("Server busy");
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export type Profile = {
  /** XPM2 14x14, made for the picture beside the text; null when Steam's avatar could not be read. */
  avatar: string | null;
};

export type Friend = {
  name: string;
  presence: Presence;
  game: string | null;
  gameId: number | null;
  /** XPM2 14x14. */
  avatar: string | null;
  /** XPM2 7x7, for a row of faces. */
  face: string | null;
};

export type Friends = { friends: Friend[]; online: number; inGame: number; private: boolean };

export type NowGame = {
  appId: number;
  name: string;
  /** Unix seconds: when the server first saw it running. */
  since: number;
  /** XPM2 14x14, Steam's own icon of the game. */
  icon: string | null;
  /** `last`: the name of the latest one unlocked. */
  achievements: { done: number; total: number; last: string | null } | null;
};

export type Now = {
  presence: Presence;
  game: NowGame | null;
  /** While no game runs: the game played last, `at` in Unix seconds. */
  last: { name: string; at: number } | null;
};

/**
 * Who asks, for the server's analytics later: the app and its version, the firmware, and an id made up on this bar
 * (random, not the bar's serial). Sent with every request; the server takes them and does nothing with them yet.
 */
const client: Record<string, string> = {};
export function setClient(app: string, firmware: string | null, installId: string): void {
  client["X-Client"] = firmware ? `${app} (BUSY Bar ${firmware})` : app;
  client["X-Install-Id"] = installId;
}

/** `steamId`: the profile as typed in the settings (an id, a link or a custom name); the server reads it. */
const ask = (server: string, path: string, key: string) =>
  getJson(`${server}/api/busybar/steam/${path}`, { ...client, "X-Steam-Key": key });

export async function serverNow(server: string, key: string, steamId: string): Promise<Now> {
  const body = (await ask(server, `now?steamid=${encodeURIComponent(steamId)}`, key)) as Now;
  if (typeof body?.presence !== "string") throw new Error("Bad server answer");
  return body;
}

export async function serverProfile(
  server: string,
  key: string,
  steamId: string,
): Promise<Profile> {
  const body = (await ask(
    server,
    `profile?steamid=${encodeURIComponent(steamId)}`,
    key,
  )) as Profile;
  if (!body || !("avatar" in body)) throw new Error("Bad server answer");
  return body;
}

export async function serverFriends(
  server: string,
  key: string,
  steamId: string,
): Promise<Friends> {
  const body = (await ask(
    server,
    `friends?steamid=${encodeURIComponent(steamId)}`,
    key,
  )) as Friends;
  if (!Array.isArray(body?.friends)) throw new Error("Bad server answer");
  return body;
}

/** One line of a game's card, laid out by the server for the bar's fonts: drawn as it comes. */
export type CardLine = {
  text: string;
  font: "small" | "normal" | "bold";
  /** title: the name; fact: grey; accent: the one line in colour; body: the summary; gap: a blank line */
  kind: "title" | "fact" | "accent" | "body" | "gap";
};

export type SaleGame = {
  appId: number;
  name: string;
  /** "-90%" */
  discount: string;
  /** "3,49 EUR"; without the currency when it would not fit beside the discount */
  price: string;
  /** XPM2 14x14, Steam's own icon of the game. */
  icon: string | null;
};

export type Sales = {
  total: number;
  /** The first screen's lines; null when nothing is on sale. */
  summary: { title: string; line: string } | null;
  games: SaleGame[];
  private: boolean;
};

export async function serverSales(server: string, key: string, steamId: string): Promise<Sales> {
  const body = (await ask(server, `sales?steamid=${encodeURIComponent(steamId)}`, key)) as Sales;
  if (!Array.isArray(body?.games) || body.games.some((game) => !Number.isInteger(game.appId)))
    throw new Error("Bad server answer");
  return body;
}

export async function serverSaleCard(
  server: string,
  key: string,
  steamId: string,
  appId: number,
): Promise<CardLine[]> {
  const body = (await ask(
    server,
    `sales/card?steamid=${encodeURIComponent(steamId)}&appid=${appId}`,
    key,
  )) as { appId: number; lines: CardLine[] };
  if (body?.appId !== appId || !Array.isArray(body.lines)) throw new Error("Bad server answer");
  return body.lines;
}
