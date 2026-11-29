import type { Translate } from '../i18n';
import { ApiError } from './api';

export function errorText(error: unknown, t: Translate): string {
  if (error instanceof ApiError) return t(`errors.${error.code}`);
  return t('errors.INTERNAL');
}
