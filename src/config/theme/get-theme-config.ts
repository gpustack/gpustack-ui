import { theme, type ThemeConfig } from 'antd';
import { COLOR_PRIMARY } from './constants';
import dark from './dark';
import light from './light';

export default function getThemeConfig(settings: {
  theme: 'light' | 'realDark';
  colorPrimary?: string;
  colorLink?: string;
}): ThemeConfig {
  const isDark = settings.theme === 'realDark';
  const base = isDark ? dark : light;
  const baseToken = settings.colorLink
    ? Object.fromEntries(
        Object.entries(base.token).filter(
          ([key]) => key !== 'colorLinkHover' && key !== 'colorLinkActive'
        )
      )
    : base.token;

  return {
    ...base,
    algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      ...baseToken,
      colorPrimary: settings.colorPrimary || COLOR_PRIMARY,
      ...(settings.colorLink ? { colorLink: settings.colorLink } : {})
    }
  };
}
