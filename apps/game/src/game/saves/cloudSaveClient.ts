import type { SavedGameV3 } from "./saveGame";

export type CloudSaveConfig = { api: string; cognito: string; client: string; callback: string };
const attemptKey = "scammaze_cloud_pkce_attempt";
let token: { value: string; until: number } | undefined;
const scope = "scammaze-save/progress";

function serviceOrigin(raw: unknown, host: RegExp) {
  if (typeof raw !== "string" || !raw) return undefined;
  try {
    const url = new URL(raw);
    if (url.protocol === "https:" && host.test(url.hostname) && url.pathname === "/" &&
        !url.search && !url.hash && !url.username && !url.password && !url.port) return url.origin;
  } catch { /* invalid config is the same as cloud disabled */ }
}
export function cloudSaveConfig(): CloudSaveConfig | undefined {
  const api = serviceOrigin(import.meta.env.VITE_CLOUD_SAVE_API, /^[a-z0-9]+\.execute-api\.[a-z0-9-]+\.amazonaws\.com$/);
  const cognito = serviceOrigin(import.meta.env.VITE_COGNITO_DOMAIN, /^[a-z0-9-]+\.auth\.[a-z0-9-]+\.amazoncognito\.com$/);
  const client = import.meta.env.VITE_COGNITO_CLIENT_ID;
  return api && cognito && typeof client === "string" && /^[a-zA-Z0-9]{1,128}$/.test(client)
    ? { api, cognito, client, callback: window.location.origin + "/" } : undefined;
}
const randomHex = () => Array.from(crypto.getRandomValues(new Uint8Array(32)),
  (x) => x.toString(16).padStart(2, "0")).join("");
const base64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export async function startCloudSignIn(config: CloudSaveConfig) {
  const verifier = randomHex(), state = randomHex();
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const code_challenge = base64url(new Uint8Array(hash));
  const query = new URLSearchParams({ response_type: "code", client_id: config.client,
    redirect_uri: config.callback, scope, state, code_challenge, code_challenge_method: "S256" });
  sessionStorage.setItem(attemptKey, JSON.stringify({ verifier, state, sent: Date.now() }));
  window.location.assign(config.cognito + "/oauth2/authorize?" + query);
}
export async function finishCloudSignIn(config: CloudSaveConfig) {
  const url = new URL(window.location.href);
  const code = url.searchParams.get("code"), state = url.searchParams.get("state");
  if (!code && !url.searchParams.has("error")) return false;
  const attempt = sessionStorage.getItem(attemptKey);
  // Don't consume unrelated URL parameters from other app features.
  if (!attempt) return false;
  sessionStorage.removeItem(attemptKey);
  for (const key of ["code", "state", "error", "error_description"]) url.searchParams.delete(key);
  history.replaceState(history.state, "", url);
  const { verifier, state: expected, sent } = JSON.parse(attempt) as { verifier: string; state: string; sent: number };
  if (!code || !state || state !== expected || typeof verifier !== "string" ||
      !Number.isFinite(sent) || Date.now() - sent > 10 * 60_000) throw new Error("login");
  const params = new URLSearchParams({ grant_type: "authorization_code", client_id: config.client,
    redirect_uri: config.callback, code, code_verifier: verifier });
  const response = await fetch(config.cognito + "/oauth2/token", { method: "POST",
    body: params, credentials: "omit", redirect: "error", signal: AbortSignal.timeout(12_000) });
  if (!response.ok) throw new Error("login");
  const { access_token, expires_in } = await response.json() as { access_token?: string; expires_in?: number };
  if (typeof access_token !== "string" || typeof expires_in !== "number" ||
      !Number.isFinite(expires_in) || expires_in < 30) throw new Error("login");
  token = { value: access_token, until: Date.now() + expires_in * 1000 - 10_000 };
  return true;
}
export const hasCloudSession = () => token !== undefined && token.until > Date.now();
export function endCloudSession(config: CloudSaveConfig) {
  token = undefined;
  sessionStorage.removeItem(attemptKey);
  const query = new URLSearchParams({ client_id: config.client, logout_uri: config.callback });
  window.location.assign(config.cognito + "/logout?" + query);
}

type SlotInfo = { revision: string; updatedAt: string; save: unknown };
type Body = { expectedRevision: string | null; save?: SavedGameV3 };
async function call(config: CloudSaveConfig, method: string, body?: Body) {
  if (!token || !hasCloudSession()) throw new Error("login");
  const headers = { authorization: "Bearer " + token.value, ...(body ? {"content-type": "application/json"} : {}) };
  const response = await fetch(config.api + "/v1/save", { method, headers, cache: "no-store",
    credentials: "omit", redirect: "error", body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(12_000) });
  if (response.status === 401 || response.status === 403) { token = undefined; throw new Error("login"); }
  if (response.status === 409) throw new Error("conflict");
  if (response.status === 413) throw new Error("too-large");
  if (response.status === 400) throw new Error("invalid");
  if (method === "GET" && response.status === 404) return null;
  if (!response.ok) throw new Error("unavailable");
  return response;
}
export async function readCloudSave(config: CloudSaveConfig): Promise<SlotInfo | null> {
  const response = await call(config, "GET");
  if (!response) return null;
  const data = await response.json() as Partial<SlotInfo>;
  if (!data || typeof data.revision !== "string" || typeof data.updatedAt !== "string" ||
      !Number.isFinite(Date.parse(data.updatedAt)) || data.save === undefined) throw new Error("invalid");
  return data as SlotInfo;
}
export async function writeCloudSave(config: CloudSaveConfig, expectedRevision: string | null, save: SavedGameV3) {
  const response = await call(config, "PUT", { expectedRevision, save });
  const data = await response?.json() as { revision?: string } | undefined;
  if (!data || typeof data.revision !== "string") throw new Error("invalid");
  return { revision: data.revision };
}
export async function deleteCloudSave(config: CloudSaveConfig, expectedRevision: string) {
  await call(config, "DELETE", { expectedRevision });
}
