import { api } from './api.js';
import { gram, toNumber } from './format.js';
import { detectLocale, has, loadLocale, setVars, t, translate } from './i18n.js';
import { MiningClock } from './mining.js';
import { backButton, haptic, initTelegram, openLink } from './telegram.js';
import { Turbine } from './turbine.js';
import { $, $$, animateNumber, pulseClass, setText, toast, withLoading } from './ui.js';

const VIEWS = ['home', 'wallet', 'friends', 'more'];
const REFRESH_MS = 15000;
const TEXT_FRAME_MS = 50;

const clock = new MiningClock();
const store = { state: null, claimed: 0, minClaim: 0.015, referralUrl: '', view: null };

const el = {
  home: $('home'),
  miner: $('miner'),
  mine: $('mine'),
  pending: $('pending'),
  claimBtn: $('claimBtn'),
  notice: $('notice'),
  gate: $('gate'),
  gateStatus: $('gateStatus'),
  joinChannel: $('joinChannel'),
  claimed: $('claimedBalance'),
  walletGram: $('walletGram'),
  walletPending: $('walletPending'),
  refCount: $('refCount'),
  refRewards: $('refRewards'),
  refLink: $('refLink'),
  tabs: document.querySelector('.tabs'),
  indicator: document.querySelector('.tab-indicator'),
};

const turbine = new Turbine({
  wrap: el.miner,
  orb: $('orb'),
  rotor: $('turbine'),
  blades: $('blades'),
  trails: $$('#turbine .trail'),
  fx: $('minerFx'),
  onTap: (power) => (power > 0.7 ? haptic.soft() : haptic.tap()),
  onBladePass: () => haptic.select(),
  onFlick: (power) => power > 0.2 && haptic.soft(),
  onOverdrive: () => {
    haptic.heavy();
    setTimeout(haptic.success, 160);
  },
  overdriveLabel: () => t('fx.overdrive'),
});

function errorText(error) {
  const key = `errors.${error?.code}`;
  if (error?.code && has(key)) return t(key);
  return error?.message || t('errors.generic') || 'Something went wrong.';
}

function setGateStatus(message, tone = 'info') {
  setText(el.gateStatus, message);
  el.gateStatus.dataset.tone = tone;
}

function renderNotice() {
  if (!store.state) return;
  const key = clock.active ? 'home.notice.active' : 'home.notice.idle';
  setText(el.notice, t(key) ?? el.notice.textContent);
}

function applyState(state) {
  const previousClaimed = store.claimed;
  store.state = state;
  store.claimed = toNumber(state.claimed_gram);
  store.minClaim = toNumber(state.minimum_claim) || store.minClaim;
  clock.sync(state);

  const started = clock.active;
  el.claimBtn.disabled = !started;
  el.gate.hidden = started;
  el.home.classList.toggle('is-mining', started);
  turbine.setMining(started);

  const varsChanged = setVars({
    channel: `@${state.channel_username}`,
    reward: state.referral_reward,
    rate: state.daily_rate,
    min: state.minimum_claim,
  });
  if (varsChanged) translate();
  renderNotice();

  if (state.channel_url) el.joinChannel.href = state.channel_url;
  setText(el.refCount, state.referral_count || 0);
  setText(el.refRewards, gram(state.referral_earned));
  animateNumber(el.claimed, previousClaimed, store.claimed, (value) => gram(value));
  animateNumber(el.walletGram, previousClaimed, store.claimed, (value) => gram(value));
}

let lastText = 0;

function loop(now) {
  if (store.view === 'home') turbine.tick(now);
  if (now - lastText >= TEXT_FRAME_MS && (store.view === 'home' || store.view === 'wallet')) {
    lastText = now;
    const pending = clock.pending(now);
    const text = gram(pending);
    setText(el.pending, text);
    setText(el.walletPending, text);
    el.claimBtn.classList.toggle('ready', clock.active && pending >= store.minClaim);
  }
  requestAnimationFrame(loop);
}

