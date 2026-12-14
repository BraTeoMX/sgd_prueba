import { Form, useForm } from '@inertiajs/react';
import { ShieldAlert } from 'lucide-react';
import type { FormEvent, ReactNode } from 'react';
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
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { formatoFecha, hoyISO } from '@/lib/formato';
import { cn } from '@/lib/utils';
import { FORMAS_ACCESO, RESGUARDOS, formatoLinea } from '@/types/recursos';
import type { Acceso, CamaraUnidad, Colaborador, FormaAcceso, ResguardoContrasena, SistemaAcceso, TipoSistema } from '@/types/recursos';

const OTRO = 'otro';

type DatosAcceso = {
    empleado_id: number;
    sistema_acceso_id: string;
    sistema_nuevo: string;
    sistema_nuevo_tipo: TipoSistema;
    forma_acceso: FormaAcceso;
    usuario: string;
    rol: string;
    resguardo_contrasena: ResguardoContrasena | '';
    equipo_id: string;
    referencia: string;
    fecha_alta: string;
    notas: string;
};

/**
 * Alta o edición de un acceso. "Otro…" permite escribir uno nuevo, que se
 * agrega al catálogo al guardar. Nunca se pide la contraseña.
 */
export function AccesoDialog({
    abierto,
    colaborador,
    acceso,
    sistemas,
    camaras,
    alCerrar,
}: {
    abierto: boolean;
    colaborador: Colaborador;
    acceso: Acceso | null;
    sistemas: SistemaAcceso[];
    camaras: CamaraUnidad[];
    alCerrar: () => void;
}) {
    return (
        <Dialog open={abierto} onOpenChange={(v) => !v && alCerrar()}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                {abierto && (
                    <FormularioAcceso
                        key={acceso?.id ?? 'nuevo'}
                        colaborador={colaborador}
                        acceso={acceso}
                        sistemas={sistemas}
                        camaras={camaras}
                        alCerrar={alCerrar}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}

function FormularioAcceso({
    colaborador,
    acceso,
    sistemas,
    camaras,
    alCerrar,
}: {
    colaborador: Colaborador;
    acceso: Acceso | null;
    sistemas: SistemaAcceso[];
    camaras: CamaraUnidad[];
    alCerrar: () => void;
}) {
    const form = useForm<DatosAcceso>({
        empleado_id: colaborador.id,
        sistema_acceso_id: acceso ? String(acceso.sistema.id) : '',
        sistema_nuevo: '',
        sistema_nuevo_tipo: 'sistema',
        forma_acceso: acceso?.forma_acceso ?? 'usuario_contrasena',
        usuario: acceso?.usuario ?? '',
        rol: acceso?.rol ?? '',
        resguardo_contrasena: acceso?.resguardo_contrasena ?? 'entregada_usuario',
        equipo_id: acceso?.equipo ? String(acceso.equipo.id) : '',
        referencia: acceso?.referencia ?? '',
        fecha_alta: acceso?.fecha_alta ?? hoyISO(),
        notas: acceso?.notas ?? '',
    });

    const { data, setData, errors, processing } = form;
    const esOtro = data.sistema_acceso_id === OTRO;
    const tipo: TipoSistema = esOtro
        ? data.sistema_nuevo_tipo
        : (sistemas.find((s) => String(s.id) === data.sistema_acceso_id)?.tipo ?? 'sistema');
    const esUnidad = tipo === 'unidad';

    const guardar = (e: FormEvent) => {
        e.preventDefault();

        form.transform((d) => ({
            ...(acceso ? {} : { empleado_id: d.empleado_id }),
            sistema_acceso_id: esOtro ? null : Number(d.sistema_acceso_id) || null,
            sistema_nuevo: esOtro ? d.sistema_nuevo.trim() : null,
            sistema_nuevo_tipo: esOtro ? d.sistema_nuevo_tipo : null,
            forma_acceso: esUnidad ? 'llave' : d.forma_acceso,
            usuario: esUnidad ? null : d.usuario.trim() || null,
            rol: d.rol.trim() || null,
            resguardo_contrasena: esUnidad || d.forma_acceso !== 'usuario_contrasena' ? 'no_aplica' : d.resguardo_contrasena || null,
            equipo_id: esUnidad ? Number(d.equipo_id) || null : null,
            referencia: esUnidad ? d.referencia.trim() || null : null,
            fecha_alta: d.fecha_alta,
            notas: d.notas.trim() || null,
        }));

        const opciones = { preserveScroll: true, onSuccess: alCerrar };

        if (acceso) {
            form.put(`/activos-ti/accesos/${acceso.id}`, opciones);
        } else {
            form.post('/activos-ti/accesos', opciones);
        }
    };

    const camarasUsadas = new Set(
        colaborador.accesos.filter((a) => a.estatus === 'activo' && a.equipo && a.id !== acceso?.id).map((a) => a.equipo!.id),
    );

    return (
        <form onSubmit={guardar} className="space-y-5">
            <DialogHeader>
                <DialogTitle>{acceso ? 'Editar acceso' : 'Agregar acceso'}</DialogTitle>
                <DialogDescription>
                    {colaborador.nombre} · <span className="font-mono">{colaborador.clave}</span>
                </DialogDescription>
            </DialogHeader>

            <Campo label="Acceso *" error={errors.sistema_acceso_id ?? errors.sistema_nuevo}>
                <Select value={data.sistema_acceso_id} onValueChange={(v) => setData('sistema_acceso_id', v)}>
                    <SelectTrigger>
                        <SelectValue placeholder="Elige un acceso" />
                    </SelectTrigger>
                    <SelectContent>
                        {sistemas.map((s) => (
                            <SelectItem key={s.id} value={String(s.id)}>
                                {s.nombre}
                            </SelectItem>
                        ))}
                        <SelectSeparator />
                        <SelectItem value={OTRO}>Otro… (agregar al catálogo)</SelectItem>
                    </SelectContent>
                </Select>
            </Campo>

            {esOtro && (
                <div className="grid gap-3 rounded-md border border-dashed p-3 sm:grid-cols-[1fr_auto]">
                    <Campo label="Nombre del nuevo acceso *">
                        <Input
                            value={data.sistema_nuevo}
                            onChange={(e) => setData('sistema_nuevo', e.target.value)}
                            maxLength={80}
                            placeholder="p. ej. VPN, CRM, Portal del proveedor"
                            autoFocus
                        />
                    </Campo>
                    <Campo label="Tipo">
                        <Select value={data.sistema_nuevo_tipo} onValueChange={(v) => setData('sistema_nuevo_tipo', v as TipoSistema)}>
                            <SelectTrigger className="sm:w-44">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="sistema">Sistema o plataforma</SelectItem>
                                <SelectItem value="unidad">Unidad con cámara</SelectItem>
                            </SelectContent>
                        </Select>
                    </Campo>
                    <p className="text-xs text-muted-foreground sm:col-span-2">Se agregará al catálogo para usarlo con otros colaboradores.</p>
                </div>
            )}

            {esUnidad ? (
                <div className="grid gap-4 sm:grid-cols-2">
                    <Campo label="Cámara de la unidad *" error={errors.equipo_id} className="sm:col-span-2">
                        <Select value={data.equipo_id} onValueChange={(v) => setData('equipo_id', v)}>
                            <SelectTrigger>
                                <SelectValue placeholder={camaras.length ? 'Elige la cámara' : 'No hay cámaras en el inventario'} />
                            </SelectTrigger>
                            <SelectContent>
                                {camaras.map((c) => (
                                    <SelectItem key={c.id} value={String(c.id)} disabled={camarasUsadas.has(c.id)}>
                                        <span className="font-mono">{c.etiqueta}</span>
                                        {c.numero_linea ? ` · ${formatoLinea(c.numero_linea)}` : ' · sin línea'}
                                        {c.compania ? ` (${c.compania})` : ''}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground">
                            Las cámaras se registran en Equipos con el tipo "Cámara vehicular", con su IMEI, línea y compañía.
                        </p>
                    </Campo>
                    <Campo label="Unidad" error={errors.referencia}>
                        <Input
                            value={data.referencia}
                            onChange={(e) => setData('referencia', e.target.value)}
                            maxLength={80}
                            placeholder="Número económico o placas"
                        />
                    </Campo>
                    <Campo label="Fecha de alta *" error={errors.fecha_alta}>
                        <Input type="date" value={data.fecha_alta} max={hoyISO()} onChange={(e) => setData('fecha_alta', e.target.value)} />
                    </Campo>
                </div>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                    <Campo label="Forma de acceso *" error={errors.forma_acceso}>
                        <Select value={data.forma_acceso} onValueChange={(v) => setData('forma_acceso', v as FormaAcceso)}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {Object.entries(FORMAS_ACCESO).map(([valor, nombre]) => (
                                    <SelectItem key={valor} value={valor}>
                                        {nombre}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </Campo>
                    <Campo label="Usuario, correo o identificador" error={errors.usuario}>
                        <Input
                            value={data.usuario}
                            onChange={(e) => setData('usuario', e.target.value)}
                            maxLength={120}
                            autoComplete="off"
                            placeholder="p. ej. maria.hernandez"
                        />
                    </Campo>
                    <Campo label="Rol o permiso" error={errors.rol}>
                        <Input value={data.rol} onChange={(e) => setData('rol', e.target.value)} maxLength={60} placeholder="Administrador, técnico, consulta…" />
                    </Campo>
                    <Campo label="Fecha de alta *" error={errors.fecha_alta}>
                        <Input type="date" value={data.fecha_alta} max={hoyISO()} onChange={(e) => setData('fecha_alta', e.target.value)} />
                    </Campo>
                    {data.forma_acceso === 'usuario_contrasena' && (
                        <Campo label="¿Dónde quedó la contraseña?" error={errors.resguardo_contrasena} className="sm:col-span-2">
                            <Select
                                value={data.resguardo_contrasena}
                                onValueChange={(v) => setData('resguardo_contrasena', v as ResguardoContrasena)}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {Object.entries(RESGUARDOS)
                                        .filter(([valor]) => valor !== 'no_aplica')
                                        .map(([valor, nombre]) => (
                                            <SelectItem key={valor} value={valor}>
                                                {nombre}
                                            </SelectItem>
                                        ))}
                                </SelectContent>
                            </Select>
                        </Campo>
                    )}
                </div>
            )}

            <Campo label="Notas" error={errors.notas}>
                <textarea
                    value={data.notas}
                    onChange={(e) => setData('notas', e.target.value)}
                    maxLength={1000}
                    rows={2}
                    className={textareaClass}
                    placeholder={esUnidad ? 'Turno, ruta, uso compartido…' : 'Grupo, licencia, observaciones…'}
                />
            </Campo>

            {!esUnidad && (
                <p className="flex gap-2 rounded-md bg-amber-500/5 p-3 text-xs text-amber-700 ring-1 ring-amber-500/20 ring-inset dark:text-amber-400">
                    <ShieldAlert className="size-4 shrink-0" />
                    No escribas contraseñas en ningún campo. Solo se registra el usuario y dónde quedó la contraseña.
                </p>
            )}

            <DialogFooter>
                <DialogClose asChild>
                    <Button type="button" variant="outline">
                        Cancelar
                    </Button>
                </DialogClose>
                <Button type="submit" disabled={processing || !data.sistema_acceso_id}>
                    {processing && <Spinner />}
                    {acceso ? 'Guardar cambios' : 'Agregar acceso'}
                </Button>
            </DialogFooter>
        </form>
    );
}

/** Revoca un acceso; queda en el historial del colaborador. */
export function RevocarAccesoDialog({ acceso, alCerrar }: { acceso: Acceso | null; alCerrar: () => void }) {
    return (
        <Dialog open={acceso !== null} onOpenChange={(v) => !v && alCerrar()}>
            <DialogContent className="sm:max-w-md">
                {acceso && (
                    <Form
                        key={acceso.id}
                        action={`/activos-ti/accesos/${acceso.id}/revocar?_method=PATCH`}
                        method="post"
                        options={{ preserveScroll: true }}
                        onSuccess={alCerrar}
                        className="space-y-5"
                    >
                        {({ processing, errors }) => (
                            <>
                                <DialogHeader>
                                    <DialogTitle>Revocar acceso</DialogTitle>
                                    <DialogDescription>
                                        {acceso.sistema.nombre}
                                        {acceso.usuario ? ` · ${acceso.usuario}` : ''}
                                        {acceso.equipo ? ` · ${acceso.equipo.etiqueta}` : ''} · alta {formatoFecha(acceso.fecha_alta)}. Recuerda
                                        desactivarlo también en la plataforma.
                                    </DialogDescription>
                                </DialogHeader>
                                <div className="grid gap-4 sm:grid-cols-[auto_1fr]">
                                    <Campo label="Fecha *" error={errors.fecha_revocacion}>
                                        <Input name="fecha_revocacion" type="date" defaultValue={hoyISO()} min={acceso.fecha_alta} max={hoyISO()} />
                                    </Campo>
                                    <Campo label="Motivo *" error={errors.motivo_revocacion}>
                                        <Input name="motivo_revocacion" maxLength={255} placeholder="Cambio de puesto, ya no lo usa, baja…" />
                                    </Campo>
                                </div>
                                <DialogFooter>
                                    <DialogClose asChild>
                                        <Button type="button" variant="outline">
                                            Volver
                                        </Button>
                                    </DialogClose>
                                    <Button type="submit" variant="destructive" disabled={processing}>
                                        {processing && <Spinner />}
                                        Revocar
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

function Campo({ label, error, className, children }: { label: string; error?: string; className?: string; children: ReactNode }) {
    return (
        <div className={cn('grid content-start gap-1.5', className)}>
            <Label className="text-xs">{label}</Label>
            {children}
            <InputError message={error} />
        </div>
    );
}
