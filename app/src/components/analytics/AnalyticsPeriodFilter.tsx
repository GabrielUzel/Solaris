import type { AnalyticsPeriodOption } from "../../hooks/use-financial-analytics";
import SegmentedControl from "../SegmentedControl";

type Props = {
  period: AnalyticsPeriodOption;
  onChange: (period: AnalyticsPeriodOption) => void;
};

const OPTIONS: { value: AnalyticsPeriodOption; label: string }[] = [
  { value: "LAST_3_MONTHS", label: "3 meses" },
  { value: "LAST_6_MONTHS", label: "6 meses" },
  { value: "LAST_12_MONTHS", label: "12 meses" },
  { value: "SINCE_BEGINNING", label: "Tudo" },
];

export default function AnalyticsPeriodFilter({ period, onChange }: Props) {
  return (
    <SegmentedControl
      ariaLabel="Período da análise"
      options={OPTIONS}
      value={period}
      onChange={onChange}
    />
  );
}
