import coinIcon from "../assets/gram-icon.png";
import { formatGramAmount } from "../lib/money";

/** The in-game currency coin. Every coin in the UI renders through here, so replacing `assets/coin.svg` changes them all. */
export function GramCoin() {
  return <img className="gram-coin" src={coinIcon} alt="" draggable={false} />;
}

interface GramAmountProps {
  ng: bigint;
  coin?: boolean;
}

/** A GRAM amount as «number + coin». `title` keeps the ticker readable for screen readers and tooltips. */
export function GramAmount({ ng, coin = true }: GramAmountProps) {
  const amount = formatGramAmount(ng);
  return (
    <span className="gram-amount" title={`${amount} GRAM`}>
      <span className="num">{amount}</span>
      {coin && <GramCoin />}
    </span>
  );
}
