import type { FanConfig } from '@/types';

/**
 * Control del ventilador:
 * 1. Webhook local (Home Assistant, enchufe WiFi, IFTTT...).
 * 2. Comando BLE opcional a un GATT genérico (enchufe/ventilador smart).
 *
 * Se activa al superar el umbral de pulso o de potencia y se apaga tras el
 * retardo configurado (la lógica de histéresis vive en el motor de sesión).
 */

let fanDevice: BluetoothDevice | null = null;
let fanCharacteristic: BluetoothRemoteGATTCharacteristic | null = null;

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.replace(/[^0-9a-fA-F]/g, '');
  const out = new Uint8Array(Math.floor(clean.length / 2));
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export async function connectFanBle(fan: FanConfig): Promise<boolean> {
  try {
    if (!navigator.bluetooth) throw new Error('Web Bluetooth no disponible.');
    if (!fan.bleServiceUuid || !fan.bleCharacteristicUuid) {
      throw new Error('Configura los UUID del servicio y característica del ventilador.');
    }
    const device = await navigator.bluetooth.requestDevice({
      filters: [{ services: [fan.bleServiceUuid] }],
    });
    const server = await device.gatt!.connect();
    const service = await server.getPrimaryService(fan.bleServiceUuid);
    fanCharacteristic = await service.getCharacteristic(fan.bleCharacteristicUuid);
    fanDevice = device;
    device.addEventListener('gattserverdisconnected', () => {
      fanDevice = null;
      fanCharacteristic = null;
    });
    return true;
  } catch {
    fanCharacteristic = null;
    fanDevice = null;
    return false;
  }
}

export function disconnectFanBle(): void {
  try {
    fanDevice?.gatt?.disconnect();
  } catch {
    /* ignorado */
  }
  fanDevice = null;
  fanCharacteristic = null;
}

export function fanBleConnected(): boolean {
  return !!fanCharacteristic;
}

export interface FanContext {
  hr: number;
  power: number;
}

export interface FanResult {
  webhookAttempted: boolean;
  webhookOk: boolean;
  bleAttempted: boolean;
  bleOk: boolean;
}

/** Envía el estado (on/off) al webhook y/o al ventilador BLE. */
export async function sendFanState(on: boolean, fan: FanConfig, context: FanContext): Promise<FanResult> {
  const result: FanResult = {
    webhookAttempted: !!fan.webhookUrl,
    webhookOk: false,
    bleAttempted: !!fanCharacteristic,
    bleOk: false,
  };

  if (fan.webhookUrl) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    try {
      const response = await fetch(fan.webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(fan.webhookToken ? { Authorization: `Bearer ${fan.webhookToken}` } : {}),
        },
        body: JSON.stringify({
          app: 'KmsEnCasa',
          entity: 'fan',
          state: on ? 'on' : 'off',
          power: Math.round(context.power),
          heart_rate: Math.round(context.hr),
          timestamp: Date.now(),
        }),
        signal: controller.signal,
      });
      result.webhookOk = response.ok;
    } catch {
      result.webhookOk = false;
    } finally {
      clearTimeout(timeout);
    }
  }

  if (fanCharacteristic) {
    const value = hexToBytes(on ? fan.bleOnValue || '01' : fan.bleOffValue || '00');
    try {
      if (typeof fanCharacteristic.writeValueWithoutResponse === 'function') {
        await fanCharacteristic.writeValueWithoutResponse(value as unknown as BufferSource);
      } else {
        await fanCharacteristic.writeValue(value as unknown as BufferSource);
      }
      result.bleOk = true;
    } catch {
      result.bleOk = false;
    }
  }

  return result;
}
