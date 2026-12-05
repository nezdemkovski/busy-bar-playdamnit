/** Steam's status as the bar shows it: in a game, online, busy, away or offline. */
export type Presence = "play" | "online" | "busy" | "away" | "offline";

/** Turns any rejection (a string on 1.3.1, a TypeError on 1.4.1) into a message. */
export function errorText(e: unknown): string {
  const any = e as { message?: unknown } | null;
  return String(any?.message ?? e);
}

export class DeviceTokenRejected extends Error {}

async function getJson(url: string, headers: Record<string, string>): Promise<unknown> {
  const res = await fetch(url, { headers, redirect: "error" });
  if (res.status === 401) throw new DeviceTokenRejected("Reconnect BUSY Bar");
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

const ask = (server: string, path: string, token: string) =>
  getJson(`${server}/api/busybar/${path}`, { Authorization: `Bearer ${token}` });

export async function serverNow(server: string, token: string): Promise<Now> {
  const body = (await ask(server, "now", token)) as Now;
  if (typeof body?.presence !== "string") throw new Error("Bad server answer");
  return body;
}

export async function serverProfile(server: string, token: string): Promise<Profile> {
  const body = (await ask(server, "profile", token)) as Profile;
  if (!body || !("avatar" in body)) throw new Error("Bad server answer");
  return body;
}

export async function serverFriends(server: string, token: string): Promise<Friends> {
  const body = (await ask(server, "friends", token)) as Friends;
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

export async function serverSales(server: string, token: string): Promise<Sales> {
  const body = (await ask(server, "sales", token)) as Sales;
  if (!Array.isArray(body?.games) || body.games.some((game) => !Number.isInteger(game.appId)))
    throw new Error("Bad server answer");
  return body;
}

export async function serverSaleCard(
  server: string,
  token: string,
  appId: number,
): Promise<CardLine[]> {
  const body = (await ask(server, `sales/card?appid=${appId}`, token)) as {
    appId: number;
    lines: CardLine[];
  };
  if (body?.appId !== appId || !Array.isArray(body.lines)) throw new Error("Bad server answer");
  return body.lines;
}
