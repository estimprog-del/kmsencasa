/**
 * Reloj de la sesión en un Web Worker.
 *
 * Los timers del hilo principal se frenan cuando la pestaña pasa a segundo
 * plano (música, YouTube, otra ventana). Este worker mantiene el pulso a 4 Hz
 * y avisa al hilo principal, que es quien tiene acceso a BLE, audio y stores.
 */
interface StartMessage {
  type: 'start';
  intervalMs?: number;
}

interface StopMessage {
  type: 'stop';
}

type TimerMessage = StartMessage | StopMessage;

const scope = self as unknown as {
  postMessage: (data: unknown) => void;
  onmessage: ((event: MessageEvent<TimerMessage>) => void) | null;
};

let timer: ReturnType<typeof setInterval> | null = null;

function stop(): void {
  if (timer !== null) clearInterval(timer);
  timer = null;
}

scope.onmessage = event => {
  const data = event.data;
  if (!data) return;
  if (data.type === 'start') {
    stop();
    const intervalMs = Math.max(100, Math.min(2000, data.intervalMs ?? 250));
    timer = setInterval(() => scope.postMessage({ type: 'tick', at: Date.now() }), intervalMs);
    scope.postMessage({ type: 'started', intervalMs });
  } else if (data.type === 'stop') {
    stop();
    scope.postMessage({ type: 'stopped' });
  }
};
