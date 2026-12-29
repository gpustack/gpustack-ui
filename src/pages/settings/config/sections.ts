import type { SettingsPlugin, SettingsSection } from '@/plugins/types';

/**
 * The sections the Settings page shows, in rail order.
 *
 * A plugin section is identified by its key alone, so one that takes a host
 * key -- or another plugin's -- is dropped rather than shown twice or
 * shadowing the host's; the host's key is the contract.
 *
 * Order is by `order`, ascending, 0 when unset. The sort is stable over the
 * host's sections followed by the plugin's, so sections of equal order keep
 * their declared place with the host's first.
 */
export const resolveSettingsSections = (
  host: SettingsSection[],
  plugin?: SettingsPlugin
): SettingsSection[] => {
  const offered = (section: SettingsSection) =>
    section.visible ? section.visible() : true;
  const own = host.filter(offered);
  const taken = new Set(own.map((section) => section.key));
  const foreign = (plugin?.sections ?? []).filter((section) => {
    if (!offered(section) || taken.has(section.key)) {
      return false;
    }
    taken.add(section.key);
    return true;
  });
  return [...own, ...foreign]
    .map((section, declared) => ({ section, declared }))
    .sort(
      (a, b) =>
        (a.section.order ?? 0) - (b.section.order ?? 0) ||
        a.declared - b.declared
    )
    .map((entry) => entry.section);
};
