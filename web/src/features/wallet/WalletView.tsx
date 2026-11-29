import { useMemo } from "react";
import { AnimatedGram } from "../../components/AnimatedGram";
import { useNow } from "../../hooks/useNow";
import { useI18n } from "../../i18n";
import { projectPending, snapshot } from "../../lib/mining";
import { GramAmount } from "../../components/GramAmount";
import type { StateDto } from "../../shared/contracts";
import { WithdrawCard } from "./WithdrawCard";

export function WalletView({ state }: { state: StateDto }) {
  const { t } = useI18n();
  const now = useNow();
  const model = useMemo(() => snapshot(state.mining), [state.mining]);

  return (
    <section className="view wallet">
      <div className="card section">
        <h2>{t("wallet.title")}</h2>
        <div className="list">
          <div className="list-row">
            <span>{t("wallet.banked")}</span>
            <b>
              <AnimatedGram ng={BigInt(state.mining.bankedNg)} />
            </b>
          </div>
          <div className="list-row">
            <span>{t("wallet.pending")}</span>
            <b>
              <GramAmount ng={projectPending(model, now)} />
            </b>
          </div>
        </div>
      </div>

      {state.features.withdrawals && (
        <WithdrawCard bankedNg={state.mining.bankedNg} minNg={state.withdrawal.minNg} />
      )}
    </section>
  );
}
