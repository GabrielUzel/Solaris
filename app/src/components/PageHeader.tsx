import { ReactNode } from "react";

type Props = {
  title: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
};

export default function PageHeader({ title, meta, actions }: Props) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="text-[22px] leading-7 font-semibold tracking-[-0.01em] text-primary-text">
          {title}
        </h1>
        {meta != null && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-secondary-text">
            {meta}
          </div>
        )}
      </div>
      {actions != null && (
        <div className="flex items-center gap-2">{actions}</div>
      )}
    </div>
  );
}
