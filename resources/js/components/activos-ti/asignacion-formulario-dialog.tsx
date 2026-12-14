import { Form } from '@inertiajs/react';
import { AlertTriangle, ArrowLeftRight, Info } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { iconoEquipo } from '@/components/activos-ti/icono-equipo';
import InputError from '@/components/input-error';
import { textareaClass } from '@/components/sgd/form-styles';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectLabel,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { useDetalle } from '@/hooks/use-detalle';
import { hoyISO } from '@/lib/formato';
import { cn } from '@/lib/utils';
import type { AsignacionDetalle, AsignacionFila, CatalogosAsignaciones } from '@/types/asignaciones';

const URL_BASE = '/activos-ti/asignaciones';

/** Botón + diálogo para entregar un equipo a un colaborador. */
export function NuevaAsignacionDialog({ catalogos }: { catalogos: CatalogosAsignaciones }) {
    const [abierto, setAbierto] = useState(false);

    return (
        <Dialog open={abierto} onOpenChange={setAbierto}>
            <DialogTrigger asChild>
                <Button disabled={catalogos.equipos_disponibles.length === 0}>
                    <ArrowLeftRight />
                    Nueva asignación
                </Button>
            </DialogTrigger>
            <DialogContent className="flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-2xl">
                <DialogHeader className="border-b p-6">
                    <DialogTitle>Nueva asignación</DialogTitle>
                    <DialogDescription>
                        Solo aparecen colaboradores activos y equipos disponibles. Al guardar, el equipo pasa a «En uso».
                    </DialogDescription>
                </DialogHeader>
                <FormularioNueva catalogos={catalogos} alGuardar={() => setAbierto(false)} />
            </DialogContent>
        </Dialog>
    );
}

function FormularioNueva({ catalogos, alGuardar }: { catalogos: CatalogosAsignaciones; alGuardar: () => void }) {
    const [empleadoId, setEmpleadoId] = useState('');
    const [equipoId, setEquipoId] = useState('');

    const empleado = catalogos.empleados.find((e) => String(e.id) === empleadoId);
    const equipo = catalogos.equipos_disponibles.find((e) => String(e.id) === equipoId);
    const usoCruzado = empleado && equipo ? empleado.empresa.id !== equipo.empresa.id : false;
    const mismoTipo = empleado && equipo ? empleado.equipos.filter((q) => q.tipo.nombre === equipo.tipo.nombre) : [];

    const empleadosPorEmpresa = useMemo(
        () =>
            catalogos.empresas
                .map((empresa) => ({ empresa, empleados: catalogos.empleados.filter((e) => e.empresa.id === empresa.id) }))
                .filter((g) => g.empleados.length > 0),
        [catalogos.empresas, catalogos.empleados],
    );
    const equiposPorTipo = useMemo(
        () =>
            catalogos.tipos
                .map((tipo) => ({ tipo, equipos: catalogos.equipos_disponibles.filter((e) => e.tipo.id === tipo.id) }))
                .filter((g) => g.equipos.length > 0),
        [catalogos.tipos, catalogos.equipos_disponibles],
    );

    const fechaMinima = [empleado?.fecha_ingreso, equipo?.fecha_compra].filter(Boolean).sort().pop() ?? undefined;

    return (
        <Form action={URL_BASE} method="post" options={{ preserveScroll: true }} onSuccess={alGuardar} className="flex min-h-0 flex-1 flex-col">
            {({ processing, errors }) => (
                <>
                    <input type="hidden" name="empleado_id" value={empleadoId} />
                    <input type="hidden" name="equipo_id" value={equipoId} />

                    <div className="flex-1 space-y-8 overflow-y-auto p-6">
                        <Seccion titulo="Colaborador">
                            <Campo etiqueta="Colaborador *" error={errors.empleado_id} className="sm:col-span-2">
                                <Select value={empleadoId} onValueChange={setEmpleadoId}>
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Selecciona un colaborador activo" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {empleadosPorEmpresa.map((g) => (
                                            <SelectGroup key={g.empresa.id}>
                                                <SelectLabel>{g.empresa.nombre}</SelectLabel>
                                                {g.empleados.map((e) => (
                                                    <SelectItem key={e.id} value={String(e.id)}>
                                                        {e.nombre} ({e.clave})
                                                    </SelectItem>
                                                ))}
                                            </SelectGroup>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </Campo>
                            {empleado && (
                                <div className="rounded-lg border bg-muted/30 p-3 text-sm sm:col-span-2">
                                    <p className="font-medium">
                                        {empleado.puesto} · {empleado.empresa.nombre}
                                    </p>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        {empleado.equipos.length === 0
                                            ? 'Sin equipos asignados actualmente.'
                                            : `Tiene a su cargo: ${empleado.equipos.map((q) => `${q.etiqueta} (${q.tipo.nombre})`).join(', ')}`}
                                        {empleado.requiere_celular &&
                                            !empleado.equipos.some((q) => q.tipo.icono === 'celular') &&
                                            ' · Requiere celular y no tiene.'}
                                    </p>
                                </div>
                            )}
                        </Seccion>

                        <Seccion titulo="Equipo">
                            <Campo etiqueta="Equipo disponible *" error={errors.equipo_id} className="sm:col-span-2">
                                <Select value={equipoId} onValueChange={setEquipoId}>
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Selecciona un equipo disponible" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {equiposPorTipo.map((g) => {
                                            const Icono = iconoEquipo(g.tipo.icono);

                                            return (
                                                <SelectGroup key={g.tipo.id}>
                                                    <SelectLabel className="flex items-center gap-1.5">
                                                        <Icono className="size-3.5" />
                                                        {g.tipo.nombre}
                                                    </SelectLabel>
                                                    {g.equipos.map((e) => (
                                                        <SelectItem key={e.id} value={String(e.id)}>
                                                            {e.etiqueta} · {e.descripcion}
                                                        </SelectItem>
                                                    ))}
                                                </SelectGroup>
                                            );
                                        })}
                                    </SelectContent>
                                </Select>
                            </Campo>
                            {usoCruzado && equipo && empleado && (
                                <Aviso tono="info" className="sm:col-span-2">
                                    Uso cruzado: el equipo es de <strong>{equipo.empresa.nombre}</strong> y lo usará personal de{' '}
                                    <strong>{empleado.empresa.nombre}</strong>.
                                </Aviso>
                            )}
                            {mismoTipo.length > 0 && equipo && (
                                <Aviso tono="warning" className="sm:col-span-2">
                                    El colaborador ya tiene {mismoTipo.length === 1 ? 'un equipo' : 'equipos'} del tipo {equipo.tipo.nombre}:{' '}
                                    {mismoTipo.map((q) => q.etiqueta).join(', ')}. Si es un reemplazo, cierra antes la asignación anterior
                                    como «Reemplazada».
                                </Aviso>
                            )}
                        </Seccion>

                        <CamposEntrega errors={errors} fechaMinima={fechaMinima} catalogos={catalogos} />
                    </div>

                    <Pie processing={processing} texto="Registrar asignación" />
                </>
            )}
        </Form>
    );
}