function moveIndicator(animate = true) {
  const active = el.tabs.querySelector('.tab.active');
  if (!active || !el.indicator) return;
  if (!animate) el.indicator.style.transition = 'none';
  el.indicator.style.width = `${active.offsetWidth}px`;
  el.indicator.style.height = `${active.offsetHeight}px`;
  el.indicator.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`;
  el.tabs.classList.add('has-indicator');
  if (!animate) {
    void el.indicator.offsetWidth;
    el.indicator.style.transition = '';
  }
}

const goHome = () => navigate('home');

function navigate(view, { silent = false } = {}) {
  const target = VIEWS.includes(view) ? view : 'home';
  if (target === store.view) return;
  store.view = target;
  $$('[data-view]').forEach((section) => {
    section.hidden = section.dataset.view !== target;
  });
  $$('.tab').forEach((tab) => {
    const active = tab.dataset.nav === target;
    tab.classList.toggle('active', active);
    if (active) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  });
  moveIndicator(!silent);
  if (target === 'home') backButton.hide(goHome);
  else backButton.show(goHome);
  window.scrollTo({ top: 0 });
  if (!silent) haptic.select();
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      /* fall back to execCommand */
    }
  }
  el.refLink.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  }
}

const actions = {
  async 'start-mining'(button) {
    haptic.tap();
    setGateStatus(t('gate.checking'));
    await withLoading(button, async () => {
      try {
        applyState(await api.startMining());
        setGateStatus('');
        haptic.success();
        turbine.impulse();
        pulseClass(el.miner, 'is-burst');
        toast(t('toast.started'), 'success');
      } catch (error) {
        setGateStatus(errorText(error), 'error');
        haptic.error();
      }
    });
  },

  async claim(button) {
    haptic.tap();
    await withLoading(button, async () => {
      try {
        applyState(await api.claim());
        haptic.success();
        turbine.impulse();
        pulseClass(el.miner, 'is-burst');
        pulseClass(el.mine, 'is-burst', 600);
        toast(t('toast.claimed'), 'success');
      } catch (error) {
        haptic.error();
        toast(errorText(error), 'error');
      }
    });
  },

  withdraw() {
    haptic.warning();
    toast(t('toast.withdraw'), 'info', 3600);
  },

  'join-channel'() {
    haptic.tap();
    openLink(el.joinChannel.href);
  },

  async 'copy-link'() {
    const link = store.referralUrl || el.refLink.value;
    if (!link) return;
    if (await copyText(link)) {
      haptic.success();
      toast(t('toast.copied'), 'success');
    } else {
      haptic.error();
      toast(t('toast.copyFailed'), 'error');
    }
  },
};

document.addEventListener('click', (event) => {
  const nav = event.target.closest('[data-nav]');
  if (nav) {
    navigate(nav.dataset.nav);
    return;
  }
  const trigger = event.target.closest('[data-action]');
  if (!trigger || trigger.disabled) return;
  if (trigger.tagName === 'A') event.preventDefault();
  actions[trigger.dataset.action]?.(trigger);
});

async function refresh() {
  if (document.hidden) return;
  try {
    applyState(await api.me());
    if (!store.referralUrl) {
      const link = await api.referralLink();
      store.referralUrl = link.url;
      el.refLink.value = link.url;
    }
  } catch (error) {
    console.error(error);
    const message = errorText(error);
    setText(el.notice, message);
    setGateStatus(message, 'error');
  }
}

async function boot() {
  initTelegram();
  await loadLocale(detectLocale());
  setVars({ channel: '@gram_miner_news', reward: '0.4', rate: '0.8', min: '0.015' });
  translate();
  navigate(new URLSearchParams(location.search).get('view') || 'home', { silent: true });
  document.documentElement.classList.remove('booting');
  requestAnimationFrame(loop);
  refresh();
  setInterval(refresh, REFRESH_MS);
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('resize', () => moveIndicator(false));
}

boot();
