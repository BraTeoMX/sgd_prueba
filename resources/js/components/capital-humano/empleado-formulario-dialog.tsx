import { Form } from '@inertiajs/react';
import { AlertTriangle, ShieldAlert, UserPlus } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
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
import { useEmpleadoDetalle } from '@/hooks/use-empleado-detalle';
import { hoyISO } from '@/lib/formato';
import type { CatalogosEmpleados, EmpleadoDetalle } from '@/types/empleados';

const SIN_JEFE = 'sin-jefe';
const URL_BASE = '/capital-humano/empleados';

/** Botón + diálogo para dar de alta un empleado. */
export function NuevoEmpleadoDialog({ catalogos }: { catalogos: CatalogosEmpleados }) {
    const [abierto, setAbierto] = useState(false);

    return (
        <Dialog open={abierto} onOpenChange={setAbierto}>
            <DialogTrigger asChild>
                <Button>
                    <UserPlus />
                    Nuevo empleado
                </Button>
            </DialogTrigger>
            <DialogContent className="flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-2xl">
                <DialogHeader className="border-b p-6">
                    <DialogTitle>Alta de colaborador</DialogTitle>
                    <DialogDescription>
                        Los campos con * son obligatorios. El colaborador se registra con estatus Activo.
                    </DialogDescription>
                </DialogHeader>
                <FormularioEmpleado catalogos={catalogos} alGuardar={() => setAbierto(false)} />
            </DialogContent>
        </Dialog>
    );
}

/**
 * Diálogo de edición. Se abre cuando `clave` tiene valor; carga el detalle
 * completo del empleado y prellena el formulario.
 */
