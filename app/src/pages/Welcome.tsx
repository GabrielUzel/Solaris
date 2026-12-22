import { Route } from "../hooks/useRouter";
import Button from "../components/Button";
import Logo from "../assets/icons/logo.svg?react";

type Props = {
  navigate: (route: Route) => void;
};

export default function Welcome({ navigate }: Props) {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-primary-background text-primary-text">
      <div className="flex w-full max-w-xs flex-col items-center gap-8 text-center">
        <Logo className="h-20 w-20" role="img" aria-label="Logo Solaris" />
        <div className="flex flex-col gap-1.5">
          <h1 className="text-2xl font-semibold tracking-tight text-primary-text">
            Solaris
          </h1>
          <p className="text-sm text-secondary-text">
            Orçamento mensal, cartões e investimentos
          </p>
        </div>
        <Button
          autoFocus
          className="w-full"
          onClick={() => navigate("dashboard")}
        >
          Começar
          <span className="kbd border-inverted-text/25 text-inverted-text/70">
            ↵
          </span>
        </Button>
      </div>
    </div>
  );
}
