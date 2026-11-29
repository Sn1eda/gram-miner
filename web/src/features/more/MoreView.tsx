import { useEffect } from "react";
import { Icon } from "../../components/Icon";
import { LOCALES, useI18n, type MessageKey } from "../../i18n";
import { reducedMotion } from "../../lib/motion";
import { sound } from "../../lib/sound";
import { haptic } from "../../lib/telegram";
import { game, refreshReferrals } from "../../state/game";
import { prefs, setSound, type Locale } from "../../state/prefs";
import { useStore } from "../../state/store";
import { OddsTable } from "../box/OddsTable";

const RULES: readonly MessageKey[] = [
  "more.rule.storage",
  "more.rule.difficulty",
  "more.rule.bonus",
  "more.rule.slots",
  "more.rule.referral",
];

const LANGUAGE_NAMES: Record<Locale, string> = {
  en: "English",
  uk: "Українська",
};

export function MoreView() {
  const { t, locale, setLocale } = useI18n();
  const soundOn = useStore(prefs, (state) => state.sound);
  const odds = useStore(game, (state) => state.referrals?.odds ?? null);

  useEffect(() => {
    if (!game.get().referrals) void refreshReferrals();
  }, []);

  return (
    <section className="view more">
      <div className="card section">
        <h2>{t("more.title")}</h2>
        <p className="lead">{t("more.lead")}</p>

        <div className="list settings">
          <label className="list-row">
            <span className="setting-label">
              <Icon name={soundOn ? "sound" : "mute"} />
              {t("more.sound")}
            </span>
            <input
              type="checkbox"
              className="switch"
              checked={soundOn && !reducedMotion}
              disabled={reducedMotion}
              onChange={(event) => {
                setSound(event.target.checked);
                haptic.select();
                if (event.target.checked) sound.collect();
              }}
            />
          </label>
          <div className="list-row">
            <span className="setting-label">
              <Icon name="language" />
              {t("more.language")}
            </span>
            <div
              className="segmented"
              role="radiogroup"
              aria-label={t("more.language")}
            >
              {LOCALES.map((code) => (
                <button
                  key={code}
                  type="button"
                  role="radio"
                  aria-checked={code === locale}
                  className={code === locale ? "active" : undefined}
                  onClick={() => {
                    setLocale(code);
                    haptic.select();
                  }}
                >
                  {LANGUAGE_NAMES[code]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="card section">
        <h2>{t("more.rules")}</h2>
        <ul className="rules">
          {RULES.map((rule) => (
            <li key={rule}>{t(rule)}</li>
          ))}
        </ul>
      </div>

      {odds && (
        <div className="card section">
          <h2>{t("more.odds")}</h2>
          <OddsTable odds={odds} />
          <p className="caption">{t("more.oddsNote")}</p>
        </div>
      )}
    </section>
  );
}
