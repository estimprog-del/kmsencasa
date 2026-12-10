declare module 'fit-file-parser' {
  export interface FitParserOptions {
    force?: boolean;
    mode?: 'cjs' | 'esm';
    lengthUnit?: 'm' | 'km' | 'mi';
    temperatureUnit?: 'celsius' | 'kelvin' | 'fahrenheit';
    speedUnit?: 'm/s' | 'km/h' | 'mph';
    elapsedRecordField?: boolean;
  }

  export interface FitRecord {
    timestamp?: string | Date;
    position_lat?: number;
    position_long?: number;
    altitude?: number;
    enhanced_altitude?: number;
    distance?: number;
    speed?: number;
    enhanced_speed?: number;
    power?: number;
    cadence?: number;
    heart_rate?: number;
    grade?: number;
    [key: string]: unknown;
  }

  export interface FitSession {
    total_distance?: number;
    total_elapsed_time?: number;
    total_timer_time?: number;
    sport?: string;
    sub_sport?: string;
    avg_power?: number;
    max_power?: number;
    normalized_power?: number;
    avg_heart_rate?: number;
    max_heart_rate?: number;
    total_ascent?: number;
    total_descent?: number;
    [key: string]: unknown;
  }

  export interface FitActivity {
    timestamp?: Date;
    sessions?: FitSession[];
    records?: FitRecord[];
    laps?: unknown[];
    events?: unknown[];
    [key: string]: unknown;
  }

  export interface FitFile {
    file_id?: {
      type?: string;
      manufacturer?: string;
      product?: number;
      time_created?: Date;
      [key: string]: unknown;
    };
    activity?: FitActivity;
    sessions?: FitSession[];
    records?: FitRecord[];
    [key: string]: unknown;
  }

  export default class FitParser {
    constructor(options?: FitParserOptions);
    load(data: ArrayBuffer | Buffer, callback: (error: string | null, fit: FitFile) => void): void;
    parse(
      data: ArrayBuffer | Buffer,
      callback?: (error: string | null, fit?: FitFile) => void,
    ): Promise<FitFile> | void;
  }
}
