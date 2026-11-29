import { THEME, TonConnectUIProvider } from '@tonconnect/ui-react';
import { StrictMode, type ReactNode } from 'react';
import { I18nProvider } from '../i18n';
import { env } from '../lib/env';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <StrictMode>
      <I18nProvider>
        <TonConnectUIProvider
          manifestUrl={env.manifestUrl}
          uiPreferences={{ theme: THEME.DARK }}
          actionsConfiguration={env.twaReturnUrl ? { twaReturnUrl: env.twaReturnUrl } : undefined}
        >
          {children}
        </TonConnectUIProvider>
      </I18nProvider>
    </StrictMode>
  );
}
