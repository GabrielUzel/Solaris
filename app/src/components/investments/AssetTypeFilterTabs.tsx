import type { AssetType } from "../../api/investments/types";
import SegmentedControl from "../SegmentedControl";
import { assetTypeLabels } from "./labels";

type Props = {
  value: AssetType | null;
  onChange: (value: AssetType | null) => void;
};

type TabValue = AssetType | "ALL";

const tabs: { label: string; value: TabValue }[] = [
  { label: "Todos", value: "ALL" },
  { label: assetTypeLabels.STOCK, value: "STOCK" },
  { label: assetTypeLabels.REIT_FII, value: "REIT_FII" },
  { label: assetTypeLabels.FIXED_INCOME, value: "FIXED_INCOME" },
];

export default function AssetTypeFilterTabs({ value, onChange }: Props) {
  return (
    <SegmentedControl
      ariaLabel="Filtrar por tipo de ativo"
      options={tabs}
      value={value ?? "ALL"}
      onChange={(next) => onChange(next === "ALL" ? null : next)}
    />
  );
}
