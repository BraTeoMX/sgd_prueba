import { Head, Link } from '@inertiajs/react';
import { Ban, Cctv, Download, KeyRound, Minus, Pencil, Phone, Plus, Search, UserX, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import type { ReactNode } from 'react';
import { AccesoDialog, RevocarAccesoDialog } from '@/components/activos-ti/acceso-dialogs';
import { iconoEquipo } from '@/components/activos-ti/icono-equipo';
import PageHeader from '@/components/sgd/page-header';
import StatCard from '@/components/sgd/stat-card';
import { claseTono } from '@/components/sgd/tono';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Spinner } from '@/components/ui/spinner';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { exportarRecursos } from '@/lib/exportar-recursos';
import { formatoFecha } from '@/lib/formato';
import { cn } from '@/lib/utils';
import { FORMAS_ACCESO, RESGUARDOS, formatoLinea, lineasDe } from '@/types/recursos';
import type { Acceso, CamaraUnidad, Colaborador, SistemaAcceso } from '@/types/recursos';

export default function Recursos({
    colaboradores,
    sistemas,
    camaras,
    empresas,
}: {
    colaboradores: Colaborador[];
    sistemas: SistemaAcceso[];
    camaras: CamaraUnidad[];
    empresas: { id: number; nombre: string }[];
}) {
    const [busqueda, setBusqueda] = useState('');
    const [empresa, setEmpresa] = useState('todas');
    const [filtro, setFiltro] = useState('todos');
    const [fichaId, setFichaId] = useState<number | null>(null);
    const [exportando, setExportando] = useState(false);

    const columnas = sistemas.filter((s) => s.tipo === 'sistema');
    const tieneUnidades = sistemas.some((s) => s.tipo === 'unidad') || colaboradores.some((c) => c.accesos.some((a) => a.sistema.tipo === 'unidad'));

    const activosDe = (c: Colaborador) => c.accesos.filter((a) => a.estatus === 'activo');

    const filtrados = useMemo(() => {
        const t = busqueda.trim().toLowerCase();
        const digitos = t.replace(/\D/g, '');

        return colaboradores.filter((c) => {
            if (empresa !== 'todas' && String(c.empresa?.id) !== empresa) {
                return false;
            }

            const activos = activosDe(c);
            const [modo, id] = filtro.split(':');

            if (modo === 'con' && !activos.some((a) => String(a.sistema.id) === id)) {
                return false;
            }

            if (modo === 'sin' && activos.some((a) => String(a.sistema.id) === id)) {
                return false;
            }

            if (filtro === 'sin-linea' && !(c.requiere_celular && lineasDe(c).length === 0)) {
                return false;
            }

            if (filtro === 'sin-accesos' && activos.length > 0) {
                return false;
            }

            if (t === '') {
                return true;
            }

            const lineas = lineasDe(c).map((l) => l.numero);

            if (digitos.length >= 4 && lineas.some((n) => n.replace(/\D/g, '').includes(digitos))) {
                return true;
            }

            return [
                c.nombre,
                c.clave,
                c.puesto,
                c.correo_corporativo,
                ...c.equipos.map((e) => e.etiqueta),
                ...activos.flatMap((a) => [a.usuario, a.referencia, a.equipo?.etiqueta]),
            ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase()
                .includes(t);
        });
    }, [colaboradores, busqueda, empresa, filtro]);

    const conLinea = colaboradores.filter((c) => lineasDe(c).length > 0).length;
    const accesosActivos = colaboradores.reduce((n, c) => n + activosDe(c).length, 0);
    const sinAccesos = colaboradores.filter((c) => activosDe(c).length === 0).length;
    const ficha = colaboradores.find((c) => c.id === fichaId) ?? null;

    /** Exporta a Excel exactamente lo que se ve con los filtros actuales. */
    const exportar = async () => {
        const descripcion = [
            empresa === 'todas' ? 'Todas las empresas' : empresas.find((e) => String(e.id) === empresa)?.nombre,
            filtro === 'todos' ? null : etiquetaFiltro(filtro, sistemas),
            busqueda.trim() ? `búsqueda "${busqueda.trim()}"` : null,
        ]
            .filter(Boolean)
            .join(' · ');

        setExportando(true);

        try {
            await exportarRecursos(filtrados, sistemas, descripcion);
        } catch {
            toast.error('No se pudo generar el Excel. ¿Ya ejecutaste npm install?');
        } finally {
            setExportando(false);
        }
    };

    return (
        <>
            <Head title="Recursos por colaborador" />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Recursos por colaborador"
                    description="Equipo asignado, líneas de la empresa y accesos de cada colaborador activo. No se guardan contraseñas: solo el usuario y dónde quedó la contraseña."
                    actions={
                        <Button variant="outline" onClick={exportar} disabled={exportando || filtrados.length === 0}>
                            {exportando ? <Spinner /> : <Download />}
                            Exportar a Excel
                            {filtrados.length !== colaboradores.length && (
                                <span className="rounded-full bg-muted px-1.5 text-xs text-muted-foreground tabular-nums">{filtrados.length}</span>
                            )}
                        </Button>
                    }
                />

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard title="Colaboradores activos" value={colaboradores.length} icon={Users} />
                    <StatCard
                        title="Con línea de la empresa"
                        value={conLinea}
                        hint="Celular asignado o unidad con cámara"
                        icon={Phone}
                        tone="info"
                    />
                    <StatCard title="Accesos activos" value={accesosActivos} hint={`${sistemas.length} en el catálogo`} icon={KeyRound} tone="success" />
                    <StatCard title="Sin accesos registrados" value={sinAccesos} icon={UserX} tone={sinAccesos > 0 ? 'warning' : 'neutral'} />
                </div>

                <Card className="gap-0 py-0">
                    <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center">
                        <div className="relative flex-1">
                            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={busqueda}
                                onChange={(e) => setBusqueda(e.target.value)}
                                placeholder="Nombre, clave, usuario, etiqueta, unidad o número de línea"
                                className="pl-9"
                            />
                        </div>
                        <Select value={empresa} onValueChange={setEmpresa}>
                            <SelectTrigger className="w-full lg:w-44">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="todas">Todas las empresas</SelectItem>
                                {empresas.map((e) => (
                                    <SelectItem key={e.id} value={String(e.id)}>
                                        {e.nombre}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Select value={filtro} onValueChange={setFiltro}>
                            <SelectTrigger className="w-full lg:w-60">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="todos">Todos los colaboradores</SelectItem>
                                <SelectItem value="sin-accesos">Sin accesos registrados</SelectItem>
                                <SelectItem value="sin-linea">Requiere celular y no tiene línea</SelectItem>
                                <SelectSeparator />
                                <SelectGroup>
                                    <SelectLabel>Sin acceso a…</SelectLabel>
                                    {sistemas.map((s) => (
                                        <SelectItem key={`sin-${s.id}`} value={`sin:${s.id}`}>
                                            Sin {s.nombre}
                                        </SelectItem>
                                    ))}
                                </SelectGroup>
                                <SelectSeparator />
                                <SelectGroup>
                                    <SelectLabel>Con acceso a…</SelectLabel>
                                    {sistemas.map((s) => (
                                        <SelectItem key={`con-${s.id}`} value={`con:${s.id}`}>
                                            Con {s.nombre}
                                        </SelectItem>
                                    ))}
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground uppercase">
                                    <th className="px-4 py-3 font-medium">Colaborador</th>
                                    <th className="px-4 py-3 font-medium">Equipo</th>
                                    <th className="px-4 py-3 font-medium">Línea</th>
                                    {columnas.map((s) => (
                                        <th key={s.id} className="px-3 py-3 text-center font-medium normal-case">
                                            {s.nombre}
                                            <span className="block text-[11px] font-normal text-muted-foreground/80 tabular-nums">
                                                {filtrados.filter((c) => activosDe(c).some((a) => a.sistema.id === s.id)).length} de {filtrados.length}
                                            </span>
                                        </th>
                                    ))}
                                    {tieneUnidades && <th className="px-3 py-3 text-center font-medium normal-case">Unidad con cámara</th>}
                                    <th className="px-4 py-3" />
                                </tr>
                            </thead>
                            <tbody>
                                {filtrados.map((c) => {
                                    const activos = activosDe(c);
                                    const lineas = lineasDe(c);
                                    const unidades = activos.filter((a) => a.sistema.tipo === 'unidad');

                                    return (
                                        <tr key={c.id} className="cursor-pointer border-b last:border-0 hover:bg-muted/30" onClick={() => setFichaId(c.id)}>
                                            <td className="px-4 py-3">
                                                <p className="font-medium">{c.nombre}</p>
                                                <p className="text-xs text-muted-foreground">
                                                    <span className="font-mono">{c.clave}</span>
                                                    {c.puesto ? ` · ${c.puesto}` : ''}
                                                </p>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex max-w-80 flex-wrap gap-1">
                                                    {c.equipos.map((e) => {
                                                        const Icono = iconoEquipo(e.tipo.icono);

                                                        return (
                                                            <Tooltip key={e.etiqueta}>
                                                                <TooltipTrigger asChild>
                                                                    <span className="inline-flex max-w-44 items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-[11px]">
                                                                        <Icono className="size-3.5 shrink-0" />
                                                                        <span className="truncate">{e.descripcion || e.tipo.nombre}</span>
                                                                    </span>
                                                                </TooltipTrigger>
                                                                <TooltipContent>
                                                                    {e.tipo.nombre} · <span className="font-mono">{e.etiqueta}</span>
                                                                    {e.numero_serie ? ` · S/N ${e.numero_serie}` : ''} · {e.asignacion}
                                                                </TooltipContent>
                                                            </Tooltip>
                                                        );
                                                    })}
                                                    {c.equipos.length === 0 && <span className="text-xs text-muted-foreground">Sin equipo</span>}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 whitespace-nowrap">
                                                {lineas.map((l) => (
                                                    <p key={`${l.origen}-${l.numero}`} className="flex items-center gap-1 text-xs tabular-nums">
                                                        {l.origen === 'unidad' ? (
                                                            <Cctv className="size-3.5 text-muted-foreground" />
                                                        ) : (
                                                            <Phone className="size-3.5 text-muted-foreground" />
                                                        )}
                                                        {formatoLinea(l.numero)}
                                                    </p>
                                                ))}
                                                {lineas.length === 0 && (
                                                    <span className={cn('text-xs', c.requiere_celular ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground')}>
                                                        {c.requiere_celular ? 'Pendiente' : '—'}
                                                    </span>
                                                )}
                                            </td>
                                            {columnas.map((s) => {
                                                const a = activos.find((x) => x.sistema.id === s.id);

                                                return (
                                                    <td key={s.id} className="px-3 py-3 text-center">
                                                        {a ? (
                                                            <Tooltip>
                                                                <TooltipTrigger asChild>
                                                                    <span
                                                                        className={cn(
                                                                            'inline-block max-w-40 truncate rounded-md bg-emerald-500/10 px-1.5 py-0.5 align-middle text-[11px] text-emerald-700 dark:text-emerald-400',
                                                                            a.usuario && 'font-mono',
                                                                        )}
                                                                    >
                                                                        {a.usuario || FORMAS_ACCESO[a.forma_acceso]}
                                                                    </span>
                                                                </TooltipTrigger>
                                                                <TooltipContent>
                                                                    {a.usuario ? `${a.usuario} · ` : ''}
                                                                    {FORMAS_ACCESO[a.forma_acceso]}
                                                                    {a.rol ? ` · ${a.rol}` : ''}
                                                                    {a.resguardo_contrasena && a.resguardo_contrasena !== 'no_aplica'
                                                                        ? ` · contraseña ${RESGUARDOS[a.resguardo_contrasena].toLowerCase()}`
                                                                        : ''}
                                                                </TooltipContent>
                                                            </Tooltip>
                                                        ) : (
                                                            <Minus className="mx-auto size-3.5 text-muted-foreground/50" />
                                                        )}
                                                    </td>
                                                );
                                            })}
                                            {tieneUnidades && (
                                                <td className="px-3 py-3 text-center text-xs">
                                                    {unidades.length > 0 ? (
                                                        unidades.map((u) => (
                                                            <p key={u.id} className="whitespace-nowrap">
                                                                {u.referencia ? `Unidad ${u.referencia}` : u.equipo?.descripcion || u.equipo?.etiqueta}
                                                            </p>
                                                        ))
                                                    ) : (
                                                        <Minus className="mx-auto size-3.5 text-muted-foreground/50" />
                                                    )}
                                                </td>
                                            )}
                                            <td className="px-4 py-3 text-right">
                                                <Button variant="ghost" size="sm" onClick={() => setFichaId(c.id)}>
                                                    Ver ficha
                                                </Button>
                                            </td>
                                        </tr>
                                    );
                                })}
                                {filtrados.length === 0 && (
                                    <tr>
                                        <td colSpan={4 + columnas.length + (tieneUnidades ? 1 : 0)} className="px-4 py-12 text-center text-muted-foreground">
                                            No hay colaboradores que coincidan.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="border-t px-4 py-3 text-xs text-muted-foreground">
                        Mostrando {filtrados.length} de {colaboradores.length} colaboradores activos
                    </div>
                </Card>
            </div>

            <FichaColaborador colaborador={ficha} sistemas={sistemas} camaras={camaras} alCerrar={() => setFichaId(null)} />
        </>
    );
}

// ---------------------------------------------------------------------------
// Ficha del colaborador
// ---------------------------------------------------------------------------

function FichaColaborador({
    colaborador,
    sistemas,
    camaras,
    alCerrar,
}: {
    colaborador: Colaborador | null;
    sistemas: SistemaAcceso[];
    camaras: CamaraUnidad[];
    alCerrar: () => void;
}) {
    const [editando, setEditando] = useState<Acceso | 'nuevo' | null>(null);
    const [revocando, setRevocando] = useState<Acceso | null>(null);

    const c = colaborador;
    const activos = c?.accesos.filter((a) => a.estatus === 'activo') ?? [];
    const revocados = c?.accesos.filter((a) => a.estatus === 'revocado') ?? [];
    const lineas = c ? lineasDe(c) : [];

    return (
        <Sheet open={c !== null} onOpenChange={(v) => !v && alCerrar()}>
            <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-xl">
                {c && (
                    <>
                        <SheetHeader className="border-b">
                            <SheetTitle>{c.nombre}</SheetTitle>
                            <SheetDescription>
                                <span className="font-mono">{c.clave}</span>
                                {[c.puesto, c.area, c.empresa?.nombre].filter(Boolean).map((x) => ` · ${x}`)}
                                {c.correo_corporativo && <span className="block">{c.correo_corporativo}</span>}
                            </SheetDescription>
                        </SheetHeader>

                        <div className="space-y-6 p-4">
                            <Seccion titulo="Equipo asignado" extra={<Link href="/activos-ti/asignaciones" className="text-xs text-muted-foreground hover:underline">Ir a asignaciones</Link>}>
                                {c.equipos.length === 0 && <Vacio>Sin equipo asignado.</Vacio>}
                                {c.equipos.map((e) => {
                                    const Icono = iconoEquipo(e.tipo.icono);

                                    return (
                                        <div key={e.etiqueta} className="flex items-start gap-3 rounded-md border p-3">
                                            <Icono className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                                            <div className="min-w-0 flex-1 text-sm">
                                                <p>
                                                    <span className="font-mono font-medium">{e.etiqueta}</span> · {e.tipo.nombre} {e.descripcion}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    <span className="font-mono">{e.asignacion}</span> · entregado {formatoFecha(e.fecha_entrega)}
                                                </p>
                                            </div>
                                            {e.comodato ? (
                                                <Link
                                                    href={`/activos-ti/comodatos?buscar=${encodeURIComponent(e.comodato.folio)}`}
                                                    className={cn(
                                                        'rounded px-1.5 font-mono text-[11px] ring-1 ring-inset hover:underline',
                                                        claseTono(e.comodato.estatus === 'firmado' ? 'success' : 'warning'),
                                                    )}
                                                >
                                                    {e.comodato.folio}
                                                </Link>
                                            ) : (
                                                <span className="text-[11px] text-muted-foreground">Sin comodato</span>
                                            )}
                                        </div>
                                    );
                                })}
                            </Seccion>

                            <Seccion titulo="Líneas de la empresa">
                                {lineas.length === 0 && (
                                    <Vacio>{c.requiere_celular ? 'Requiere celular y no tiene línea asignada.' : 'Sin línea asignada.'}</Vacio>
                                )}
                                {lineas.map((l) => (
                                    <div key={`${l.origen}-${l.numero}`} className="flex items-center gap-3 rounded-md border p-3 text-sm">
                                        {l.origen === 'unidad' ? <Cctv className="size-4 text-muted-foreground" /> : <Phone className="size-4 text-muted-foreground" />}
                                        <span className="font-medium tabular-nums">{formatoLinea(l.numero)}</span>
                                        <span className="text-muted-foreground">{l.compania ?? ''}</span>
                                        <span className="ml-auto text-xs text-muted-foreground">
                                            <span className="font-mono">{l.etiqueta}</span> · {l.detalle}
                                        </span>
                                    </div>
                                ))}
                            </Seccion>

                            <Seccion
                                titulo={`Accesos activos (${activos.length})`}
                                extra={
                                    <Button size="sm" onClick={() => setEditando('nuevo')}>
                                        <Plus />
                                        Agregar acceso
                                    </Button>
                                }
                            >
                                {activos.length === 0 && <Vacio>Sin accesos registrados.</Vacio>}
                                {activos.map((a) => (
                                    <TarjetaAcceso key={a.id} acceso={a} onEditar={() => setEditando(a)} onRevocar={() => setRevocando(a)} />
                                ))}
                            </Seccion>

                            {revocados.length > 0 && (
                                <Seccion titulo={`Historial de accesos revocados (${revocados.length})`}>
                                    {revocados.map((a) => (
                                        <TarjetaAcceso key={a.id} acceso={a} />
                                    ))}
                                </Seccion>
                            )}
                        </div>

                        <AccesoDialog
                            abierto={editando !== null}
                            colaborador={c}
                            acceso={editando === 'nuevo' ? null : editando}
                            sistemas={sistemas}
                            camaras={camaras}
                            alCerrar={() => setEditando(null)}
                        />
                        <RevocarAccesoDialog acceso={revocando} alCerrar={() => setRevocando(null)} />
                    </>
                )}
            </SheetContent>
        </Sheet>
    );
}

function TarjetaAcceso({ acceso: a, onEditar, onRevocar }: { acceso: Acceso; onEditar?: () => void; onRevocar?: () => void }) {
    const revocado = a.estatus === 'revocado';
    const esUnidad = a.sistema.tipo === 'unidad';

    return (
        <div className={cn('rounded-md border p-3 text-sm', revocado && 'bg-muted/30 text-muted-foreground')}>
            <div className="flex items-start gap-2">
                {esUnidad ? <Cctv className="mt-0.5 size-4 shrink-0" /> : <KeyRound className="mt-0.5 size-4 shrink-0" />}
                <div className="min-w-0 flex-1">
                    <p className="font-medium">{a.sistema.nombre}</p>
                    {esUnidad ? (
                        <p className="text-xs">
                            {a.referencia ? `Unidad ${a.referencia} · ` : ''}
                            <span className="font-mono">{a.equipo?.etiqueta}</span>
                            {a.equipo?.numero_linea ? ` · línea ${formatoLinea(a.equipo.numero_linea)}` : ''}
                            {a.equipo?.compania ? ` (${a.equipo.compania})` : ''}
                        </p>
                    ) : (
                        <p className="text-xs">
                            {a.usuario && <span className="font-mono">{a.usuario} · </span>}
                            {FORMAS_ACCESO[a.forma_acceso]}
                            {a.rol ? ` · ${a.rol}` : ''}
                        </p>
                    )}
                    {!esUnidad && a.resguardo_contrasena && a.resguardo_contrasena !== 'no_aplica' && (
                        <p className="text-xs text-muted-foreground">Contraseña: {RESGUARDOS[a.resguardo_contrasena].toLowerCase()}</p>
                    )}
                    {a.notas && <p className="mt-1 text-xs whitespace-pre-line text-muted-foreground">{a.notas}</p>}
                    <p className="mt-1 text-[11px] text-muted-foreground">
                        Alta {formatoFecha(a.fecha_alta)}
                        {a.otorgado_por ? ` por ${a.otorgado_por}` : ''}
                        {revocado &&
                            ` · revocado ${a.fecha_revocacion ? formatoFecha(a.fecha_revocacion) : ''}${a.revocado_por ? ` por ${a.revocado_por}` : ''}${a.motivo_revocacion ? ` · ${a.motivo_revocacion}` : ''}`}
                    </p>
                </div>
                {!revocado && (
                    <div className="flex gap-1">
                        <Button variant="ghost" size="icon" className="size-7" onClick={onEditar}>
                            <Pencil className="size-3.5" />
                            <span className="sr-only">Editar</span>
                        </Button>
                        <Button variant="ghost" size="icon" className="size-7 text-red-600 hover:text-red-600" onClick={onRevocar}>
                            <Ban className="size-3.5" />
                            <span className="sr-only">Revocar</span>
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
}

function Seccion({ titulo, extra, children }: { titulo: string; extra?: ReactNode; children: ReactNode }) {
    return (
        <section className="space-y-2">
            <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">{titulo}</h3>
                {extra}
            </div>
            {children}
        </section>
    );
}

function Vacio({ children }: { children: ReactNode }) {
    return <p className="rounded-md border border-dashed p-3 text-center text-xs text-muted-foreground">{children}</p>;
}

Recursos.layout = {
    breadcrumbs: [
        { title: 'Activos de TI', href: '/activos-ti/equipos' },
        { title: 'Recursos por colaborador', href: '/activos-ti/recursos' },
    ],
};

function etiquetaFiltro(filtro: string, sistemas: SistemaAcceso[]): string {
    if (filtro === 'sin-accesos') {
        return 'Sin accesos registrados';
    }

    if (filtro === 'sin-linea') {
        return 'Requiere celular y no tiene línea';
    }

    const [modo, id] = filtro.split(':');
    const nombre = sistemas.find((s) => String(s.id) === id)?.nombre ?? '';

    return `${modo === 'sin' ? 'Sin' : 'Con'} ${nombre}`;
}
