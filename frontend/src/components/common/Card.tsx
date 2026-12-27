import type { ReactNode } from "react";

const tones = {
  white: "bg-white",
  blush: "bg-blush",
  lavender: "bg-lavender",
  powder: "bg-powder",
  mint: "bg-mint",
};

type Props = { title?: string; tone?: keyof typeof tones; children: ReactNode };

export default function Card({ title, tone = "white", children }: Props) {
  return (
    <section className={`rounded-2xl p-5 shadow-card ${tones[tone]}`}>
      {title && <h2 className="mb-2 text-lg font-semibold text-plum">{title}</h2>}
      {children}
    </section>
  );
}
