import { useEffect, useState } from 'react';
import { game, refreshReferrals } from '../../state/game';
import { useStore } from '../../state/store';
import type { RewardDto, StateDto } from '../../shared/contracts';
import { BoxSheet } from '../box/BoxSheet';
import { Feed } from './Feed';
import { FriendStats } from './FriendStats';
import { InviteCard } from './InviteCard';
import { RankCard } from './RankCard';
import { RewardList } from './RewardList';

export function FriendsView({ state }: { state: StateDto }) {
  const referrals = useStore(game, (current) => current.referrals);
  const [opening, setOpening] = useState<RewardDto | null>(null);

  useEffect(() => {
    void refreshReferrals();
  }, []);

  return (
    <section className="view friends">
      {referrals && <InviteCard link={referrals.appLink} />}
      <RankCard rank={state.rank} />
      {referrals && (
        <>
          <FriendStats referrals={referrals} />
          {state.features.referralRewards && <RewardList rewards={referrals.rewards} onOpen={setOpening} />}
          <Feed feed={referrals.feed} />
        </>
      )}
      {opening && referrals && <BoxSheet reward={opening} odds={referrals.odds} onClose={() => setOpening(null)} />}
    </section>
  );
}
