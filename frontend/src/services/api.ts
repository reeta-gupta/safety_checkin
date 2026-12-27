import type { Position } from "./location";

const USER_ID = 1; // until login is added

async function post(url: string, body?: object) {
  const res = await fetch(`/api${url}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

export const sendSos = (position: Position | null): Promise<{ trip_id: number }> =>
  post("/sos", { user_id: USER_ID, ...position });
export const markSafe = (tripId: number) => post(`/trips/${tripId}/safe`);
