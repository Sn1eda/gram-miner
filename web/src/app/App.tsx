import { useEffect } from 'react';
import { IconSprite } from '../components/Icon';
import { Note } from '../components/Note';
import { Toast } from '../components/Toast';
import { FriendsView } from '../features/friends/FriendsView';
import { HomeView } from '../features/home/HomeView';
import { MoreView } from '../features/more/MoreView';
import { ServersView } from '../features/servers/ServersView';
import { useTonProof } from '../features/wallet/useTonProof';
import { WalletView } from '../features/wallet/WalletView';
import { useI18n } from '../i18n';
import { backButton, initTelegram } from '../lib/telegram';
import type { StateDto } from '../shared/contracts';
import { game, startPolling } from '../state/game';
import { useStore } from '../state/store';
import { BootScreen } from './BootScreen';
import { Header } from './Header';
import { goHome, navigation, type View } from './navigation';
import { TabBar } from './TabBar';

function CurrentView({ view, state }: { view: View; state: StateDto }) {
  switch (view) {
    case 'home':
      return <HomeView state={state} />;
    case 'servers':
      return <ServersView state={state} />;
    case 'friends':
      return <FriendsView state={state} />;
    case 'wallet':
      return <WalletView state={state} />;
    case 'more':
      return <MoreView />;
  }
}

export function App() {
  const { t } = useI18n();
  const view = useStore(navigation, (current) => current);
  const state = useStore(game, (current) => current.state);

  useEffect(() => {
    initTelegram();
    return startPolling();
  }, []);

  useEffect(() => {
    if (view === 'home') backButton.hide(goHome);
    else backButton.show(goHome);
  }, [view]);

  useTonProof();

  return (
    <>
      <IconSprite />
      <div className="app">
        {view !== 'home' && <Header />}
        {state?.user.banned && <Note icon="warning">{t('errors.BANNED')}</Note>}
        {state ? <CurrentView view={view} state={state} /> : <BootScreen />}
      </div>
      <TabBar />
      <Toast />
    </>
  );
}
