import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../../i18n';
import { projectPending, snapshot } from '../../lib/mining';
import { formatGramAmount, formatGramLive } from '../../lib/money';
import type { MiningDto } from '../../shared/contracts';
import { game, serverNow } from '../../state/game';
import { useStore } from '../../state/store';
import { tapLog, tapsInLastMinute } from '../../state/taps';

const WINDOW_MS = 60_000;
const SAMPLE_MS = 250;
const STEP_MS = 200;
const STORE_EVERY_MS = 5_000;
/** Pace smoothing: a tap burst lifts the pace at once and it settles back to passive in ~10 s. */
const TAU_MS = 3_500;
/** A tap within this time lights the chart up. */
const HOT_MS = 1_500;
const WIDTH = 300;
const HEIGHT = 100;
const PAD_Y = 10;
const GRID_COLUMNS = 4;

/*
 * The activity line is a stylised animation, not a plot of the balance: it climbs at a steady
 * trend, wobbles around it with occasional sharp swings, and jumps on every tap. The numbers
 * around it (live balance, growth per minute, taps, pace) are the real ones.
 */
const TREND_PER_WINDOW = 10;
const SIGMA = 2.2;
const REVERSION = 1.4;
const SWING_CHANCE = 0.06;
const TAP_KICK = 3;

interface Point {
  readonly t: number;
  readonly ng: bigint;
}

interface ActivityPoint {
  readonly t: number;
  readonly v: number;
}

function gaussian(): number {
  let u = 0;
  while (u === 0) u = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random());
}

/** Mean-reverting wobble around a rising trend; flat and calm while nothing is mined. */
class ActivityModel {
  private value = 0;
  private trend = 0;

  step(dtMs: number, mining: boolean): number {
    const dt = dtMs / 1000;
    if (!mining) {
      this.value += (this.trend - this.value) * Math.min(1, dt * 2);
      return this.value;
    }
    this.trend += (TREND_PER_WINDOW / WINDOW_MS) * dtMs;
    this.value += REVERSION * (this.trend - this.value) * dt + SIGMA * Math.sqrt(dt) * gaussian();
    if (Math.random() < SWING_CHANCE) {
      const direction = Math.random() < 0.55 ? 1 : -1;
      this.value += direction * SIGMA * (1.2 + Math.random() * 1.6);
    }
    return this.value;
  }

  /** A tap: a sharp jump that mostly sticks, since tapped GRAM stays mined. */
  kick(strength: number): void {
    this.value += TAP_KICK * strength;
    this.trend += TAP_KICK * strength * 0.6;
  }
}

/** Balance plus storage right now: the same total the counters show. */
function totalNow(): bigint | null {
  const state = game.get().state;
  if (!state) return null;
  return BigInt(state.mining.bankedNg) + projectPending(snapshot(state.mining), serverNow());
}

/** A per-device convenience: real totals survive reopening the app; without storage they live for the session. */
function readStored(key: string): Point[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const now = serverNow();
    return (JSON.parse(raw) as Array<[number, string]>)
      .map(([t, ng]) => ({ t, ng: BigInt(ng) }))
      .filter((point) => now - point.t <= WINDOW_MS);
  } catch {
    return [];
  }
}

function writeStored(key: string, points: readonly Point[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(points.map((point) => [point.t, point.ng.toString()])));
  } catch {
    // Private mode or blocked storage: the chart keeps working for this session.
  }
}

/** Current pace in nGRAM/ms: exponentially smoothed real income; spending is not negative income. */
function pace(points: readonly Point[], start: number): number {
  let rate = start;
  for (let index = 1; index < points.length; index += 1) {
    const dt = points[index]!.t - points[index - 1]!.t;
    if (dt <= 0) continue;
    const earned = Math.max(0, Number(points[index]!.ng - points[index - 1]!.ng));
    const keep = Math.exp(-dt / TAU_MS);
    rate = rate * keep + (earned / dt) * (1 - keep);
  }
  return rate;
}

/** A full window of activity right away, so the chart never starts empty. */
function prefill(model: ActivityModel, now: number, mining: boolean): ActivityPoint[] {
  const series: ActivityPoint[] = [];
  for (let t = now - WINDOW_MS; t <= now; t += STEP_MS) series.push({ t, v: model.step(STEP_MS, mining) });
  return series;
}

interface GrowthChartProps {
  userId: number;
  mining: MiningDto;
  paused: boolean;
}

