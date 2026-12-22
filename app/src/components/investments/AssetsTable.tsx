import { useState } from "react";
import type { Asset, AssetType } from "../../api/investments/types";
import {
  useAssets,
  useDeactivateAsset,
  useReactivateAsset,
} from "../../hooks/useAssetSearch";
import Button from "../Button";
import Panel, { PanelEmpty } from "../Panel";
import SegmentedControl from "../SegmentedControl";
import { useToast } from "../Toast";
import { ModalShell } from "./ReinvestmentModal";
import { assetMarketLabels, assetTypeLabels } from "./labels";
import CircleMinusIcon from "../../assets/icons/circle-minus.svg?react";
import CircleCheckIcon from "../../assets/icons/circle-check.svg?react";

type Props = {
  assetType: AssetType | null;
  onCreateClick: () => void;
};

type Tab = "active" | "inactive";

export default function AssetsTable({ assetType, onCreateClick }: Props) {
  const [tab, setTab] = useState<Tab>("active");
  const { data, loading, error, refetch } = useAssets(tab === "active");

  const allAssets = data?.assets ?? [];
  const assets = assetType
    ? allAssets.filter((asset) => asset.assetType === assetType)
    : allAssets;

  return (
    <Panel
      flush
      title="Ativos cadastrados"
      description={loading ? undefined : String(assets.length)}
      actions={
        <>
          <SegmentedControl
            ariaLabel="Situação dos ativos"
            options={[
              { label: "Ativos", value: "active" },
              { label: "Desativados", value: "inactive" },
            ]}
            value={tab}
            onChange={(next: Tab) => setTab(next)}
          />
          <Button variant="secondary" size="sm" onClick={onCreateClick}>
            Novo ativo
          </Button>
        </>
      }
    >
      {loading && allAssets.length === 0 ? (
        <div className="h-40 animate-pulse bg-hover-background/40" />
      ) : error && allAssets.length === 0 ? (
        <div className="flex items-center justify-between gap-4 p-4">
          <p className="text-sm text-secondary-text">
            Não foi possível carregar os ativos.
          </p>
          <Button variant="secondary" size="sm" onClick={() => refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : assets.length === 0 ? (
        <PanelEmpty>
          {tab === "inactive"
            ? "Nenhum ativo desativado."
            : assetType
              ? "Nenhum ativo encontrado para este filtro."
              : "Nenhum ativo cadastrado ainda."}
        </PanelEmpty>
      ) : (
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Ticker</th>
                <th>Nome</th>
                <th>Tipo</th>
                <th>Mercado</th>
                <th>Moeda</th>
                <th>
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {assets.map((asset) => (
                <AssetRow key={asset.id} asset={asset} tab={tab} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

function AssetRow({ asset, tab }: { asset: Asset; tab: Tab }) {
  const { showToast } = useToast();
  const [deactivateAsset, { loading: deactivating }] = useDeactivateAsset();
  const [reactivateAsset, { loading: reactivating }] = useReactivateAsset();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const loading = deactivating || reactivating;

  async function handleDeactivate() {
    setConfirmOpen(false);
    try {
      await deactivateAsset({ variables: { id: asset.id } });
      showToast("Ativo desativado.", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Não foi possível desativar o ativo.",
      );
    }
  }

  async function handleReactivate() {
    try {
      await reactivateAsset({ variables: { id: asset.id } });
      showToast("Ativo reativado.", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Não foi possível reativar o ativo.",
      );
    }
  }

  return (
    <>
      <tr>
        <td className="num font-semibold text-primary-text">{asset.ticker}</td>
        <td className="text-primary-text">{asset.name}</td>
        <td className="text-[13px] text-secondary-text">
          {assetTypeLabels[asset.assetType]}
        </td>
        <td className="text-[13px] text-secondary-text">
          {assetMarketLabels[asset.market]}
        </td>
        <td className="num text-[13px] text-secondary-text">
          {asset.currency}
        </td>
        <td>
          <div className="row-actions flex justify-end">
            {tab === "active" ? (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setConfirmOpen(true)}
                disabled={loading || asset.hasOpenInvestment}
                className="hover:text-error"
                aria-label={`Desativar ${asset.ticker}`}
                title={
                  asset.hasOpenInvestment
                    ? "Não é possível desativar: há uma posição aberta neste ativo"
                    : "Desativar ativo"
                }
              >
                <CircleMinusIcon className="h-4 w-4 stroke-[1.75]" />
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="icon"
                onClick={handleReactivate}
                disabled={loading}
                className="hover:text-success"
                aria-label={`Reativar ${asset.ticker}`}
                title="Reativar ativo"
              >
                <CircleCheckIcon className="h-4 w-4 stroke-[1.75]" />
              </Button>
            )}
          </div>
        </td>
      </tr>

      {confirmOpen && (
        <ModalShell
          title="Desativar ativo"
          onClose={() => setConfirmOpen(false)}
        >
          <div className="flex flex-col gap-4">
            <p className="text-sm text-primary-text">
              Tem certeza que deseja desativar{" "}
              <span className="font-semibold">{asset.ticker}</span>? O ativo não
              aparecerá mais nas buscas para novos investimentos, mas suas
              posições existentes não serão afetadas.
            </p>
            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                type="button"
                onClick={() => setConfirmOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                variant="danger"
                type="button"
                onClick={handleDeactivate}
                disabled={deactivating}
              >
                {deactivating ? "Desativando..." : "Desativar"}
              </Button>
            </div>
          </div>
        </ModalShell>
      )}
    </>
  );
}
