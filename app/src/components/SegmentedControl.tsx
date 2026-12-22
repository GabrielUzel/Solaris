type Option<T extends string> = {
  label: string;
  value: T;
};

type Props<T extends string> = {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  className?: string;
};

export default function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className = "",
}: Props<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={`inline-flex h-8 w-fit items-center rounded-lg border border-primary-border bg-secondary-background p-0.5 ${className}`}
    >
      {options.map((option) => {
        const active = option.value === value;

        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={[
              "h-full rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-colors",
              active
                ? "bg-card-background text-primary-text shadow-[0_0_0_1px_var(--primary-border)]"
                : "text-secondary-text hover:text-primary-text",
            ].join(" ")}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
