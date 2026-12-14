import { Form, Link } from '@inertiajs/react';
import { History } from 'lucide-react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { textareaClass } from '@/components/sgd/form-styles';
import { claseTono } from '@/components/sgd/tono';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { useDetalle } from '@/hooks/use-detalle';
import { formatoFecha, hoyISO } from '@/lib/formato';
import { cn } from '@/lib/utils';
import type { CatalogosEquipos, EquipoDetalle, EquipoFila } from '@/types/equipos';

const DESCRIPCIONES: Record<string, string> = {
    disponible: 'Listo para asignarse',
    en_uso: 'Lo está usando un colaborador',
    en_reparacion: 'En soporte interno o con proveedor',
    danado: 'No funciona; pendiente de decidir',
    extraviado: 'No se localiza físicamente',
    baja: 'Retirado definitivamente del inventario',
};

/** Cambio de estado del equipo; se abre al hacer clic en la etiqueta de estado. */
export default function CambiarEstadoEquipoDialog({
    equipo,
    catalogos,
    alCerrar,
}: {
    equipo: EquipoFila | null;
    catalogos: CatalogosEquipos;
    alCerrar: () => void;
}) {
    return (
        <Dialog open={equipo !== null} onOpenChange={(abierto) => !abierto && alCerrar()}>
            <DialogContent className="flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-lg">
                {equipo && <FormularioEstado key={equipo.id} equipo={equipo} catalogos={catalogos} alGuardar={alCerrar} />}
            </DialogContent>
        </Dialog>
    );
}

function FormularioEstado({
    equipo,
    catalogos,
    alGuardar,
}: {
    equipo: EquipoFila;
    catalogos: CatalogosEquipos;
    alGuardar: () => void;
}) {
    // "En uso" lo pone la asignación; aquí no se elige a mano.
    const opciones = catalogos.estados.filter((e) => e.clave !== equipo.estado.clave && e.clave !== 'en_uso');
    const asignado = equipo.asignado_a;
    const [destino, setDestino] = useState('');
    const estadoDestino = catalogos.estados.find((e) => e.clave === destino);
    const notasObligatorias = estadoDestino ? !estadoDestino.cuenta_en_inventario : false;
    const { detalle, cargando } = useDetalle<EquipoDetalle>(`/activos-ti/equipos/${encodeURIComponent(equipo.etiqueta)}`);

    return (
        <Form
            action={`/activos-ti/equipos/${encodeURIComponent(equipo.etiqueta)}/estado?_method=PATCH`}
            method="post"
            options={{ preserveScroll: true }}
            onSuccess={alGuardar}
            className="flex min-h-0 flex-1 flex-col"
        >
            {({ processing, errors }) => (
                <>
                    <DialogHeader className="border-b p-6">
                        <DialogTitle>Cambiar estado</DialogTitle>
                        <DialogDescription>
                            <span className="font-mono">{equipo.etiqueta}</span> · {equipo.marca} {equipo.modelo} · estado actual:{' '}
                            <strong>{equipo.estado.nombre}</strong>
                        </DialogDescription>
                    </DialogHeader>

                    <input type="hidden" name="estado" value={destino} />

                    <div className="flex-1 space-y-5 overflow-y-auto p-6">
                        {asignado && (
                            <p className="rounded-lg border border-sky-500/30 bg-sky-500/5 p-3 text-sm text-sky-700 dark:text-sky-400">
                                Este equipo está asignado a <strong>{asignado.nombre}</strong> ({asignado.clave}) con el folio{' '}
                                <Link href="/activos-ti/asignaciones" className="font-mono underline underline-offset-4">
                                    {asignado.folio}
                                </Link>
                                . Para cambiar su estado, cierra primero la asignación (devolución, daño o extravío).
                            </p>
                        )}
                        <div className={cn('grid gap-2', asignado && 'pointer-events-none opacity-50')}>
                            <Label>Nuevo estado</Label>
                            <div className="grid gap-2 sm:grid-cols-2">
                                {opciones.map((e) => (
                                    <button
                                        key={e.clave}
                                        type="button"
                                        onClick={() => setDestino(e.clave)}
                                        className={cn(
                                            'rounded-lg border p-3 text-left text-sm transition-colors',
                                            destino === e.clave ? 'border-primary bg-primary/5' : 'hover:bg-muted',
                                        )}
                                    >
                                        <span className={cn('inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset', claseTono(e.color))}>
                                            {e.nombre}
                                        </span>
                                        <span className="mt-1 block text-xs text-muted-foreground">{DESCRIPCIONES[e.clave] ?? ''}</span>
                                    </button>
                                ))}
                            </div>
                            <InputError message={errors.estado} />
                        </div>

                        <div className="grid gap-2 sm:max-w-56">
                            <Label htmlFor="estado_fecha">Fecha del cambio *</Label>
                            <Input id="estado_fecha" name="fecha" type="date" defaultValue={hoyISO()} max={hoyISO()} min={equipo.fecha_registro} />
                            <InputError message={errors.fecha} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="estado_notas">Notas {notasObligatorias && '*'}</Label>
                            <textarea
                                id="estado_notas"
                                name="notas"
                                maxLength={1000}
                                className={textareaClass}
                                placeholder={notasObligatorias ? 'Explica el motivo (robo, obsolescencia, daño irreparable…)' : 'Detalles del cambio, folio de reparación…'}
                            />
                            <InputError message={errors.notas} />
                        </div>

                        {estadoDestino && !estadoDestino.cuenta_en_inventario && (
                            <p className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-700 dark:text-amber-400">
                                El equipo dejará de contarse en el inventario activo, pero su registro e historial se conservan.
                            </p>
                        )}

                        <div className="space-y-2">
                            <p className="flex items-center gap-2 text-sm font-medium">
                                <History className="size-4" />
                                Historial de estados
                            </p>
                            {cargando && <p className="text-xs text-muted-foreground">Cargando…</p>}
                            {detalle && detalle.historial.length === 0 && (
                                <p className="text-xs text-muted-foreground">Sin movimientos registrados.</p>
                            )}
                            {detalle && detalle.historial.length > 0 && (
                                <ol className="space-y-2 border-l pl-4">
                                    {detalle.historial.map((h) => (
                                        <li key={h.id} className="text-xs">
                                            <p>
                                                <span className="font-medium">{formatoFecha(h.fecha)}</span> ·{' '}
                                                {h.estado_anterior ? `${h.estado_anterior} → ` : ''}
                                                {h.estado_nuevo}
                                            </p>
                                            {(h.notas || h.usuario) && (
                                                <p className="text-muted-foreground">
                                                    {h.notas}
                                                    {h.notas && h.usuario && ' · '}
                                                    {h.usuario && `por ${h.usuario}`}
                                                </p>
                                            )}
                                        </li>
                                    ))}
                                </ol>
                            )}
                        </div>
                    </div>

                    <DialogFooter className="border-t p-6">
                        <DialogClose asChild>
                            <Button type="button" variant="outline">
                                Cancelar
                            </Button>
                        </DialogClose>
                        <Button
                            type="submit"
                            variant={estadoDestino && !estadoDestino.cuenta_en_inventario ? 'destructive' : 'default'}
                            disabled={processing || destino === '' || asignado !== null}
                        >
                            {processing && <Spinner />}
                            Cambiar estado
                        </Button>
                    </DialogFooter>
                </>
            )}
        </Form>
    );
}
