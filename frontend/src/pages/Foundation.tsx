import Button from "../components/common/Button";
import Card from "../components/common/Card";

export default function Foundation() {
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold text-plum">Design preview</h1>
      <p>These buttons and cards are samples only. Nothing is sent.</p>
      <div className="flex flex-wrap gap-3">
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="emergency">Emergency style</Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card tone="mint" title="All safe">Sample status card.</Card>
        <Card tone="powder" title="Journey active">Sample status card.</Card>
        <Card tone="lavender" title="Check-in approaching">Sample status card.</Card>
        <Card tone="blush" title="Journey overdue">Sample status card.</Card>
      </div>
    </div>
  );
}
