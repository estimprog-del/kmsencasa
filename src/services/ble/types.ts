import type { ButtonMapping, SensorKind, SensorStatus, TrainerMetrics } from '@/types';

export interface BleLogEntry {
  at: number;
  level: 'info' | 'warn' | 'error';
  message: string;
}

/** Eventos que el gestor BLE emite hacia la UI/stores. */
export interface BleEvents {
  onTrainerMetrics?: (metrics: TrainerMetrics) => void;
  onHeartRate?: (bpm: number) => void;
  onPower?: (power: number, cadence?: number) => void;
  onCadence?: (rpm: number) => void;
  onControllerButton?: (code: string, deviceId: string, deviceName: string) => void;
  onSensorStatus?: (status: SensorStatus) => void;
  onLog?: (entry: BleLogEntry) => void;
  onControlResponse?: (requestOpcode: number, resultCode: number, success: boolean) => void;
}

export interface TrainerCommand {
  mode: 'erg' | 'sim' | 'resistance' | 'start' | 'stop' | 'pause' | 'calibrate';
  targetPower?: number;
  grade?: number;
  windSpeed?: number;
  rollingResistance?: number;
  windResistance?: number;
  resistance?: number;
}

export interface ControllerConnection {
  kind: SensorKind;
  device: BluetoothDevice;
  name: string;
}

export interface MappedButtonEvent {
  action: ButtonMapping['action'];
  code: string;
  deviceId: string;
}

export const SENSOR_LABELS: Record<SensorKind, string> = {
  trainer: 'Rodillo',
  hr: 'Pulsómetro',
  power: 'Potenciómetro',
  cadence: 'Cadencia',
  controller: 'Mando',
};
