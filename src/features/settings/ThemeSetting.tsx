import { HiOutlineMoon } from "react-icons/hi2";
import { setTheme, THEMES, useTheme } from "../../app/theme";
import { useI18n } from "../../i18n/language";
import { cx } from "../../lib/cx";
import styles from "../../ui/languageSwitch.module.css";
import { SettingRow } from "./SettingRow";

export function ThemeSetting() {
  const { t } = useI18n();
  const current = useTheme();
  const labels = { system: t.settings.themeSystem, light: t.settings.themeLight, dark: t.settings.themeDark };

  return (
    <SettingRow icon={<HiOutlineMoon />} title={t.settings.theme}>
      <div className={styles.switch} role="radiogroup" aria-label={t.settings.theme}>
        {THEMES.map((theme) => (
          <button key={theme} type="button" role="radio" aria-checked={current === theme}
            className={cx(styles.option, current === theme && styles.selected)} onClick={() => setTheme(theme)}>
            {labels[theme]}
          </button>
        ))}
      </div>
    </SettingRow>
  );
}
