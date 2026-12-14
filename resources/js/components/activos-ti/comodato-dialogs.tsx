import { Form } from '@inertiajs/react';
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
import { formatoFecha, hoyISO } from '@/lib/formato';
import type { ComodatoHistorial } from '@/types/comodatos';

/** Sube el PDF escaneado con firmas y marca el comodato como firmado. */
export function SubirFirmadoDialog({ comodato, alCerrar }: { comodato: ComodatoHistorial | null; alCerrar: () => void }) {
    return (
        <Dialog open={comodato !== null} onOpenChange={(abierto) => !abierto && alCerrar()}>
            <DialogContent className="sm:max-w-md">
                {comodato && (
                    <Form
                        key={comodato.id}
                        action={`/activos-ti/comodatos/${encodeURIComponent(comodato.folio)}/firmado`}
                        method="post"
                        options={{ preserveScroll: true }}
                        onSuccess={alCerrar}
                        className="space-y-5"
                    >
                        {({ processing, errors, progress }) => (
                            <>
                                <DialogHeader>
                                    <DialogTitle>{comodato.tiene_archivo ? 'Reemplazar' : 'Subir'} comodato firmado</DialogTitle>
                                    <DialogDescription>
                                        <span className="font-mono">{comodato.folio}</span> · {comodato.empleado.nombre} ·{' '}
                                        {comodato.equipos.join(', ')}
                                    </DialogDescription>
                                </DialogHeader>

                                <div className="grid gap-2">
                                    <Label htmlFor="archivo">PDF escaneado con firmas *</Label>
                                    <Input id="archivo" name="archivo" type="file" accept="application/pdf,.pdf" />
                                    <p className="text-xs text-muted-foreground">Solo PDF, máximo 10 MB.</p>
                                    <InputError message={errors.archivo} />
                                </div>

                                <div className="grid gap-2 sm:max-w-56">
                                    <Label htmlFor="fecha_firma">Fecha de firma *</Label>
                                    <Input
                                        id="fecha_firma"
                                        name="fecha_firma"
                                        type="date"
                                        defaultValue={comodato.fecha_firma ?? hoyISO()}
                                        min={comodato.fecha}
                                        max={hoyISO()}
                                    />
                                    <InputError message={errors.fecha_firma} />
                                </div>

                                {progress && (
                                    <progress value={progress.percentage} max={100} className="h-1.5 w-full overflow-hidden rounded" />
                                )}

                                <p className="rounded-md bg-muted/50 p-3 text-xs text-muted-foreground">
                                    También se registra esta fecha como firma de responsiva en{' '}
                                    {comodato.asignaciones.length === 1 ? 'la asignación' : 'las asignaciones'} {comodato.asignaciones.join(', ')}{' '}
                                    (si no la tenían).
                                </p>

                                <DialogFooter>
                                    <DialogClose asChild>
                                        <Button type="button" variant="outline">
                                            Cancelar
                                        </Button>
                                    </DialogClose>
                                    <Button type="submit" disabled={processing}>
                                        {processing && <Spinner />}
                                        Guardar
                                    </Button>
                                </DialogFooter>
                            </>
                        )}
                    </Form>
                )}
            </DialogContent>
        </Dialog>
    );
}

/** Cancela un comodato; el folio queda en el historial y no se reutiliza. */
export function CancelarComodatoDialog({ comodato, alCerrar }: { comodato: ComodatoHistorial | null; alCerrar: () => void }) {
    return (
        <Dialog open={comodato !== null} onOpenChange={(abierto) => !abierto && alCerrar()}>
            <DialogContent className="sm:max-w-md">
                {comodato && (
                    <Form
                        key={comodato.id}
                        action={`/activos-ti/comodatos/${encodeURIComponent(comodato.folio)}/cancelar?_method=PATCH`}
                        method="post"
                        options={{ preserveScroll: true }}
                        onSuccess={alCerrar}
                        className="space-y-5"
                    >
                        {({ processing, errors }) => (
                            <>
                                <DialogHeader>
                                    <DialogTitle>Cancelar comodato {comodato.folio}</DialogTitle>
                                    <DialogDescription>
                                        Generado el {formatoFecha(comodato.fecha)} para {comodato.empleado.nombre}. El folio queda en el historial como
                                        cancelado y los equipos podrán incluirse en un comodato nuevo.
                                    </DialogDescription>
                                </DialogHeader>

                                <div className="grid gap-2">
                                    <Label htmlFor="motivo_cancelacion">Motivo *</Label>
                                    <Input
                                        id="motivo_cancelacion"
                                        name="motivo_cancelacion"
                                        maxLength={255}
                                        placeholder="Error en los datos, se cambió el equipo, devolución…"
                                    />
                                    <InputError message={errors.motivo_cancelacion} />
                                </div>

                                <DialogFooter>
                                    <DialogClose asChild>
                                        <Button type="button" variant="outline">
                                            Volver
                                        </Button>
                                    </DialogClose>
                                    <Button type="submit" variant="destructive" disabled={processing}>
                                        {processing && <Spinner />}
                                        Cancelar comodato
                                    </Button>
                                </DialogFooter>
                            </>
                        )}
                    </Form>
                )}
            </DialogContent>
        </Dialog>
    );
}
