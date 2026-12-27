import { useOutletContext } from "react-router-dom";
import Button from "../components/common/Button";
import Card from "../components/common/Card";
import type { Sos } from "../hooks/useSos";

export default function SosPage() {
  const { state, withLocation, left, start, send, safe, cancel } = useOutletContext<Sos>();

  return (
    <div className="space-y-4 text-center">
      <h1 className="text-3xl font-bold text-plum">Emergency SOS</h1>

      <p role="status" className="min-h-7 text-lg font-semibold">
        {state === "counting" && "Sending SOS soon. Cancel if this was a mistake."}
        {state === "sending" && "Sending SOS..."}
        {state === "sent" && "SOS received by server. Telegram messages are sent by the worker."}
        {state === "failed" && "SOS NOT confirmed. Call 112 now, or try again."}
        {state === "safe" && "Marked safe."}
        {state === "safeFailed" && "NOT marked safe. Try again."}
      </p>

      {state === "sent" && withLocation && <p>Your location was included.</p>}

      {state === "counting" ? (
        <>
          <p className="text-7xl font-bold text-sos" aria-hidden>{left}</p>
          <Button variant="emergency" className="w-full" onClick={send}>Send now</Button>
          <Button variant="secondary" className="w-full" onClick={cancel}>Cancel</Button>
        </>
      ) : (
        <Button
          variant="emergency"
          className="mx-auto block h-48 w-48 !rounded-full text-4xl"
          disabled={state === "sending"}
          onClick={start}
        >
          SOS
        </Button>
      )}

      {(state === "sent" || state === "safeFailed") && (
        <Button className="w-full" onClick={safe}>I'm safe</Button>
      )}

      <a className="block rounded-xl border border-sos p-3 font-bold text-sos" href="tel:112">
        Call 112
      </a>

      <Card tone="lavender">
        <p>
          Keep this screen open during the countdown. Allow location so your contacts get a map link. This app does not contact the police
          and does not replace 112.
        </p>
      </Card>
    </div>
  );
}
