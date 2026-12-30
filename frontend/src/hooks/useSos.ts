import { useEffect, useRef, useState } from "react";
import { cancelSos, markSafe, sendLocation, sendSosNow, startSos } from "../services/api";
import { getPosition, type Position } from "../services/location";

const SECONDS = 10;
const KEY = "sosTrips";
const DEADLINE = "sosDeadline";
const openTrips = (): number[] => JSON.parse(localStorage.getItem(KEY) || "[]");
const savedDeadline = () => Number(localStorage.getItem(DEADLINE) || 0);
const removeTrip = (id: number) =>
  localStorage.setItem(KEY, JSON.stringify(openTrips().filter((x) => x !== id)));

export type SosState = "idle" | "counting" | "offline" | "sent" | "safe" | "safeFailed";

// The server runs the real countdown. This one only shows it.
export function useSos() {
  const [state, setState] = useState<SosState>(() => {
    if (!openTrips().length) return "idle";
    return savedDeadline() > Date.now() ? "counting" : "sent";
  });
  const [left, setLeft] = useState(SECONDS);
  const [note, setNote] = useState("");
  const [withLocation, setWithLocation] = useState(false);
  const attempt = useRef(0); // changes on cancel, to stop retries
  const current = useRef<number | null>(state === "counting" ? openTrips().at(-1)! : null);

  // Tell the server at once, and keep trying if it cannot be reached.
  async function register(mine: number) {
    while (attempt.current === mine) {
      const remaining = Math.max(Math.ceil((savedDeadline() - Date.now()) / 1000), 0);
      try {
        const { trip_id } = await startSos(remaining);
        if (attempt.current !== mine) {
          await cancelSos(trip_id).catch(() => {}); // cancelled while we were sending
          return;
        }
        localStorage.setItem(KEY, JSON.stringify([...openTrips(), trip_id]));
        current.current = trip_id;
        setNote("");
        setState(remaining ? "counting" : "sent");
        const position = await getPosition();
        if (position) {
          await sendLocation(trip_id, position).then(() => setWithLocation(true), () => {});
        }
        return;
      } catch {
        setNote("Not reaching the server yet. Still trying. Call 112 if in danger.");
        await new Promise((resolve) => setTimeout(resolve, 3000));
      }
    }
  }

  function start() {
    localStorage.setItem(DEADLINE, String(Date.now() + SECONDS * 1000));
    current.current = null;
    setLeft(SECONDS);
    setNote("");
    setWithLocation(false);
    setState("counting");
    register(++attempt.current);
  }

  useEffect(() => {
    if (state !== "counting") return;
    const tick = () => {
      const remaining = Math.ceil((savedDeadline() - Date.now()) / 1000);
      setLeft(Math.max(remaining, 0));
      if (remaining <= 0) setState(current.current === null ? "offline" : "sent");
    };
    tick();
    const timer = setInterval(tick, 200);
    return () => clearInterval(timer);
  }, [state]);

  function finishCancel(message: string) {
    attempt.current++;
    localStorage.removeItem(DEADLINE);
    setNote(message);
    setState(openTrips().length ? "sent" : "idle");
  }

  async function cancel() {
    const id = current.current;
    if (id === null) return finishCancel("Cancelled.");
    try {
      await cancelSos(id);
      removeTrip(id);
      current.current = null;
      finishCancel("Cancelled. No alert was sent.");
    } catch (error) {
      if ((error as Error).message === "409") {
        finishCancel("Too late to cancel. Tap I'm safe to tell your contacts.");
        setState("sent");
      } else {
        setNote("NOT cancelled. The SOS will still be sent. Try again.");
      }
    }
  }

  async function sendNow() {
    const id = current.current;
    if (id === null) return setNote("Not reaching the server. Call 112.");
    try {
      await sendSosNow(id);
      localStorage.removeItem(DEADLINE);
      setState("sent");
    } catch {
      setNote("Could not send early. It will still send when the countdown ends.");
    }
  }

  // Share new positions while an SOS is open and this page stays open.
  const [sharedAt, setSharedAt] = useState("");
  useEffect(() => {
    if (state === "safe" || !openTrips().length || !navigator.geolocation) return;
    let lastSent = 0;
    let latest: Position | null = null;
    async function share() {
      if (!latest || Date.now() - lastSent < 15000) return;
      const position = latest;
      latest = null;
      lastSent = Date.now();
      try {
        for (const id of openTrips()) await sendLocation(id, position);
        setSharedAt(new Date().toLocaleTimeString());
      } catch {
        latest = latest ?? position; // try again
        setSharedAt("");
      }
    }
    const watch = navigator.geolocation.watchPosition(
      ({ coords }) => {
        latest = { lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy };
        share();
      },
      () => setSharedAt(""),
      { enableHighAccuracy: true },
    );
    const timer = setInterval(share, 5000);
    return () => {
      navigator.geolocation.clearWatch(watch);
      clearInterval(timer);
      setSharedAt("");
    };
  }, [state]);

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
      localStorage.removeItem(DEADLINE);
      setState("safe");
    } catch {
      setState("safeFailed");
    }
  }

  return { state, note, sharedAt, withLocation, left, start, sendNow, safe, cancel };
}

export type Sos = ReturnType<typeof useSos>;
