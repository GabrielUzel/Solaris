import Panel, { PanelEmpty } from "../Panel";

type Props = {
  message: string;
};

export default function HistoryEmptyState({ message }: Props) {
  return (
    <Panel flush>
      <PanelEmpty>{message}</PanelEmpty>
    </Panel>
  );
}