/** Diálogo de edición: se abre cuando `asignacion` tiene valor. */
export function EditarAsignacionDialog({
    asignacion,
    catalogos,
    alCerrar,
}: {
    asignacion: AsignacionFila | null;
    catalogos: CatalogosAsignaciones;
    alCerrar: () => void;
}) {
    const { detalle, cargando, error } = useDetalle<AsignacionDetalle>(
        asignacion ? `${URL_BASE}/${encodeURIComponent(asignacion.folio)}` : null,
    );

    return (
        <Dialog open={asignacion !== null} onOpenChange={(abierto) => !abierto && alCerrar()}>
            <DialogContent className="flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-2xl">
                <DialogHeader className="border-b p-6">
                    <DialogTitle>
                        Editar asignación {asignacion && <span className="font-mono">{asignacion.folio}</span>}
                    </DialogTitle>
                    <DialogDescription>
                        {asignacion && (
                            <>
                                {asignacion.empleado.nombre} ({asignacion.empleado.clave}) ·{' '}
                                <span className="font-mono">{asignacion.equipo.etiqueta}</span> {asignacion.equipo.descripcion}. Para
                                cambiar de equipo o de colaborador, cierra esta asignación y crea una nueva.
                            </>
                        )}
                    </DialogDescription>
                </DialogHeader>
                {cargando && (
                    <div className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground">
                        <Spinner /> Cargando datos…
                    </div>
                )}
                {error && <p className="p-6 text-sm text-red-600 dark:text-red-400">{error}</p>}
                {asignacion && detalle && detalle.folio === asignacion.folio && (
                    <Form
                        key={detalle.id}
                        action={`${URL_BASE}/${encodeURIComponent(detalle.folio)}?_method=PUT`}
                        method="post"
                        options={{ preserveScroll: true }}
                        onSuccess={alCerrar}
                        className="flex min-h-0 flex-1 flex-col"
                    >
                        {({ processing, errors }) => (
                            <>
                                <div className="flex-1 space-y-8 overflow-y-auto p-6">
                                    <CamposEntrega errors={errors} catalogos={catalogos} detalle={detalle} />
                                </div>
                                <Pie processing={processing} texto="Guardar cambios" />
                            </>
                        )}
                    </Form>
                )}
            </DialogContent>
        </Dialog>
    );
}

