import { useRef, useState } from 'react';
import { FileUp, MapPin, Search, Trash2, UploadCloud } from 'lucide-react';
import { Button, Card, EmptyState, Modal, SectionTitle, TextInput } from '@/components/ui';
import { RouteCard } from '@/components/routes/RouteCard';
import { useLibraryStore } from '@/store/useLibraryStore';
import { useAppStore } from '@/store/useAppStore';
import { launchSession } from '@/hooks/useSessionEngine';
import { importRouteFile } from '@/services/parsers';
import { BUNDLED_GPX_FILES } from '@/data/bundledGpx';
import { cn } from '@/lib/utils';
import type { RouteData } from '@/types';

/** Evita nombres duplicados y sustituye nombres genéricos del GPX por el del archivo. */
function uniqueRouteName(preferred: string, fileName: string, existing: Set<string>): string {
  const base = fileName.replace(/\.[^.]+$/, '').trim() || 'Ruta';
  let candidate = preferred.trim() || base;
  if (/^nuevo archivo/i.test(candidate)) candidate = base;
  if (!existing.has(candidate)) return candidate;
  let i = 2;
  let next = `${candidate} (${i})`;
  while (existing.has(next)) next = `${candidate} (${++i})`;
  return next;
}

export function RoutesView() {
  const routes = useLibraryStore(s => s.routes);
  const addRoute = useLibraryStore(s => s.addRoute);
  const removeRoute = useLibraryStore(s => s.removeRoute);
  const toast = useAppStore(s => s.toast);
  const [query, setQuery] = useState('');
  const [dragging, setDragging] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importStatus, setImportStatus] = useState('');
  const [loadingBundled, setLoadingBundled] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<RouteData | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const filtered = routes.filter(r => r.name.toLowerCase().includes(query.toLowerCase()));

  const importBundled = async () => {
    setLoadingBundled(true);
    try {
      const files: File[] = [];
      for (const name of BUNDLED_GPX_FILES) {
        const url = new URL(`rutas/${name}`, document.baseURI).toString();
        const res = await fetch(url);
        if (!res.ok) continue;
        const text = await res.text();
        files.push(new File([text], name, { type: 'application/gpx+xml' }));
      }
      if (!files.length) throw new Error('No se encontraron las rutas incluidas.');
      await handleFiles(files);
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setLoadingBundled(false);
    }
  };

  const handleFiles = async (files: FileList | File[] | null) => {
    if (!files || !files.length) return;
    const list = Array.from(files);
    setImporting(true);
    try {
      const existing = new Set(useLibraryStore.getState().routes.map(r => r.name));
      for (let i = 0; i < list.length; i++) {
        const file = list[i];
        setImportStatus(`Importando ${i + 1}/${list.length} · ${file.name}`);
        try {
          const route = await importRouteFile(file);
          const name = uniqueRouteName(route.name, file.name, existing);
          existing.add(name);
          const named = { ...route, name };
          await addRoute(named);
          toast(`Ruta «${named.name}» importada (${(named.distance / 1000).toFixed(1)} km)`, 'success');
        } catch (err) {
          toast(`${file.name}: ${(err as Error).message}`, 'error');
        }
      }
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setImporting(false);
      setImportStatus('');
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <SectionTitle
            hint="GPX · FIT · TCX"
            tip="Importa rutas locales o usa las incluidas. Los archivos se procesan en tu navegador y se guardan en IndexedDB; nada se sube a un servidor."
          >
            Rutas
          </SectionTitle>
          <p className="text-xs text-slate-500">Importa archivos locales o entrena con las rutas de ejemplo ya cargadas.</p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <TextInput
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Buscar ruta…"
            className="pl-8"
            aria-label="Buscar ruta"
          />
        </div>
      </div>

      <div
        onDragOver={e => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => {
          e.preventDefault();
          setDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
        }}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-colors',
          dragging ? 'border-accent bg-accent/5' : 'border-cockpit-600 bg-cockpit-900/40 hover:border-accent/40',
        )}
      >
        <UploadCloud size={26} className={importing ? 'animate-pulse text-accent' : 'text-slate-500'} />
        <div className="text-sm text-slate-300">
          {importing ? importStatus || 'Procesando archivo…' : 'Arrastra aquí tu archivo de ruta o pulsa para elegirlo'}
        </div>
        <div className="text-[11px] text-slate-500">.gpx · .fit · .tcx · todo se procesa en tu navegador</div>
        <input
          ref={inputRef}
          type="file"
          accept=".gpx,.fit,.tcx,application/gpx+xml,application/vnd.garmin.tcx+xml,application/vnd.garmin.fit"
          multiple
          className="hidden"
          onChange={e => void handleFiles(e.target.files)}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-cockpit-700/60 bg-cockpit-850/40 px-3 py-2.5">
        <MapPin size={15} className="text-accent" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-slate-300">Rutas GPX incluidas</p>
          <p className="text-[10px] text-slate-500">
            {BUNDLED_GPX_FILES.length} recorridos reales (puertos, gran fondos, vueltas) listos para importar.
          </p>
        </div>
        <Button size="sm" variant="secondary" disabled={loadingBundled || importing} onClick={() => void importBundled()}>
          <FileUp size={13} /> {loadingBundled ? 'Cargando…' : 'Importar incluidas'}
        </Button>
      </div>

      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-slate-300">
          {filtered.length} ruta{filtered.length === 1 ? '' : 's'}
        </h3>
        <Button size="sm" variant="ghost" onClick={() => inputRef.current?.click()}>
          <FileUp size={14} /> Importar archivo
        </Button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<MapPin size={24} />} title="No hay rutas" description="Importa un GPX, FIT o TCX para empezar." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map(route => (
            <RouteCard
              key={route.id}
              route={route}
              onStart={() => launchSession({ mode: 'route', routeId: route.id })}
              onDelete={() => setPendingDelete(route)}
            />
          ))}
        </div>
      )}

      <Card className="border-dashed bg-transparent p-4">
        <p className="text-[11px] leading-relaxed text-slate-500">
          <strong className="text-slate-400">Consejo:</strong> las rutas se guardan en IndexedDB. Para conservarlas entre
          dispositivos exporta un backup cifrado desde Ajustes. Los archivos FIT de actividades indoor sin GPS no se pueden
          usar como ruta.
        </p>
      </Card>

      <Modal open={!!pendingDelete} onClose={() => setPendingDelete(null)} title="Eliminar ruta" size="sm">
        <p className="text-xs leading-relaxed text-slate-400">
          ¿Seguro que quieres eliminar <strong className="text-slate-200">{pendingDelete?.name}</strong>? Las sesiones del
          historial y el fantasma no se borran, pero no podrás volver a iniciar la ruta.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setPendingDelete(null)}>
            Cancelar
          </Button>
          <Button
            variant="danger"
            onClick={async () => {
              if (!pendingDelete) return;
              await removeRoute(pendingDelete.id);
              toast('Ruta eliminada', 'info');
              setPendingDelete(null);
            }}
          >
            <Trash2 size={14} /> Eliminar
          </Button>
        </div>
      </Modal>
    </div>
  );
}
