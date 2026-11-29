import { useRef, type CSSProperties, type RefObject } from 'react';
import { Turbine, type TurbineHandle } from '../../components/Turbine';
import { useNow } from '../../hooks/useNow';
import { useI18n } from '../../i18n';
import { ApiError } from '../../lib/api';
import { errorText } from '../../lib/errors';
import { projectPending, snapshot } from '../../lib/mining';
import { formatGramAmount } from '../../lib/money';
import { sound } from '../../lib/sound';
import { activeCombo, projectEnergy } from '../../lib/tap';
import type { StateDto } from '../../shared/contracts';
import { applyTap, game, refreshState, serverNow } from '../../state/game';
import { recordTap } from '../../state/taps';
import { toast } from '../../state/toast';
import { miningLocked } from './ChannelCard';
import { useTapper } from './useTapper';

const BP_ONE = 10_000;
const DENY_TOAST_EVERY_MS = 2_500;

function turbinePower(rateNg: string): number {
  const orePerSecond = Number(BigInt(rateNg) / 1000n);
  return Math.min(1, Math.log10(orePerSecond + 1) / 4);
}

interface TapTurbineProps {
  state: StateDto;
  turbine: RefObject<TurbineHandle | null>;
}

/** The turbine is the tap button: each press is one server-confirmed tap while energy and storage allow. */
export function TapTurbine({ state, turbine }: TapTurbineProps) {
  const { t } = useI18n();
  const now = useNow();
  const lastToastAt = useRef(0);
  const { mining, tap } = state;
  const locked = miningLocked(state);
  const active = !mining.coldStart && !locked;
  const drained = active && projectEnergy(tap, now).energy < 1;
  const combo = active ? activeCombo(tap, now) : 0;

  const say = (text: string) => {
    if (performance.now() - lastToastAt.current < DENY_TOAST_EVERY_MS) return;
    lastToastAt.current = performance.now();
    toast(text, 'error');
  };

  const send = useTapper({
    cooldownMs: tap.cooldownMs,
    onTapped(result, origin) {
      applyTap(result);
      recordTap(serverNow());
      turbine.current?.shake();
      const value = BigInt(result.valueNg);
      if (value > 0n) turbine.current?.float(`+${formatGramAmount(value)}`, origin.x, origin.y);
      sound.tap(result.tap.comboBp / result.tap.comboCapBp);
    },
    onRejected(error) {
      const code = error instanceof ApiError ? error.code : null;
      if (code === 'NO_ENERGY' || code === 'STORAGE_FULL') turbine.current?.deny();
      if (code !== 'NO_ENERGY') say(errorText(error, t));
      void refreshState();
    },
  });

  function onPress(x: number, y: number) {
    const current = game.get().state;
    if (!current) return;
    if (miningLocked(current)) {
      turbine.current?.deny();
      say(t('gate.locked'));
      return;
    }
    if (current.mining.coldStart) return;
    sound.unlock();
    const at = serverNow();
    if (projectEnergy(current.tap, at).energy < 1) {
      turbine.current?.deny();
      return;
    }
    if (projectPending(snapshot(current.mining), at) >= BigInt(current.mining.capNg)) {
      turbine.current?.deny();
      say(t('errors.STORAGE_FULL'));
      return;
    }
    send({ x, y });
  }

  return (
    <Turbine ref={turbine} mining={active} power={turbinePower(mining.rateNg)} drained={drained} locked={locked} onPress={onPress}>
      {combo > 0 && (
        <div
          key={tap.lastTapAt}
          className="tap-combo num"
          style={{ '--combo-ms': `${tap.comboResetMs}ms` } as CSSProperties}
          aria-live="polite"
        >
          {t('home.combo', { value: ((BP_ONE + combo) / BP_ONE).toFixed(2) })}
        </div>
      )}
    </Turbine>
  );
}