/** Campos comunes de la entrega: fechas, responsiva, accesorios y observaciones. */
function CamposEntrega({
    errors,
    catalogos,
    detalle,
    fechaMinima,
}: {
    errors: Record<string, string>;
    catalogos: CatalogosAsignaciones;
    detalle?: AsignacionDetalle;
    fechaMinima?: string;
}) {
    const errorAccesorios = Object.entries(errors).find(([campo]) => campo.startsWith('accesorios'))?.[1];

    return (
        <>
            <Seccion titulo="Entrega">
                <Campo etiqueta="Fecha de entrega *" htmlFor="fecha_entrega" error={errors.fecha_entrega}>
                    <Input
                        id="fecha_entrega"
                        name="fecha_entrega"
                        type="date"
                        min={fechaMinima}
                        max={detalle?.fecha_fin ?? hoyISO()}
                        defaultValue={detalle?.fecha_entrega ?? hoyISO()}
                    />
                </Campo>
                <Campo
                    etiqueta="Responsiva firmada el"
                    htmlFor="fecha_firma_responsiva"
                    error={errors.fecha_firma_responsiva}
                    ayuda="Déjalo vacío si la responsiva aún no se firma."
                >
                    <Input
                        id="fecha_firma_responsiva"
                        name="fecha_firma_responsiva"
                        type="date"
                        max={hoyISO()}
                        defaultValue={detalle?.fecha_firma_responsiva ?? ''}
                    />
                </Campo>
                <div className="flex items-start gap-3 rounded-lg border p-3 sm:col-span-2">
                    <Checkbox
                        id="fecha_entrega_por_confirmar"
                        name="fecha_entrega_por_confirmar"
                        value="1"
                        defaultChecked={detalle?.fecha_entrega_por_confirmar ?? false}
                    />
                    <div className="grid gap-1">
                        <Label htmlFor="fecha_entrega_por_confirmar">La fecha de entrega es aproximada</Label>
                        <p className="text-xs text-muted-foreground">Se marcará como «por confirmar» en la lista hasta que se corrija.</p>
                    </div>
                </div>
            </Seccion>

            <Seccion titulo="Accesorios entregados">
                <div className="grid grid-cols-2 gap-2 sm:col-span-2 sm:grid-cols-3">
                    {catalogos.accesorios.map((a) => {
                        const id = `accesorio-${a.id}`;

                        return (
                            <div key={a.id} className="flex items-center gap-2">
                                <Checkbox
                                    id={id}
                                    name="accesorios[]"
                                    value={String(a.id)}
                                    defaultChecked={detalle?.accesorios.includes(a.id) ?? false}
                                />
                                <Label htmlFor={id} className="font-normal">
                                    {a.nombre}
                                </Label>
                            </div>
                        );
                    })}
                </div>
                {errorAccesorios && <InputError message={errorAccesorios} className="sm:col-span-2" />}
            </Seccion>

            <Seccion titulo="Observaciones">
                <Campo etiqueta="Notas de la entrega" htmlFor="observaciones" error={errors.observaciones} className="sm:col-span-2">
                    <textarea
                        id="observaciones"
                        name="observaciones"
                        maxLength={2000}
                        className={textareaClass}
                        placeholder="Estado físico del equipo, pendientes…"
                        defaultValue={detalle?.observaciones ?? ''}
                    />
                </Campo>
            </Seccion>
        </>
    );
}

function Pie({ processing, texto }: { processing: boolean; texto: string }) {
    return (
        <DialogFooter className="border-t p-6">
            <DialogClose asChild>
                <Button type="button" variant="outline">
                    Cancelar
                </Button>
            </DialogClose>
            <Button type="submit" disabled={processing}>
                {processing && <Spinner />}
                {texto}
            </Button>
        </DialogFooter>
    );
}

function Aviso({ tono, className, children }: { tono: 'info' | 'warning'; className?: string; children: ReactNode }) {
    const Icono = tono === 'info' ? Info : AlertTriangle;

    return (
        <p
            className={cn(
                'flex items-start gap-2 rounded-lg border p-3 text-xs',
                tono === 'info'
                    ? 'border-sky-500/30 bg-sky-500/5 text-sky-700 dark:text-sky-400'
                    : 'border-amber-500/30 bg-amber-500/5 text-amber-700 dark:text-amber-400',
                className,
            )}
        >
            <Icono className="mt-0.5 size-3.5 shrink-0" />
            <span>{children}</span>
        </p>
    );
}

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
    return (
        <fieldset className="space-y-4">
            <legend className="text-sm font-semibold">{titulo}</legend>
            <div className="grid gap-4 sm:grid-cols-2">{children}</div>
        </fieldset>
    );
}

function Campo({
    etiqueta,
    htmlFor,
    error,
    ayuda,
    className,
    children,
}: {
    etiqueta: string;
    htmlFor?: string;
    error?: string;
    ayuda?: string;
    className?: string;
    children: ReactNode;
}) {
    return (
        <div className={cn('grid content-start gap-2', className)}>
            <Label htmlFor={htmlFor}>{etiqueta}</Label>
            {children}
            {error ? <InputError message={error} /> : ayuda && <p className="text-xs text-muted-foreground">{ayuda}</p>}
        </div>
    );
}
