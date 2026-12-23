import { useSyncExternalStore } from 'react';
import { modelTenantKey } from '../model-changes';
const subscribeTenant = (listener: () => void) => {
  // Host extensions own the tenant headers; observing their value also covers
  // same-tab switches, which do not emit the browser storage event.
  const timer = setInterval(listener, 250);
  window.addEventListener('storage', listener);
  window.addEventListener('focus', listener);
  return () => {
    clearInterval(timer);
    window.removeEventListener('storage', listener);
    window.removeEventListener('focus', listener);
  };
};
export const useMonitoringTenant = () =>
  useSyncExternalStore(subscribeTenant, modelTenantKey, () => '');
