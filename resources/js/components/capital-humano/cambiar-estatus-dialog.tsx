import { Form } from '@inertiajs/react';
import { History, UserCheck, UserMinus } from 'lucide-react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { textareaClass } from '@/components/sgd/form-styles';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { useEmpleadoDetalle } from '@/hooks/use-empleado-detalle';
import { formatoFecha, hoyISO } from '@/lib/formato';
import { cn } from '@/lib/utils';
import type { CatalogosEmpleados, EmpleadoFila } from '@/types/empleados';

/**
 * Baja o reactivación de un empleado. Se abre al hacer clic en la
 * etiqueta de estatus de la tabla.
 */
export default function CambiarEstatusDialog({
    empleado,
    catalogos,
    alCerrar,
}: {
    empleado: EmpleadoFila | null;
    catalogos: CatalogosEmpleados;
    alCerrar: () => void;
}) {
    return (
        <Dialog open={empleado !== null} onOpenChange={(abierto) => !abierto && alCerrar()}>
            <DialogContent className="flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-lg">
                {empleado && (
                    <FormularioEstatus
                        key={empleado.id}
                        empleado={empleado}
                        catalogos={catalogos}
                        alGuardar={alCerrar}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}

function FormularioEstatus({
    empleado,
    catalogos,
    alGuardar,
}: {
    empleado: EmpleadoFila;
    catalogos: CatalogosEmpleados;
    alGuardar: () => void;
}) {
    const opciones = catalogos.estatus.filter((s) => s.clave !== empleado.estatus.clave);
    const [destino, setDestino] = useState(opciones[0]?.clave ?? '');
    const [motivoId, setMotivoId] = useState('');
    const { detalle, cargando } = useEmpleadoDetalle(empleado.clave);

    const estatusDestino = catalogos.estatus.find((s) => s.clave === destino);
    const esBaja = estatusDestino ? !estatusDestino.cuenta_como_activo : false;

    return (
        <Form
            action={`/capital-humano/empleados/${encodeURIComponent(empleado.clave)}/estatus?_method=PATCH`}
            method="post"
            options={{ preserveScroll: true }}
            onSuccess={alGuardar}
            className="flex min-h-0 flex-1 flex-col"
        >
            {({ processing, errors }) => (
                <>
                    <DialogHeader className="border-b p-6">
                        <DialogTitle>Cambiar estatus</DialogTitle>
                        <DialogDescription>
                            {empleado.nombre_completo} · <span className="font-mono">{empleado.clave}</span> · estatus
                            actual: <strong>{empleado.estatus.nombre}</strong>
                            {empleado.fecha_baja && ` desde ${formatoFecha(empleado.fecha_baja)}`}
                        </DialogDescription>
                    </DialogHeader>

                    <input type="hidden" name="estatus" value={destino} />
                    <input type="hidden" name="motivo_baja_id" value={esBaja ? motivoId : ''} />

                    <div className="flex-1 space-y-5 overflow-y-auto p-6">
                        <div className="grid gap-2">
                            <Label>Nuevo estatus</Label>
                            <div className="grid gap-2 sm:grid-cols-2">
                                {opciones.map((s) => {
                                    const Icono = s.cuenta_como_activo ? UserCheck : UserMinus;

                                    return (
                                        <button
                                            key={s.clave}
                                            type="button"
                                            onClick={() => setDestino(s.clave)}
                                            className={cn(
                                                'flex items-center gap-3 rounded-lg border p-3 text-left text-sm transition-colors',
                                                destino === s.clave
                                                    ? s.cuenta_como_activo
                                                        ? 'border-emerald-500 bg-emerald-500/5'
                                                        : 'border-red-500 bg-red-500/5'
                                                    : 'hover:bg-muted',
                                            )}
                                        >
                                            <Icono className="size-4" />
                                            <span>
                                                <span className="block font-medium">
                                                    {s.cuenta_como_activo ? `Reactivar (${s.nombre})` : `Dar de ${s.nombre.toLowerCase()}`}
                                                </span>
                                                <span className="block text-xs text-muted-foreground">
                                                    {s.cuenta_como_activo
                                                        ? 'Vuelve a trabajar en la empresa'
                                                        : 'Ya no trabaja en la empresa'}
                                                </span>
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                            <InputError message={errors.estatus} />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid content-start gap-2">
                                <Label htmlFor="estatus_fecha">{esBaja ? 'Fecha de baja *' : 'Fecha de reingreso *'}</Label>
                                <Input
                                    id="estatus_fecha"
                                    name="fecha"
                                    type="date"
                                    defaultValue={hoyISO()}
                                    max={hoyISO()}
                                    min={esBaja ? (empleado.fecha_ingreso ?? undefined) : undefined}
                                />
                                <InputError message={errors.fecha} />
                            </div>
                            {esBaja && (
                                <div className="grid content-start gap-2">
                                    <Label>Motivo de baja *</Label>
                                    <Select value={motivoId} onValueChange={setMotivoId}>
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder="Selecciona el motivo" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {catalogos.motivos_baja.map((m) => (
                                                <SelectItem key={m.id} value={String(m.id)}>
                                                    {m.nombre}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError message={errors.motivo_baja_id} />
                                </div>
                            )}
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="estatus_notas">Notas</Label>
                            <textarea
                                id="estatus_notas"
                                name="notas"
                                maxLength={1000}
                                className={textareaClass}
                                placeholder={esBaja ? 'Detalles de la baja, entrega de equipo pendiente…' : 'Detalles del reingreso…'}
                            />
                            <InputError message={errors.notas} />
                        </div>

                        {esBaja && (
                            <p className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-700 dark:text-amber-400">
                                Recuerda recuperar el equipo de cómputo y celular asignados a este colaborador.
                            </p>
                        )}

                        <div className="space-y-2">
                            <p className="flex items-center gap-2 text-sm font-medium">
                                <History className="size-4" />
                                Historial de estatus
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
                                                {h.estatus_anterior ? `${h.estatus_anterior} → ` : ''}
                                                {h.estatus_nuevo}
                                                {h.motivo_baja && ` (${h.motivo_baja})`}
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
                            variant={esBaja ? 'destructive' : 'default'}
                            disabled={processing || destino === '' || (esBaja && motivoId === '')}
                        >
                            {processing && <Spinner />}
                            {esBaja ? 'Registrar baja' : 'Reactivar empleado'}
                        </Button>
                    </DialogFooter>
                </>
            )}
        </Form>
    );
}
