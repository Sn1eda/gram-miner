import { useRef, useState } from 'react';
import { AnimatedGram } from '../../components/AnimatedGram';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { Sheet } from '../../components/Sheet';
import { useI18n } from '../../i18n';
import { endpoints } from '../../lib/endpoints';
import { errorText } from '../../lib/errors';
import { formatMult } from '../../lib/money';
import { sound } from '../../lib/sound';
import { haptic } from '../../lib/telegram';
import type { ClaimResult, RewardDto } from '../../shared/contracts';
import { applyBanked, refreshReferrals, refreshState } from '../../state/game';
import { toast } from '../../state/toast';
import { OddsTable } from './OddsTable';
import { Reel } from './Reel';
import { buildStrip, type Odds } from './strip';

const BP_ONE = 10_000;
const BIG_WIN_BP = 40_000;
const SOUND_GAP_MS = 28;
const HAPTIC_GAP_MS = 55;

type Phase = 'ready' | 'opening' | 'spinning' | 'done';

interface BoxSheetProps {
  reward: RewardDto;
  odds: readonly Odds[];
  onClose: () => void;
}

export function BoxSheet({ reward, odds, onClose }: BoxSheetProps) {
  const { t } = useI18n();
  const [phase, setPhase] = useState<Phase>('ready');
  const [result, setResult] = useState<ClaimResult['reward'] | null>(null);
  const [strip, setStrip] = useState<number[]>([]);
  const lastSound = useRef(0);
  const lastHaptic = useRef(0);
  const banked = useRef<string | null>(null);

  async function open() {
    sound.unlock();
    haptic.tap();
    setPhase('opening');
    try {
      const claim = await endpoints.claim(reward.id);
      banked.current = claim.bankedNg;
      setResult(claim.reward);
      setStrip(buildStrip(odds, claim.reward.boxBp));
      setPhase('spinning');
    } catch (error) {
      haptic.error();
      toast(errorText(error, t), 'error');
      void refreshReferrals();
      onClose();
    }
  }

  function tick() {
    const now = performance.now();
    if (now - lastSound.current >= SOUND_GAP_MS) {
      lastSound.current = now;
      sound.tick();
    }
    if (now - lastHaptic.current >= HAPTIC_GAP_MS) {
      lastHaptic.current = now;
      haptic.select();
    }
  }

  function landed() {
    setPhase('done');
    haptic.success();
    sound.land((result?.boxBp ?? 0) >= BIG_WIN_BP);
    if (banked.current) applyBanked(banked.current);
  }

  function close() {
    if (phase === 'spinning' || phase === 'opening') return;
    if (phase === 'done') {
      void refreshReferrals();
      void refreshState();
    }
    onClose();
  }

  const spinning = phase === 'spinning';
  const done = phase === 'done' && result !== null;

  return (
    <Sheet title={t('box.title')} onClose={close} dismissible={!spinning && phase !== 'opening'} className="box-sheet">
      <p className="box-from">{t('box.from', { name: reward.refereeName })}</p>

      {phase === 'ready' || phase === 'opening' ? (
        <div className="box-closed">
          <span className="box-gift">
            <Icon name="gift" />
          </span>
        </div>
      ) : (
        <Reel strip={strip} spinning={spinning} landed={done} onTick={tick} onLanded={landed} />
      )}

      {done && result ? (
        <div className="box-result">
          <div className="list">
            <div className="list-row">
              <span>{t('box.box')}</span>
              <b>{formatMult(result.boxBp)}</b>
            </div>
            {result.comboBp > BP_ONE && (
              <div className="list-row">
                <span>{t('box.combo')}</span>
                <b>{formatMult(result.comboBp)}</b>
              </div>
            )}
            <div className="list-row">
              <span>{t('box.total')}</span>
              <b className="box-total">{formatMult(result.multBp)}</b>
            </div>
          </div>
          <div className="box-badges">
            {result.pity && <span className="badge good">{t('box.pity')}</span>}
            {result.late && <span className="badge warn">{t('box.late')}</span>}
          </div>
          <div className="box-reward">
            <Icon name="coins" />
            <span>
              +<AnimatedGram ng={BigInt(result.finalNg)} duration={900} />
            </span>
          </div>
          <Button variant="primary" block onClick={close}>
            {t('box.done')}
          </Button>
        </div>
      ) : (
        <Button variant="primary" block icon="gift" loading={phase === 'opening'} disabled={spinning} onClick={open}>
          {t('box.open')}
        </Button>
      )}

      <details className="box-odds">
        <summary>{t('box.odds')}</summary>
        <OddsTable odds={odds} />
      </details>
    </Sheet>
  );
}
