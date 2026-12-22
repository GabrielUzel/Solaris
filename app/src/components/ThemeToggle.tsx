import { useTheme } from "../hooks/useTheme";
import Button from "./Button";
import Sun from "../assets/icons/sun.svg?react";
import Moon from "../assets/icons/moon.svg?react";

export default function ThemeToggle() {
  const { theme, toggle } = useTheme();

  const Icon = theme === "dark" ? Sun : Moon;
  const label = theme === "dark" ? "Usar tema claro" : "Usar tema escuro";

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      aria-label={label}
      title={label}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
    </Button>
  );
}
