import { useState } from 'react';
import { Bike, ExternalLink, HeartPulse, Save, User, Zap } from 'lucide-react';
import { Badge, Button, Card, CardTitle, Field, SectionTitle, TextInput } from '@/components/ui';
import { useProfileStore } from '@/store/useProfileStore';
import { useAppStore } from '@/store/useAppStore';
import { hrZones, powerZones } from '@/lib/zones';
import { clamp } from '@/lib/utils';
import { APP } from '@/config/app';

export function ProfileView() {
  const profile = useProfileStore(s => s.profile);
  const update = useProfileStore(s => s.update);
  const updateBike = useProfileStore(s => s.updateBike);
  const toast = useAppStore(s => s.toast);
  const [draft, setDraft] = useState(profile);
  const [bikeDraft, setBikeDraft] = useState(profile.bike);

  const pzones = powerZones(draft.ftp);
  const hzones = hrZones(draft.maxHr, draft.restHr);
  const wkg = draft.weightKg > 0 ? draft.ftp / draft.weightKg : 0;

  const save = () => {
    const maxHr = Math.round(clamp(draft.maxHr, 100, 240));
    const restHr = Math.min(Math.round(clamp(draft.restHr, 30, 150)), maxHr - 20);
    update({
      name: draft.name.trim() || 'Ciclista',
      weightKg: clamp(draft.weightKg, 30, 250),
      bikeWeightKg: clamp(draft.bikeWeightKg, 1, 40),
      ftp: Math.round(clamp(draft.ftp, 50, 2000)),
      maxHr,
      restHr,
      heightCm: draft.heightCm ? clamp(draft.heightCm, 120, 230) : undefined,
    });
    updateBike(bikeDraft);
    toast('Perfil guardado', 'success');
  };

  const numberField = (
    label: string,
    value: number | undefined,
    onChange: (v: number) => void,
    opts: { min?: number; max?: number; step?: number; suffix?: string; hint?: string } = {},
  ) => (
    <Field label={label} hint={opts.hint}>
      <div className="flex items-center gap-2">
        <TextInput
          type="number"
          value={value ?? ''}
          min={opts.min}
          max={opts.max}
          step={opts.step ?? 1}
          onChange={e => onChange(Number(e.target.value))}
        />
        {opts.suffix ? <span className="text-xs text-slate-500">{opts.suffix}</span> : null}
      </div>
    </Field>
  );

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <SectionTitle
            hint="datos locales"
            tip="Tu perfil se guarda sólo en este navegador. FTP y frecuencia cardiaca alimentan las zonas y los objetivos de los entrenamientos."
          >
            Perfil del ciclista
          </SectionTitle>
          <p className="text-xs text-slate-500">Tus datos nunca salen del navegador salvo que exportes un backup cifrado.</p>
        </div>
        <Button variant="primary" onClick={save}>
          <Save size={15} /> Guardar cambios
        </Button>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardTitle
            title="Datos personales"
            subtitle="Se usan para el modelo físico y las zonas"
            icon={<User size={16} />}
            tip="El FTP se usa para % FTP, zonas y TSS. La FC máxima y de reposo calculan las zonas de pulso por Karvonen."
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nombre" className="sm:col-span-2">
              <TextInput value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} />
            </Field>
            {numberField('Peso del ciclista', draft.weightKg, v => setDraft({ ...draft, weightKg: v }), { min: 30, max: 200, step: 0.1, suffix: 'kg' })}
            {numberField('Peso de la bici', draft.bikeWeightKg, v => setDraft({ ...draft, bikeWeightKg: v }), { min: 1, max: 40, step: 0.1, suffix: 'kg' })}
            {numberField('Altura', draft.heightCm, v => setDraft({ ...draft, heightCm: v }), { min: 120, max: 230, suffix: 'cm' })}
            {numberField('FTP', draft.ftp, v => setDraft({ ...draft, ftp: v }), { min: 50, max: 600, suffix: 'W', hint: 'Potencia en umbral de 1 h' })}
            {numberField('FC máxima', draft.maxHr, v => setDraft({ ...draft, maxHr: v }), { min: 100, max: 230, suffix: 'bpm' })}
            {numberField('FC en reposo', draft.restHr, v => setDraft({ ...draft, restHr: v }), { min: 30, max: 120, suffix: 'bpm' })}
          </div>
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-cockpit-700 bg-cockpit-850/60 px-3 py-2 text-xs text-slate-400">
            <Zap size={14} className="text-accent" /> FTP/kg: <span className="numeric font-semibold text-slate-200">{wkg.toFixed(2)} W/kg</span>
          </div>
        </Card>

        <Card>
          <CardTitle
            title="Medidas de la bicicleta"
            subtitle="Ficha opcional de biomecánica"
            icon={<Bike size={16} />}
            tip="Altura de sillín, retroceso, alcance y bielas. Son datos opcionales que se guardan con tu perfil."
          />
          <div className="grid gap-3 sm:grid-cols-2">
            {numberField('Altura del sillín', bikeDraft.saddleHeightMm, v => setBikeDraft({ ...bikeDraft, saddleHeightMm: v }), { min: 400, max: 900, suffix: 'mm' })}
            {numberField('Retroceso del sillín', bikeDraft.saddleSetbackMm, v => setBikeDraft({ ...bikeDraft, saddleSetbackMm: v }), { min: 0, max: 200, suffix: 'mm' })}
            {numberField('Alcance (reach)', bikeDraft.reachMm, v => setBikeDraft({ ...bikeDraft, reachMm: v }), { min: 200, max: 600, suffix: 'mm' })}
            {numberField('Longitud de bielas', bikeDraft.crankLengthMm, v => setBikeDraft({ ...bikeDraft, crankLengthMm: v }), { min: 140, max: 200, step: 2.5, suffix: 'mm' })}
            <Field label="Notas" className="sm:col-span-2">
              <TextInput
                value={bikeDraft.notes ?? ''}
                onChange={e => setBikeDraft({ ...bikeDraft, notes: e.target.value })}
                placeholder="Ej. talla M, potencia 100 mm…"
              />
            </Field>
          </div>
          <a
            href={APP.medidasBiciPlus}
            target="_blank"
            rel="noreferrer"
            className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500 transition-colors hover:text-accent"
          >
            <ExternalLink size={11} /> ¿Quieres calcular más medidas? Prueba <span className="font-medium">Medidas Bici Plus</span> de {APP.developer}.
          </a>
        </Card>

        <Card>
          <CardTitle title="Zonas de potencia" subtitle={`Basadas en FTP ${draft.ftp} W`} icon={<Zap size={16} />} />
          <ul className="space-y-1.5">
            {pzones.map(z => (
              <li key={z.zone} className="flex items-center gap-3 rounded-lg bg-cockpit-850/50 px-3 py-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-md text-[10px] font-bold" style={{ background: `${z.color}22`, color: z.color }}>
                  Z{z.zone}
                </span>
                <span className="flex-1 text-xs text-slate-300">{z.name}</span>
                <span className="numeric text-[11px] text-slate-500">
                  {z.min}–{z.zone === 7 ? '∞' : z.max} W
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardTitle title="Zonas de pulso" subtitle="Método Karvonen (reserva cardiaca)" icon={<HeartPulse size={16} />} />
          <ul className="space-y-1.5">
            {hzones.map(z => (
              <li key={z.zone} className="flex items-center gap-3 rounded-lg bg-cockpit-850/50 px-3 py-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-md text-[10px] font-bold" style={{ background: `${z.color}22`, color: z.color }}>
                  Z{z.zone}
                </span>
                <span className="flex-1 text-xs text-slate-300">{z.name}</span>
                <span className="numeric text-[11px] text-slate-500">
                  {z.min}–{z.max} bpm
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex items-center gap-2 text-[11px] text-slate-500">
            <Badge tone="neutral">FC máx {draft.maxHr}</Badge>
            <Badge tone="neutral">Reposo {draft.restHr}</Badge>
          </div>
        </Card>
      </div>

      <div className="flex justify-end">
        <Button variant="primary" onClick={save}>
          <Save size={15} /> Guardar cambios
        </Button>
      </div>
    </div>
  );
}
