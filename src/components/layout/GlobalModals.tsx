import { useAppStore } from '@/store/useAppStore';
import { SensorModal } from '@/components/sensors/SensorModal';
import { ButtonMapper } from '@/components/sensors/ButtonMapper';
import { GoogleHelpModal } from '@/components/settings/GoogleHelpModal';
import { AboutModal, CookieSettingsModal } from '@/components/settings/InfoModals';

/** Modales globales controlados desde useAppStore. */
export function GlobalModals() {
  const modal = useAppStore(s => s.modal);
  const close = useAppStore(s => s.closeModal);
  return (
    <>
      <SensorModal open={modal === 'sensors'} onClose={close} />
      <ButtonMapper open={modal === 'button-mapper'} onClose={close} />
      <GoogleHelpModal open={modal === 'google-help'} onClose={close} />
      <AboutModal open={modal === 'about'} onClose={close} />
      <CookieSettingsModal open={modal === 'cookie-settings'} onClose={close} />
    </>
  );
}
