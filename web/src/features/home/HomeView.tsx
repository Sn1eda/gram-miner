import { useRef } from 'react';
import type { TurbineHandle } from '../../components/Turbine';
import type { StateDto } from '../../shared/contracts';
import { BalanceCard } from './BalanceCard';
import { BonusList } from './BonusList';
import { BoostCard } from './BoostCard';
import { BoxPill } from './BoxPill';
import { ChannelCard, miningLocked } from './ChannelCard';
import { JackpotCard } from './JackpotCard';
import { MinerCard } from './MinerCard';
import { StarterCard } from './StarterCard';

export function HomeView({ state }: { state: StateDto }) {
  const turbine = useRef<TurbineHandle>(null);
  const { mining, starter, channel, referral, jackpot, features } = state;
  const locked = miningLocked(state);
  const active = !mining.coldStart && !locked;
  const burst = () => turbine.current?.burst();

  return (
    <div className={active ? 'view home is-mining' : 'view home'}>
      {referral.claimable > 0 && <BoxPill count={referral.claimable} expiresAt={referral.nextExpiryAt} />}
      <BalanceCard mining={mining} />
      {locked && <ChannelCard state={state} onUnlocked={burst} />}
      {!locked && channel.required && !starter.claimed && (
        <StarterCard starter={starter} channelUrl={channel.url} onStarted={burst} />
      )}
      <MinerCard state={state} turbine={turbine} />
      {!locked && <BoostCard state={state} />}
      {features.jackpot && <JackpotCard jackpot={jackpot} />}
      <BonusList state={state} />
    </div>
  );
}
