const CLIENT = "playdamnit-busybar";
const SCOPE = "busybar:read";
const GRANT = "urn:ietf:params:oauth:grant-type:device_code";

type DeviceCode = {
  device_code: string;
  user_code: string;
  verification_uri: string;
  expires_in: number;
  interval: number;
};

type TokenReply = { access_token?: string; error?: string };

async function post(origin: string, path: string, body: Record<string, string>) {
  return fetch(origin + "/api/auth/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: Object.keys(body)
      .map((key) => key + "=" + encodeURIComponent(body[key]!))
      .join("&"),
    redirect: "error",
  });
}

export async function beginPairing(origin: string): Promise<DeviceCode> {
  const response = await post(origin, "device/code", { client_id: CLIENT, scope: SCOPE });
  if (!response.ok) throw new Error("Pairing unavailable");
  const code = (await response.json()) as DeviceCode;
  if (
    !code.device_code ||
    !code.user_code ||
    !code.verification_uri ||
    !(code.interval > 0) ||
    !(code.expires_in > 0)
  )
    throw new Error("Invalid pairing response");
  return code;
}

export async function pollPairing(origin: string, code: DeviceCode): Promise<TokenReply> {
  const response = await post(origin, "busybar/token", {
    client_id: CLIENT,
    grant_type: GRANT,
    device_code: code.device_code,
  });
  const reply = (await response.json()) as TokenReply;
  return response.ok ? { access_token: reply.access_token } : { error: reply.error };
}
