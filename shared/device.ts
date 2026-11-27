import { BusyBarAppClient } from "@busy-app/busy-lib";

/** Shared client for the bar's HTTP API: pass it to busy-lib's functions (`displayDraw(client, ...)`). */
export const client = new BusyBarAppClient({ addr: __BUSY_ADDR__ });
