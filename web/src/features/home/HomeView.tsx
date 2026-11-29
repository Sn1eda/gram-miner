import { useRef } from 'react';
import type { TurbineHandle } from '../../components/Turbine';
import type { StateDto } from '../../shared/contracts';
import { FreeServerCard } from '../starter/FreeServerCard';
import { BalanceCard } from './BalanceCard';
import { BonusList } from './BonusList';
import { BoostCard } from './BoostCard';
import { BoxPill } from './BoxPill';
import { JackpotCard } from './JackpotCard';
import { MinerCard } from './MinerCard';

export function HomeView({ state }: { state: StateDto }) {
  const turbine = useRef<TurbineHandle>(null);
  const { mining, starter, referral, jackpot, features } = state;
  const active = !mining.coldStart;
  const burst = () => turbine.current?.burst();

  return (
    <div className={active ? 'view home is-mining' : 'view home'}>
      {referral.claimable > 0 && <BoxPill count={referral.claimable} expiresAt={referral.nextExpiryAt} />}
      <BalanceCard mining={mining} />
      {starter.enabled && !starter.expired && !starter.active && <FreeServerCard starter={starter} onStarted={burst} />}
      <MinerCard state={state} turbine={turbine} />
      <BoostCard state={state} />
      {features.jackpot && <JackpotCard jackpot={jackpot} />}
      <BonusList state={state} />
    </div>
  );
}
