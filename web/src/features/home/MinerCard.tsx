import { useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { navigate } from '../../app/navigation';
import { Button } from '../../components/Button';
import { GramCoin } from '../../components/GramAmount';
import { ProgressBar } from '../../components/ProgressBar';
import type { TurbineHandle } from '../../components/Turbine';
import { useFrame } from '../../hooks/useFrame';
import { useNow } from '../../hooks/useNow';
import { useI18n } from '../../i18n';
import { endpoints } from '../../lib/endpoints';
import { errorText } from '../../lib/errors';
import { msUntilFull, projectPending, snapshot } from '../../lib/mining';
import { formatGram, formatGramAmount, formatGramLive, formatGramRate, formatPercent, ratio } from '../../lib/money';
import { sound } from '../../lib/sound';
import { haptic } from '../../lib/telegram';
import { formatCountdown } from '../../lib/time';
import type { StateDto } from '../../shared/contracts';
import { applyCollect, serverNow } from '../../state/game';
import { toast } from '../../state/toast';
import { GrowthChart } from './GrowthChart';
import { miningLocked } from './ChannelCard';
import { EnergyMeter } from './EnergyMeter';
import { TapTurbine } from './TapTurbine';

const BP_ONE = 10_000;

function pulse(element: HTMLElement | null, className: string, duration: number): void {
  if (!element) return;
  element.classList.remove(className);
  void element.offsetWidth;
  element.classList.add(className);
  setTimeout(() => element.classList.remove(className), duration);
}

interface MinerCardProps {
  state: StateDto;
  turbine: RefObject<TurbineHandle | null>;
}

/** The mine: tappable turbine, storage filling in real time, energy and the collect action. */
export function MinerCard({ state, turbine }: MinerCardProps) {
  const { t, locale } = useI18n();
  const { mining, tap, servers, starter } = state;
  const locked = miningLocked(state);
  const active = !mining.coldStart && !locked;
  const rate = BigInt(mining.rateNg);
  const status = locked ? 'locked' : active ? 'active' : 'idle';

  return (
    <section className={active ? 'card miner-card is-active' : 'card miner-card'}>
      <header className="miner-head">
        <h2>{t('home.minerTitle')}</h2>
        <span className={{ locked: 'badge warn', active: 'badge good', idle: 'badge' }[status]}>
          {{ locked: t('home.statusLocked'), active: t('home.statusActive'), idle: t('home.statusIdle') }[status]}
        </span>
        {active && <span className="miner-rate num">{formatGramRate(rate, locale)}</span>}
      </header>

      <div className="miner-body">
        <div className="miner-tap">
          <TapTurbine state={state} turbine={turbine} />
          {active && <span className="tap-hint">✦ {t('home.tapHint')}</span>}
        </div>
        {locked ? (
          <div className="miner-panel miner-idle miner-locked">
            <b>{t('home.lockedTitle')}</b>
            <p>{t('home.lockedText')}</p>
            {BigInt(mining.pendingNg) > 0n && (
              <small className="num">{t('home.lockedStorage', { amount: formatGramAmount(BigInt(mining.pendingNg)) })}</small>
            )}
          </div>
        ) : active ? (
          <StoragePanel state={state} onCollected={() => turbine.current?.burst()} />
        ) : (
          <div className="miner-panel miner-idle">
            <b>{t('home.coldTitle')}</b>
            <p>{t('home.coldShort')}</p>
            <Button variant="green" icon="servers" onClick={() => navigate('servers')}>
              {t('home.coldCta')}
            </Button>
          </div>
        )}
      </div>

      {(active || (locked && !mining.coldStart)) && <GrowthChart userId={state.user.id} mining={mining} paused={locked} />}

      {active && (
        <>
          <EnergyMeter tap={tap} />
          <div className="miner-facts num">
            <span>{t('home.servers', { count: servers.length + (starter.active ? 1 : 0) })}</span>
            <span>{t('home.yield', { value: formatPercent(mining.difficultyBp) })}</span>
            {mining.multBp > BP_ONE && (
              <span className="rate-bonus">{t('home.bonus', { value: formatPercent(mining.multBp - BP_ONE) })}</span>
            )}
          </div>
        </>
      )}
    </section>
  );
}

function StoragePanel({ state, onCollected }: { state: StateDto; onCollected: () => void }) {
  const { t } = useI18n();
  const now = useNow();
  const [collecting, setCollecting] = useState(false);
  const counter = useRef<HTMLSpanElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const live = useRef<HTMLDivElement>(null);
  const { mining } = state;
  const model = useMemo(() => snapshot(mining), [mining]);

  const paint = () => {
    const pendingNow = projectPending(model, serverNow());
    const text = formatGramLive(pendingNow);
    if (counter.current && counter.current.textContent !== text) counter.current.textContent = text;
    if (fill.current) fill.current.style.transform = `scaleX(${ratio(pendingNow, model.capNg)})`;
  };
  useLayoutEffect(paint);
  useFrame(paint);

  const pending = projectPending(model, now);
  const untilFull = msUntilFull(model, pending);
  const full = untilFull === 0;
  const perHour = model.rateNg * 3_600n;
  const perDay = model.rateNg * 86_400n;

  async function collect() {
    haptic.tap();
    sound.unlock();
    setCollecting(true);
    try {
      const result = await endpoints.collect();
      applyCollect(result);
      onCollected();
      pulse(live.current, 'is-burst', 600);
      haptic.success();
      sound.collect();
      toast(t('toast.collected', { amount: formatGram(BigInt(result.collectedNg)) }), 'success');
    } catch (error) {
      haptic.error();
      toast(errorText(error, t), 'error');
    } finally {
      setCollecting(false);
    }
  }

  return (
    <div className="miner-panel">
      <div className="miner-panel-head">
        <span>{t('home.storage')}</span>
        <span className={full ? 'storage-state is-full' : 'storage-state num'}>
          {full ? t('home.storageFullShort') : untilFull !== null && formatCountdown(untilFull, t('common.dayUnit'))}
        </span>
      </div>
      <div className="miner-live" ref={live}>
        <span className="num" ref={counter} />
        <GramCoin />
      </div>
      <ProgressBar value={ratio(pending, model.capNg)} tone={full ? 'amber' : 'purple'} label={t('home.storage')} fillRef={fill} />
      <div className="miner-panel-foot num">
        <span>{t('home.perHour', { amount: formatGramAmount(perHour) })}</span>
        <b>{t('home.perDayApprox', { amount: formatGramAmount(perDay) })}</b>
      </div>
      <Button variant="primary" icon="claim" block loading={collecting} ready={full} disabled={pending <= 0n} onClick={collect}>
        {t('home.collect')}
      </Button>
    </div>
  );
}
