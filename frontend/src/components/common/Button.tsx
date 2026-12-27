import type { ButtonHTMLAttributes } from "react";

const styles = {
  primary: "bg-plum text-white hover:opacity-90",
  secondary: "bg-white text-plum border border-plum/30 hover:bg-lavender",
  emergency: "bg-sos text-white hover:opacity-90",
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof styles;
};

export default function Button({ variant = "primary", className = "", ...props }: Props) {
  return (
    <button
      type="button"
      className={`min-h-12 rounded-xl px-5 font-semibold disabled:opacity-50 ${styles[variant]} ${className}`}
      {...props}
    />
  );
}
