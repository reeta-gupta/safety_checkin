import { useEffect, useRef, useState } from "react";
import { markSafe, sendSos } from "../services/api";
import { getPosition, type Position } from "../services/location";

const SECONDS = 10;
const KEY = "sosTrips";
const openTrips = (): number[] => JSON.parse(localStorage.getItem(KEY) || "[]");

export type SosState = "idle" | "counting" | "sending" | "sent" | "failed" | "safe" | "safeFailed";

// Lives in the layout, so changing pages does not stop the countdown.
export function useSos() {
  const [state, setState] = useState<SosState>(openTrips().length ? "sent" : "idle");
  const [left, setLeft] = useState(SECONDS);
  const deadline = useRef(0);
  const busy = useRef(false);
  const position = useRef<Promise<Position | null>>(Promise.resolve(null));
  const [withLocation, setWithLocation] = useState(false);

  async function send() {
    if (busy.current) return;
    busy.current = true;
    setState("sending");
    try {
      // wait 2 seconds at most, then send without location
      const late = new Promise<null>((resolve) => setTimeout(() => resolve(null), 2000));
      const found = await Promise.race([position.current, late]);
      const { trip_id } = await sendSos(found);
      setWithLocation(found !== null);
      localStorage.setItem(KEY, JSON.stringify([...openTrips(), trip_id]));
      setState("sent");
    } catch {
      setState("failed");
    }
    busy.current = false;
  }

  useEffect(() => {
    if (state !== "counting") return;
    const timer = setInterval(() => {
      const remaining = Math.ceil((deadline.current - Date.now()) / 1000);
      setLeft(Math.max(remaining, 0));
      if (remaining <= 0) {
        clearInterval(timer);
        send();
      }
    }, 200);
    return () => clearInterval(timer);
  }, [state]);

  function start() {
    position.current = getPosition(); // look up during the countdown
    deadline.current = Date.now() + SECONDS * 1000;
    setLeft(SECONDS);
    setState("counting");
  }

  async function safe() {
    try {
      for (const id of openTrips()) {
        try {
          await markSafe(id);
        } catch (error) {
          if ((error as Error).message !== "404") throw error; // 404: already safe
        }
        localStorage.setItem(KEY, JSON.stringify(openTrips().filter((x) => x !== id)));
      }
      setState("safe");
    } catch {
      setState("safeFailed");
    }
  }

  return { state, withLocation, left, start, send, safe, cancel: () => setState("idle") };
}

export type Sos = ReturnType<typeof useSos>;
