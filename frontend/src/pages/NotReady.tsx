import Card from "../components/common/Card";

export default function NotReady({ title }: { title: string }) {
  return (
    <Card tone="blush" title={`${title}: not connected yet`}>
      <p>
        This preview cannot send alerts. Use your current screen at{" "}
        <a className="underline" href="http://127.0.0.1:8000">127.0.0.1:8000</a>.
      </p>
      <p className="mt-3">
        In danger?{" "}
        <a className="font-bold text-sos underline" href="tel:112">Call 112</a>
      </p>
    </Card>
  );
}
