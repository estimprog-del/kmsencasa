import { useEffect } from 'react';
import { ArrowLeft, Bike } from 'lucide-react';
import { Button, EmptyState } from '@/components/ui';
import { SessionTopBar } from '@/components/session/SessionTopBar';
import { SessionHud } from '@/components/session/Telemetry';
import { SessionMap } from '@/components/session/SessionMap';
import { ElevationProfile } from '@/components/session/ElevationProfile';
import { RoutePreviewPanel } from '@/components/session/RoutePreviewPanel';
import { WorkoutPanel } from '@/components/session/WorkoutPanel';
import { GearPanel } from '@/components/session/GearPanel';
import { GhostIndicator } from '@/components/session/GhostIndicator';
import { SessionControls } from '@/components/session/SessionControls';
import { VideoSync } from '@/components/session/VideoSync';
import { useSessionEngine } from '@/hooks/useSessionEngine';
import { useSessionStore } from '@/store/useSessionStore';
import { useAppStore } from '@/store/useAppStore';
import { actionFromKeyboard } from '@/services/ble/zwift';

/** Pantalla de sesión a pantalla completa: sin anuncios ni distracciones. */
export function SessionView() {
  useSessionEngine();
  const active = useSessionStore(s => s.active);
  const finished = useSessionStore(s => s.finished);
  const view = useSessionStore(s => s.view);
  const route = useSessionStore(s => s.route);
  const distance = useSessionStore(s => s.distance);
  const ghostDistance = useSessionStore(s => s.ghostDistance);
  const mapZoom = useSessionStore(s => s.mapZoom);
  const speed = useSessionStore(s => s.speed);
  const workout = useSessionStore(s => s.workout);
  const applyButtonAction = useSessionStore(s => s.applyButtonAction);
  const setAppView = useAppStore(s => s.setView);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (document.querySelector('[role="dialog"]')) return;
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(target.tagName)) return;
      if (target?.isContentEditable) return;
      const action = actionFromKeyboard(event);
      if (!action) return;
      event.preventDefault();
      applyButtonAction(action);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [applyButtonAction]);

  if (!active) {
    const summary = useSessionStore.getState().summary;
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6">
        <EmptyState
          icon={<Bike size={28} />}
          title={finished ? 'Sesión terminada' : 'No hay ninguna sesión activa'}
          description={
            finished
              ? 'La sesión ya se guardó. Puedes ver el resumen completo.'
              : 'Inicia una ruta, un entrenamiento o una sesión libre desde el panel principal.'
          }
          action={
            <Button variant="primary" onClick={() => setAppView(finished && summary ? 'summary' : 'dashboard')}>
              <ArrowLeft size={15} /> {finished && summary ? 'Ver resumen' : 'Volver al inicio'}
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <SessionTopBar />
      <div className="grid min-h-0 flex-1 gap-2 overflow-y-auto p-2 lg:grid-cols-[minmax(0,1fr)_370px] lg:overflow-hidden">
        <div className="flex min-h-0 min-w-0 flex-col gap-2 lg:overflow-y-auto lg:pr-1">
          {view === 'hud' ? <SessionHud /> : null}

          {view === 'map' ? (
            <div className="panel h-[52vh] min-h-[320px] overflow-hidden p-0">
              {route ? (
                <SessionMap route={route} distance={distance} ghostDistance={ghostDistance} zoom={mapZoom} />
              ) : (
                <div className="flex h-full items-center justify-center p-6">
                  <EmptyState icon={<Bike size={24} />} title="Sin mapa" description="El modo libre o los entrenamientos no tienen ruta GPS. Carga una ruta GPX/FIT/TCX." />
                </div>
              )}
            </div>
          ) : null}

          {view === 'profile' ? (
            <div className="panel space-y-2 p-3">
              {route ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="label">Perfil de altitud · {route.name}</span>
                    <span className="font-mono text-[10px] text-slate-500">{route.elevationGain} m de desnivel</span>
                  </div>
                  <ElevationProfile route={route} distance={distance} ghostDistance={ghostDistance} height={280} />
                  <RoutePreviewPanel />
                </>
              ) : (
                <EmptyState icon={<Bike size={24} />} title="Sin perfil de ruta" description="Esta vista necesita una ruta con datos de altitud." />
              )}
            </div>
          ) : null}

          {view === 'video' ? (
            <div className="panel min-h-[320px] flex-1 p-3">
              <VideoSync speed={speed} />
            </div>
          ) : null}

          {view !== 'profile' && route ? <RoutePreviewPanel /> : null}
        </div>

        <aside className="flex min-h-0 flex-col gap-2 lg:overflow-y-auto lg:pr-1">
          <GearPanel />
          <GhostIndicator />
          {workout ? <WorkoutPanel /> : null}
          <SessionControls />
        </aside>
      </div>
    </div>
  );
}