export function EditarEmpleadoDialog({
    clave,
    catalogos,
    alCerrar,
}: {
    clave: string | null;
    catalogos: CatalogosEmpleados;
    alCerrar: () => void;
}) {
    const { detalle, cargando, error } = useEmpleadoDetalle(clave);

    return (
        <Dialog open={clave !== null} onOpenChange={(abierto) => !abierto && alCerrar()}>
            <DialogContent className="flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-2xl">
                <DialogHeader className="border-b p-6">
                    <DialogTitle>Editar colaborador {clave && <span className="font-mono">{clave}</span>}</DialogTitle>
                    <DialogDescription>
                        Actualiza los datos del colaborador. El estatus se cambia desde la columna «Estatus».
                    </DialogDescription>
                </DialogHeader>
                {cargando && (
                    <div className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground">
                        <Spinner /> Cargando datos…
                    </div>
                )}
                {error && <p className="p-6 text-sm text-red-600 dark:text-red-400">{error}</p>}
                {detalle && detalle.clave === clave && (
                    <FormularioEmpleado
                        key={detalle.id}
                        catalogos={catalogos}
                        empleado={detalle}
                        alGuardar={alCerrar}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}

function FormularioEmpleado({
    catalogos,
    empleado,
    alGuardar,
}: {
    catalogos: CatalogosEmpleados;
    empleado?: EmpleadoDetalle;
    alGuardar: () => void;
}) {
    const editando = empleado !== undefined;
    const [empresaId, setEmpresaId] = useState(empleado ? String(empleado.empresa_id) : '');
    const [numero, setNumero] = useState(empleado?.numero_empleado ?? '');
    const [puestoId, setPuestoId] = useState(empleado ? String(empleado.puesto_id) : '');
    const [jefeId, setJefeId] = useState(
        empleado?.jefe_inmediato_id ? String(empleado.jefe_inmediato_id) : SIN_JEFE,
    );

    const empresa = catalogos.empresas.find((e) => String(e.id) === empresaId);
    const area = useMemo(
        () => catalogos.areas.find((a) => a.puestos.some((p) => String(p.id) === puestoId)),
        [catalogos.areas, puestoId],
    );
    const clave = empresa && /^\d+$/.test(numero) ? `${empresa.prefijo}-${numero.padStart(3, '0')}` : null;
    const claveCambia = editando && clave !== null && clave !== empleado.clave;

    // El empleado no puede ser su propio jefe. Si su jefe actual ya no está
    // activo, se conserva en la lista para no perderlo al guardar.
    const jefes = useMemo(() => {
        const lista = catalogos.jefes.filter((j) => j.id !== empleado?.id);

        if (empleado?.jefe_inmediato_id && !lista.some((j) => j.id === empleado.jefe_inmediato_id)) {
            lista.unshift({ id: empleado.jefe_inmediato_id, clave: '—', nombre: 'Jefe actual (inactivo)' });
        }

        return lista;
    }, [catalogos.jefes, empleado]);

    const elegirEmpresa = (valor: string) => {
        setEmpresaId(valor);
        const elegida = catalogos.empresas.find((e) => String(e.id) === valor);

        if (!editando && elegida) {
            setNumero(elegida.siguiente_numero);
        }
    };

    const accion = editando
        ? `${URL_BASE}/${encodeURIComponent(empleado.clave)}?_method=PUT`
        : URL_BASE;

    return (
        <Form
            action={accion}
            method="post"
            options={{ preserveScroll: true }}
            onSuccess={alGuardar}
            className="flex min-h-0 flex-1 flex-col"
        >
            {({ processing, errors }) => (
                <>
                    <input type="hidden" name="empresa_id" value={empresaId} />
                    <input type="hidden" name="puesto_id" value={puestoId} />
                    <input type="hidden" name="jefe_inmediato_id" value={jefeId === SIN_JEFE ? '' : jefeId} />

                    <div className="flex-1 space-y-8 overflow-y-auto p-6">
                        <Seccion titulo="Identificación">
                            <Campo etiqueta="Empresa *" error={errors.empresa_id}>
                                <Select value={empresaId} onValueChange={elegirEmpresa}>
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Selecciona la empresa" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {catalogos.empresas.map((e) => (
                                            <SelectItem key={e.id} value={String(e.id)}>
                                                {e.nombre}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </Campo>
                            <Campo
                                etiqueta="Número de empleado *"
                                htmlFor="numero_empleado"
                                error={errors.numero_empleado}
                                ayuda={
                                    clave
                                        ? `Clave: ${clave}`
                                        : 'Elige la empresa para sugerir el siguiente número.'
                                }
                            >
                                <Input
                                    id="numero_empleado"
                                    name="numero_empleado"
                                    inputMode="numeric"
                                    value={numero}
                                    onChange={(e) => setNumero(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                    placeholder="010"
                                />
                            </Campo>
                            {claveCambia && (
                                <p className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-700 sm:col-span-2 dark:text-amber-400">
                                    <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                                    La clave cambiará de {empleado.clave} a {clave}. Hazlo solo para corregir un error
                                    de captura; la nueva clave aparecerá en asignaciones y documentos.
                                </p>
                            )}
                        </Seccion>

                        <Seccion titulo="Datos personales">
                            <Campo etiqueta="Nombre(s) *" htmlFor="nombres" error={errors.nombres} className="sm:col-span-2">
                                <Input id="nombres" name="nombres" autoComplete="off" defaultValue={empleado?.nombres} />
                            </Campo>
                            <Campo etiqueta="Apellido paterno" htmlFor="apellido_paterno" error={errors.apellido_paterno}>
                                <Input
                                    id="apellido_paterno"
                                    name="apellido_paterno"
                                    autoComplete="off"
                                    defaultValue={empleado?.apellido_paterno ?? ''}
                                />
                            </Campo>
                            <Campo etiqueta="Apellido materno" htmlFor="apellido_materno" error={errors.apellido_materno}>
                                <Input
                                    id="apellido_materno"
                                    name="apellido_materno"
                                    autoComplete="off"
                                    defaultValue={empleado?.apellido_materno ?? ''}
                                />
                            </Campo>
                        </Seccion>

                        <Seccion titulo="Datos laborales">
                            <Campo
                                etiqueta="Puesto *"
                                error={errors.puesto_id}
                                ayuda={area ? `Área: ${area.nombre}` : undefined}
                                className="sm:col-span-2"
                            >
                                <Select value={puestoId} onValueChange={setPuestoId}>
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Selecciona el puesto" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {catalogos.areas.map((a) => (
                                            <SelectGroup key={a.id}>
                                                <SelectLabel>{a.nombre}</SelectLabel>
                                                {a.puestos.map((p) => (
                                                    <SelectItem key={p.id} value={String(p.id)}>
                                                        {p.nombre}
                                                    </SelectItem>
                                                ))}
                                            </SelectGroup>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </Campo>
                            <Campo etiqueta="Jefe inmediato" error={errors.jefe_inmediato_id}>
                                <Select value={jefeId} onValueChange={setJefeId}>
                                    <SelectTrigger className="w-full">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value={SIN_JEFE}>Sin jefe inmediato</SelectItem>
                                        {jefes.map((j) => (
                                            <SelectItem key={j.id} value={String(j.id)}>
                                                {j.nombre} ({j.clave})
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </Campo>
                            <Campo etiqueta="Fecha de ingreso" htmlFor="fecha_ingreso" error={errors.fecha_ingreso}>
                                <Input
                                    id="fecha_ingreso"
                                    name="fecha_ingreso"
                                    type="date"
                                    max={empleado?.fecha_baja ?? hoyISO()}
                                    defaultValue={editando ? (empleado.fecha_ingreso ?? '') : hoyISO()}
                                />
                            </Campo>
                            <div className="flex items-start gap-3 rounded-lg border p-3 sm:col-span-2">
                                <Checkbox
                                    id="requiere_celular"
                                    name="requiere_celular"
                                    value="1"
                                    defaultChecked={empleado?.requiere_celular ?? false}
                                />
                                <div className="grid gap-1">
                                    <Label htmlFor="requiere_celular">Requiere celular de la empresa</Label>
                                    <p className="text-xs text-muted-foreground">
                                        Se usa para calcular los celulares por solicitar.
                                    </p>
                                </div>
                            </div>
                        </Seccion>

                        <Seccion titulo="Contacto">
                            <Campo etiqueta="Correo corporativo" htmlFor="correo_corporativo" error={errors.correo_corporativo}>
                                <Input
                                    id="correo_corporativo"
                                    name="correo_corporativo"
                                    type="email"
                                    placeholder="nombre@empresa.mx"
                                    defaultValue={empleado?.correo_corporativo ?? ''}
                                />
                            </Campo>
                            <Campo etiqueta="Correo personal" htmlFor="correo_personal" error={errors.correo_personal}>
                                <Input
                                    id="correo_personal"
                                    name="correo_personal"
                                    type="email"
                                    defaultValue={empleado?.correo_personal ?? ''}
                                />
                            </Campo>
                            <Campo etiqueta="Teléfono celular" htmlFor="telefono" error={errors.telefono} ayuda="10 dígitos">
                                <Input
                                    id="telefono"
                                    name="telefono"
                                    type="tel"
                                    inputMode="numeric"
                                    placeholder="55 1234 5678"
                                    defaultValue={empleado?.telefono ?? ''}
                                />
                            </Campo>
                        </Seccion>

                        <Seccion titulo="Datos fiscales e IMSS" aviso="Datos personales sensibles: solo los verá personal autorizado.">
                            <Campo etiqueta="RFC" htmlFor="rfc" error={errors.rfc} ayuda="13 caracteres">
                                <Input id="rfc" name="rfc" maxLength={13} className="uppercase" defaultValue={empleado?.rfc ?? ''} />
                            </Campo>
                            <Campo etiqueta="CURP" htmlFor="curp" error={errors.curp} ayuda="18 caracteres">
                                <Input id="curp" name="curp" maxLength={18} className="uppercase" defaultValue={empleado?.curp ?? ''} />
                            </Campo>
                            <Campo etiqueta="NSS" htmlFor="nss" error={errors.nss} ayuda="11 dígitos">
                                <Input id="nss" name="nss" inputMode="numeric" maxLength={11} defaultValue={empleado?.nss ?? ''} />
                            </Campo>
                        </Seccion>

                        <Seccion titulo="Contacto de emergencia">
                            <Campo
                                etiqueta="Nombre"
                                htmlFor="ce_nombre"
                                error={errors['contacto_emergencia.nombre']}
                                className="sm:col-span-2"
                                ayuda={editando ? 'Déjalo vacío para quitar el contacto.' : undefined}
                            >
                                <Input
                                    id="ce_nombre"
                                    name="contacto_emergencia[nombre]"
                                    autoComplete="off"
                                    defaultValue={empleado?.contacto_emergencia.nombre ?? ''}
                                />
                            </Campo>
                            <Campo etiqueta="Parentesco" htmlFor="ce_parentesco" error={errors['contacto_emergencia.parentesco']}>
                                <Input
                                    id="ce_parentesco"
                                    name="contacto_emergencia[parentesco]"
                                    placeholder="Madre, esposo(a)…"
                                    defaultValue={empleado?.contacto_emergencia.parentesco ?? ''}
                                />
                            </Campo>
                            <Campo
                                etiqueta="Teléfono"
                                htmlFor="ce_telefono"
                                error={errors['contacto_emergencia.telefono']}
                                ayuda="10 dígitos"
                            >
                                <Input
                                    id="ce_telefono"
                                    name="contacto_emergencia[telefono]"
                                    type="tel"
                                    inputMode="numeric"
                                    defaultValue={empleado?.contacto_emergencia.telefono ?? ''}
                                />
                            </Campo>
                        </Seccion>

                        <Seccion titulo="Notas">
                            <Campo etiqueta="Observaciones" htmlFor="notas" error={errors.notas} className="sm:col-span-2">
                                <textarea
                                    id="notas"
                                    name="notas"
                                    maxLength={1000}
                                    className={textareaClass}
                                    defaultValue={empleado?.notas ?? ''}
                                />
                            </Campo>
                        </Seccion>
                    </div>

                    <DialogFooter className="border-t p-6">
                        <DialogClose asChild>
                            <Button type="button" variant="outline">
                                Cancelar
                            </Button>
                        </DialogClose>
                        <Button type="submit" disabled={processing}>
                            {processing && <Spinner />}
                            {editando ? 'Guardar cambios' : 'Guardar colaborador'}
                        </Button>
                    </DialogFooter>
                </>
            )}
        </Form>
    );
}

function Seccion({ titulo, aviso, children }: { titulo: string; aviso?: string; children: ReactNode }) {
    return (
        <fieldset className="space-y-4">
            <legend className="text-sm font-semibold">{titulo}</legend>
            {aviso && (
                <p className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-400">
                    <ShieldAlert className="size-3.5" />
                    {aviso}
                </p>
            )}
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
        <div className={`grid content-start gap-2 ${className ?? ''}`}>
            <Label htmlFor={htmlFor}>{etiqueta}</Label>
            {children}
            {error ? <InputError message={error} /> : ayuda && <p className="text-xs text-muted-foreground">{ayuda}</p>}
        </div>
    );
}
