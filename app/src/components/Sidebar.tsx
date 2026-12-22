import { Route } from "../hooks/useRouter";
import Dashboard from "../assets/icons/dashboard.svg?react";
import Category from "../assets/icons/category.svg?react";
import Card from "../assets/icons/card.svg?react";
import Logo from "../assets/icons/logo.svg?react";
import Investment from "../assets/icons/investment.svg?react";
import History from "../assets/icons/history.svg?react";
import Chart from "../assets/icons/chart.svg?react";
import Settings from "../assets/icons/settings.svg?react";
import ThemeToggle from "../components/ThemeToggle";

type Icon = React.ComponentType<React.SVGProps<SVGSVGElement>>;

export type NavItem = {
  label: string;
  route: Route;
  Icon: Icon;
  shortcut: string;
};

type NavSection = {
  title: string;
  items: NavItem[];
};

export const navSections: NavSection[] = [
  {
    title: "Orçamento",
    items: [
      { label: "Mês atual", route: "dashboard", Icon: Dashboard, shortcut: "1" },
      { label: "Histórico", route: "history", Icon: History, shortcut: "2" },
      { label: "Cartões", route: "cards", Icon: Card, shortcut: "3" },
      { label: "Categorias", route: "categories", Icon: Category, shortcut: "4" },
    ],
  },
  {
    title: "Análise",
    items: [
      { label: "Análises", route: "analytics", Icon: Chart, shortcut: "5" },
      {
        label: "Investimentos",
        route: "investments",
        Icon: Investment,
        shortcut: "6",
      },
    ],
  },
];

type Props = {
  current: Route;
  navigate: (route: Route) => void;
};

export default function Sidebar({ current, navigate }: Props) {
  return (
    <aside className="flex h-full w-52 shrink-0 flex-col border-r border-primary-border bg-menu-background">
      <div className="flex h-14 items-center gap-2.5 px-4">
        <Logo className="h-6 w-6" role="img" aria-label="Logo Solaris" />
        <span className="text-sm font-semibold tracking-tight text-primary-text">
          Solaris
        </span>
      </div>

      <nav className="flex flex-1 flex-col gap-5 overflow-y-auto px-2 pt-2">
        {navSections.map((section) => (
          <div key={section.title} className="flex flex-col gap-0.5">
            <span className="px-2.5 pb-1 text-[11px] font-medium tracking-wide text-tertiary-text uppercase">
              {section.title}
            </span>
            {section.items.map((item) => (
              <NavButton
                key={item.route}
                item={item}
                active={current === item.route}
                onClick={() => navigate(item.route)}
              />
            ))}
          </div>
        ))}
      </nav>

      <div className="flex items-center justify-between gap-1 border-t border-primary-border px-2 py-2">
        <NavButton
          item={{
            label: "Configurações",
            route: "settings",
            Icon: Settings,
            shortcut: ",",
          }}
          active={current === "settings"}
          onClick={() => navigate("settings")}
          compact
        />
        <ThemeToggle />
      </div>
    </aside>
  );
}

function NavButton({
  item,
  active,
  onClick,
  compact = false,
}: {
  item: NavItem;
  active: boolean;
  onClick: () => void;
  compact?: boolean;
}) {
  const { Icon, label, shortcut } = item;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      title={`${label} (Ctrl+${shortcut})`}
      className={[
        "group flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] font-medium transition-colors",
        compact ? "flex-1" : "w-full",
        active
          ? "bg-hover-background text-primary-text"
          : "text-secondary-text hover:bg-hover-background/60 hover:text-primary-text",
      ].join(" ")}
    >
      <Icon
        className={`h-4 w-4 shrink-0 stroke-[1.75] ${active ? "text-primary" : ""}`}
        aria-hidden="true"
      />
      <span className="flex-1 truncate">{label}</span>
      <span
        className={`kbd ${active ? "" : "opacity-0 group-hover:opacity-100"}`}
        aria-hidden="true"
      >
        {shortcut}
      </span>
    </button>
  );
}
