import { useEffect, useState } from 'react';
import { useProfileStore } from '@/store/useProfileStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useLibraryStore } from '@/store/useLibraryStore';
import { useAppStore } from '@/store/useAppStore';
import { powerMatch } from '@/services/ble/powermatch';

/**
 * Carga perfil, ajustes y biblioteca desde IndexedDB antes de pintar la app.
 * Evita parpadeos de datos por defecto.
 */
export function useBootstrap(): boolean {
  const [ready, setReady] = useState(false);
  const hydrateProfile = useProfileStore(s => s.hydrate);
  const hydrateSettings = useSettingsStore(s => s.hydrate);
  const hydrateLibrary = useLibraryStore(s => s.hydrate);
  const powerMatchEnabled = useSettingsStore(s => s.settings.powerMatchEnabled);

  useEffect(() => {
    let mounted = true;
    const safe = (promise: Promise<void>, label: string) =>
      promise.catch(err => {
        console.error(`No se pudo hidratar ${label}`, err);
        useAppStore
          .getState()
          .toast('No se pudieron cargar todos los datos locales; se usarán valores por defecto.', 'warning');
      });
    void Promise.all([
      safe(hydrateProfile(), 'el perfil'),
      safe(hydrateSettings(), 'los ajustes'),
      safe(hydrateLibrary(), 'la biblioteca'),
    ]).then(() => {
      if (mounted) setReady(true);
    });
    return () => {
      mounted = false;
    };
  }, [hydrateProfile, hydrateSettings, hydrateLibrary]);

  useEffect(() => {
    powerMatch.setEnabled(powerMatchEnabled);
  }, [powerMatchEnabled]);

  return ready;
}
