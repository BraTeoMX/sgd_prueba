import { Form } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import InputError from '@/components/input-error';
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
import { hoyISO } from '@/lib/formato';
import { cn } from '@/lib/utils';
import type { RequisicionHistorial } from '@/types/requisiciones';

const ruta = (r: RequisicionHistorial, accion: string) => `/compras/requisiciones/${encodeURIComponent(r.folio)}/${accion}`;

/** Sube el PDF firmado: la requisición queda autorizada. */
export function SubirFirmadoRequisicionDialog({ requisicion: r, alCerrar }: { requisicion: RequisicionHistorial | null; alCerrar: () => void }) {
    return (
        <Dialog open={r !== null} onOpenChange={(v) => !v && alCerrar()}>
            <DialogContent className="sm:max-w-md">
                {r && (
                    <Form key={r.id} action={ruta(r, 'firmado')} method="post" options={{ preserveScroll: true }} onSuccess={alCerrar} className="space-y-5">
                        {({ processing, errors, progress }) => (
                            <>
                                <DialogHeader>
                                    <DialogTitle>{r.tiene_archivo ? 'Reemplazar' : 'Subir'} requisición firmada</DialogTitle>
                                    <DialogDescription>
                                        <span className="font-mono">{r.folio}</span> · {r.datos.solicitante.nombre} · {r.partidas}{' '}
                                        {r.partidas === 1 ? 'partida' : 'partidas'}. Al guardar queda como <b>autorizada</b>.
                                    </DialogDescription>
                                </DialogHeader>
                                <Campo label="PDF escaneado con firmas *" error={errors.archivo}>
                                    <Input name="archivo" type="file" accept="application/pdf,.pdf" />
                                    <p className="text-xs text-muted-foreground">Solo PDF, máximo 10 MB.</p>
                                </Campo>
                                <Campo label="Fecha de autorización *" error={errors.fecha_autorizacion} className="sm:max-w-56">
                                    <Input name="fecha_autorizacion" type="date" defaultValue={r.fecha_autorizacion ?? hoyISO()} min={r.fecha} max={hoyISO()} />
                                </Campo>
                                {progress && <progress value={progress.percentage} max={100} className="h-1.5 w-full" />}
                                <Pie processing={processing} texto="Guardar" />
                            </>
                        )}
                    </Form>
                )}
            </DialogContent>
        </Dialog>
    );
}

type Accion = 'surtida' | 'rechazada' | 'cancelada';

/** Cambia el estatus: surtida (con fecha), rechazada o cancelada (con motivo). */
export function EstatusRequisicionDialog({ requisicion: r, alCerrar }: { requisicion: RequisicionHistorial | null; alCerrar: () => void }) {
    const [accion, setAccion] = useState<Accion>('cancelada');

    useEffect(() => {
        if (r) {
            setAccion(r.estatus === 'autorizada' ? 'surtida' : 'cancelada');
        }
    }, [r]);
    const opciones: { valor: Accion; nombre: string; ayuda: string; disponible: boolean }[] = [
        { valor: 'surtida', nombre: 'Surtida', ayuda: 'Ya se compró y se entregó.', disponible: r?.estatus === 'autorizada' },
        { valor: 'rechazada', nombre: 'Rechazada', ayuda: 'No se autorizó la compra.', disponible: true },
        { valor: 'cancelada', nombre: 'Cancelada', ayuda: 'Ya no se necesita o tenía errores.', disponible: true },
    ];

    return (
        <Dialog
            open={r !== null}
            onOpenChange={(v) => !v && alCerrar()}
        >
            <DialogContent className="sm:max-w-md">
                {r && (
                    <Form
                        key={r.id}
                        action={`${ruta(r, 'estatus')}?_method=PATCH`}
                        method="post"
                        options={{ preserveScroll: true }}
                        onSuccess={alCerrar}
                        className="space-y-5"
                    >
                        {({ processing, errors }) => (
                            <>
                                <DialogHeader>
                                    <DialogTitle>Cambiar estatus de {r.folio}</DialogTitle>
                                    <DialogDescription>
                                        {r.estatus === 'en_autorizacion'
                                            ? 'Para marcarla como surtida, primero sube el PDF firmado (autorizada).'
                                            : 'La requisición está autorizada.'}
                                    </DialogDescription>
                                </DialogHeader>
                                <input type="hidden" name="estatus" value={accion} />
                                <div className="grid gap-2">
                                    {opciones.map((o) => (
                                        <button
                                            key={o.valor}
                                            type="button"
                                            disabled={!o.disponible}
                                            onClick={() => setAccion(o.valor)}
                                            className={cn(
                                                'rounded-md border p-3 text-left text-sm transition-colors disabled:opacity-40',
                                                accion === o.valor ? 'border-primary bg-primary/5' : 'hover:bg-muted/50',
                                            )}
                                        >
                                            <span className="font-medium">{o.nombre}</span>
                                            <span className="block text-xs text-muted-foreground">{o.ayuda}</span>
                                        </button>
                                    ))}
                                </div>
                                <InputError message={errors.estatus} />
                                {accion === 'surtida' ? (
                                    <Campo label="Fecha en que se surtió *" error={errors.fecha_surtida} className="sm:max-w-56">
                                        <Input key="fecha" name="fecha_surtida" type="date" defaultValue={hoyISO()} min={r.fecha} max={hoyISO()} />
                                    </Campo>
                                ) : (
                                    <Campo label="Motivo *" error={errors.motivo}>
                                        <Input key="motivo" name="motivo" maxLength={255} placeholder="¿Por qué se rechaza o cancela?" />
                                    </Campo>
                                )}
                                <Pie processing={processing} texto="Guardar" destructivo={accion !== 'surtida'} />
                            </>
                        )}
                    </Form>
                )}
            </DialogContent>
        </Dialog>
    );
}

function Pie({ processing, texto, destructivo = false }: { processing: boolean; texto: string; destructivo?: boolean }) {
    return (
        <DialogFooter>
            <DialogClose asChild>
                <Button type="button" variant="outline">
                    Volver
                </Button>
            </DialogClose>
            <Button type="submit" variant={destructivo ? 'destructive' : 'default'} disabled={processing}>
                {processing && <Spinner />}
                {texto}
            </Button>
        </DialogFooter>
    );
}

function Campo({ label, error, className, children }: { label: string; error?: string; className?: string; children: ReactNode }) {
    return (
        <div className={cn('grid gap-1.5', className)}>
            <Label className="text-xs">{label}</Label>
            {children}
            <InputError message={error} />
        </div>
    );
}
