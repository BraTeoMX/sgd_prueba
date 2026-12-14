import { Form } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import InputError from '@/components/input-error';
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
import { formatoFecha, hoyISO } from '@/lib/formato';
import { cn } from '@/lib/utils';
import type { AsignacionFila, CatalogosAsignaciones } from '@/types/asignaciones';

const DESCRIPCIONES: Record<string, string> = {
    devuelta: 'El colaborador regresó el equipo',
    reemplazada: 'Se le entregará otro equipo en su lugar',
    danada: 'El equipo se recibió dañado',
    extraviada: 'El equipo se perdió o fue robado',
};

/** Cierre de una asignación vigente; se abre desde la etiqueta de estatus. */
export default function CerrarAsignacionDialog({
    asignacion,
    catalogos,
    alCerrar,
}: {
    asignacion: AsignacionFila | null;
    catalogos: CatalogosAsignaciones;
    alCerrar: () => void;
}) {
    return (
        <Dialog open={asignacion !== null} onOpenChange={(abierto) => !abierto && alCerrar()}>
            <DialogContent className="flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-lg">
                {asignacion && <Formulario key={asignacion.id} asignacion={asignacion} catalogos={catalogos} alGuardar={alCerrar} />}
            </DialogContent>
        </Dialog>
    );
}

function Formulario({
    asignacion,
    catalogos,
    alGuardar,
}: {
    asignacion: AsignacionFila;
    catalogos: CatalogosAsignaciones;
    alGuardar: () => void;
}) {
    const opciones = catalogos.estatus.filter((s) => !s.es_vigente);
    const [destino, setDestino] = useState('devuelta');
    const seleccionado = opciones.find((s) => s.clave === destino);
    const motivoObligatorio = destino !== 'devuelta';

    return (
        <Form
            action={`/activos-ti/asignaciones/${encodeURIComponent(asignacion.folio)}/cerrar?_method=PATCH`}
            method="post"
            options={{ preserveScroll: true }}
            onSuccess={alGuardar}
            className="flex min-h-0 flex-1 flex-col"
        >
            {({ processing, errors }) => (
                <>
                    <DialogHeader className="border-b p-6">
                        <DialogTitle>Cerrar asignación {asignacion.folio}</DialogTitle>
                        <DialogDescription>
                            <span className="font-mono">{asignacion.equipo.etiqueta}</span> {asignacion.equipo.descripcion} · entregado a{' '}
                            {asignacion.empleado.nombre} el {formatoFecha(asignacion.fecha_entrega)}
                        </DialogDescription>
                    </DialogHeader>

                    <input type="hidden" name="estatus" value={destino} />

                    <div className="flex-1 space-y-5 overflow-y-auto p-6">
                        <div className="grid gap-2">
                            <Label>¿Cómo se cierra?</Label>
                            <div className="grid gap-2 sm:grid-cols-2">
                                {opciones.map((s) => (
                                    <button
                                        key={s.clave}
                                        type="button"
                                        onClick={() => setDestino(s.clave)}
                                        className={cn(
                                            'rounded-lg border p-3 text-left text-sm transition-colors',
                                            destino === s.clave ? 'border-primary bg-primary/5' : 'hover:bg-muted',
                                        )}
                                    >
                                        <span className={cn('inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset', claseTono(s.color))}>
                                            {s.nombre}
                                        </span>
                                        <span className="mt-1 block text-xs text-muted-foreground">{DESCRIPCIONES[s.clave] ?? ''}</span>
                                    </button>
                                ))}
                            </div>
                            <InputError message={errors.estatus} />
                        </div>

                        {seleccionado?.estado_equipo_resultante && (
                            <p className="flex items-center gap-2 rounded-lg border bg-muted/30 p-3 text-xs">
                                Estado del equipo: <strong>En uso</strong>
                                <ArrowRight className="size-3" />
                                <strong>{seleccionado.estado_equipo_resultante}</strong>
                            </p>
                        )}

                        <div className="grid gap-2 sm:max-w-56">
                            <Label htmlFor="fecha_fin">Fecha *</Label>
                            <Input id="fecha_fin" name="fecha_fin" type="date" defaultValue={hoyISO()} min={asignacion.fecha_entrega} max={hoyISO()} />
                            <InputError message={errors.fecha_fin} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="motivo_fin">Motivo {motivoObligatorio && '*'}</Label>
                            <Input
                                id="motivo_fin"
                                name="motivo_fin"
                                maxLength={255}
                                placeholder={motivoObligatorio ? 'Pantalla rota, robo, cambio por equipo nuevo…' : 'Opcional: baja del colaborador, cambio de puesto…'}
                            />
                            <InputError message={errors.motivo_fin} />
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
                            variant={destino === 'danada' || destino === 'extraviada' ? 'destructive' : 'default'}
                            disabled={processing}
                        >
                            {processing && <Spinner />}
                            Cerrar asignación
                        </Button>
                    </DialogFooter>
                </>
            )}
        </Form>
    );
}
