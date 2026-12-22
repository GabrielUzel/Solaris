import { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "danger" | "ghost";
type Size = "md" | "sm" | "icon";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
};

const variantClasses: Record<Variant, string> = {
  primary:
    "bg-button-background text-inverted-text hover:bg-button-hover font-semibold",
  secondary:
    "border border-primary-border bg-card-background text-primary-text hover:border-strong-border hover:bg-hover-background",
  danger: "bg-error text-white hover:brightness-110",
  ghost:
    "bg-transparent text-secondary-text hover:bg-hover-background hover:text-primary-text",
};

const sizeClasses: Record<Size, string> = {
  md: "h-9 px-3.5 text-sm",
  sm: "h-8 px-2.5 text-[13px]",
  icon: "h-8 w-8 shrink-0 p-0",
};

export default function Button({
  variant = "primary",
  size = "md",
  className = "",
  children,
  type = "button",
  ...props
}: Props) {
  return (
    <button
      type={type}
      className={[
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-45",
        variantClasses[variant],
        sizeClasses[size],
        className,
      ].join(" ")}
      {...props}
    >
      {children}
    </button>
  );
}
