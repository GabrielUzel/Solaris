import { ReactNode, useEffect, useRef } from "react";
import Sidebar, { navSections } from "../components/Sidebar";
import { Route } from "../hooks/useRouter";

type Props = {
  current: Route;
  navigate: (route: Route) => void;
  children: ReactNode;
};

const shortcutRoutes: Record<string, Route> = {
  ...Object.fromEntries(
    navSections.flatMap((section) =>
      section.items.map((item) => [item.shortcut, item.route]),
    ),
  ),
  ",": "settings",
};

export default function MainLayout({ current, navigate, children }: Props) {
  const mainRef = useRef<HTMLElement>(null);

  // Ctrl+1..6 e Ctrl+, trocam de página de qualquer lugar.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey)
        return;

      const route = shortcutRoutes[event.key];
      if (!route) return;

      event.preventDefault();
      navigate(route);
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [navigate]);

  // Esc fecha o modal/drawer mais recente. Escuta em window para rodar
  // depois dos popovers (Dropdown, DateInput), que marcam o evento quando
  // consomem o Esc.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;

      const overlays = document.querySelectorAll("[data-overlay]");
      const top = overlays[overlays.length - 1];
      const close = top?.querySelector<HTMLElement>(
        ":scope > [data-overlay-close]",
      );
      if (!close) return;

      event.preventDefault();
      close.click();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [current]);

  return (
    <div className="relative flex h-screen w-full overflow-hidden bg-primary-background text-primary-text">
      <Sidebar current={current} navigate={navigate} />
      <main ref={mainRef} className="relative min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-8 pt-7 pb-12">
          {children}
        </div>
      </main>
    </div>
  );
}