export function GrowthChart({ userId, mining, paused }: GrowthChartProps) {
  const { t } = useI18n();
  const key = `kopalnya:growth:${userId}`;
  const model = useMemo(() => snapshot(mining), [mining]);
  const minesNow = !paused && model.rateNg > 0n;
  const [points, setPoints] = useState<Point[]>(() => readStored(key));
  const storedAt = useRef(0);
  const [activityModel] = useState(() => new ActivityModel());
  const [activity, setActivity] = useState<ActivityPoint[]>(() => prefill(activityModel, serverNow(), minesNow));
  const taps = useStore(tapLog, (times) => times);
  const seenTaps = useRef(taps.length ? taps.at(-1)! : 0);

  const sample = useCallback(() => {
    if (document.hidden) return;
    const ng = totalNow();
    if (ng === null) return;
    const at = serverNow();
    setPoints((previous) => {
      const next = [...previous.filter((point) => at - point.t <= WINDOW_MS && point.t < at), { t: at, ng }];
      if (at - storedAt.current >= STORE_EVERY_MS) {
        storedAt.current = at;
        writeStored(key, next);
      }
      return next;
    });
  }, [key]);

  useEffect(() => {
    const timer = setInterval(sample, SAMPLE_MS);
    return () => clearInterval(timer);
  }, [sample]);

  useEffect(sample, [mining, sample]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.hidden) return;
      const at = serverNow();
      setActivity((previous) => [
        ...previous.filter((point) => at - point.t <= WINDOW_MS),
        { t: at, v: activityModel.step(STEP_MS, minesNow) },
      ]);
    }, STEP_MS);
    return () => clearInterval(timer);
  }, [activityModel, minesNow]);

  useEffect(() => {
    const fresh = taps.filter((time) => time > seenTaps.current);
    if (fresh.length === 0) return;
    seenTaps.current = fresh.at(-1)!;
    const combo = game.get().state?.tap.comboBp ?? 0;
    activityModel.kick(fresh.length * (1 + combo / 10_000));
    const at = serverNow();
    setActivity((previous) => [...previous, { t: at, v: activityModel.step(1, true) }]);
  }, [activityModel, taps]);

  if (points.length === 0 || activity.length < 2) return null;

  const last = points.at(-1)!;
  const now = last.t;
  const windowStart = now - WINDOW_MS;
  const passive = paused ? 0 : Number(model.rateNg) / 1000;
  const baseline = projectPending(model, now) >= model.capNg ? 0 : passive;
  const first = points[0]!;
  const real: Point[] =
    first.t > windowStart
      ? [{ t: windowStart, ng: first.ng - BigInt(Math.round(baseline * (first.t - windowStart))) }, ...points]
      : points;
  const growth = last.ng - real[0]!.ng;
  const perHour = BigInt(Math.round(pace(real, baseline) * 3_600_000));
  const clock = serverNow();
  const hot = !paused && taps.some((time) => clock - time < HOT_MS);

  const end = activity.at(-1)!.t;
  const start = end - WINDOW_MS;
  let low = Infinity;
  let high = -Infinity;
  for (const point of activity) {
    low = Math.min(low, point.v);
    high = Math.max(high, point.v);
  }
  const pad = Math.max((high - low) * 0.1, 0.5);
  const x = (point: ActivityPoint) => Math.max(0, ((point.t - start) / WINDOW_MS) * WIDTH);
  const y = (point: ActivityPoint) => HEIGHT - PAD_Y - ((point.v - low + pad) / (high - low + pad * 2)) * (HEIGHT - PAD_Y * 2);
  const line = activity.map((point, index) => `${index ? 'L' : 'M'}${x(point).toFixed(1)} ${y(point).toFixed(1)}`).join(' ');
  const area = `${line} L${WIDTH} ${HEIGHT} L0 ${HEIGHT} Z`;
  const tip = activity.at(-1)!;

  return (
    <div className={hot ? 'balance-chart is-hot' : 'balance-chart'}>
      <div className="balance-chart-head">
        <span>{t('chart.title')}</span>
        {paused ? (
          <span className="balance-chart-paused">{t('chart.paused')}</span>
        ) : (
          <span className={hot ? 'balance-chart-total num is-hot' : 'balance-chart-total num'}>{formatGramLive(last.ng)}</span>
        )}
      </div>

      <div className="balance-chart-plot is-activity" aria-hidden="true">
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none">
          <defs>
            <linearGradient id="growth-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="currentColor" stopOpacity="0.34" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect className="balance-chart-frame" x="0" y="0" width={WIDTH} height={HEIGHT} />
          {Array.from({ length: GRID_COLUMNS - 1 }, (_, index) => {
            const gx = ((index + 1) * WIDTH) / GRID_COLUMNS;
            return <line key={gx} className="balance-chart-grid" x1={gx} y1="0" x2={gx} y2={HEIGHT} />;
          })}
          <line className="balance-chart-mid" x1="0" y1={HEIGHT / 2} x2={WIDTH} y2={HEIGHT / 2} />
          <path d={area} fill="url(#growth-fill)" />
          <path d={line} className="balance-chart-line" vectorEffect="non-scaling-stroke" />
        </svg>
        <i
          className={['balance-chart-dot', paused && 'is-paused', hot && 'is-hot'].filter(Boolean).join(' ')}
          style={{ left: `${(x(tip) / WIDTH) * 100}%`, top: `${(y(tip) / HEIGHT) * 100}%` }}
        />
      </div>

      <div className="balance-chart-foot num">
        <b className={hot ? 'balance-chart-growth is-hot' : 'balance-chart-growth'}>
          {t('chart.growth', { amount: formatGramAmount(growth > 0n ? growth : 0n) })}
        </b>
        <span>{t('chart.tapsValue', { count: tapsInLastMinute(taps, clock) })}</span>
        <span>{t('chart.perDay', { amount: formatGramAmount(perHour * 24n) })}</span>
      </div>
    </div>
  );
}
