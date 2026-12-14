import { Head, Link } from '@inertiajs/react';
import { AlertTriangle, ArrowLeftRight, CheckCircle2, ChevronDown, FileSignature, FileText, PackageCheck, Pencil, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EditarAsignacionDialog, NuevaAsignacionDialog } from '@/components/activos-ti/asignacion-formulario-dialog';
import CerrarAsignacionDialog from '@/components/activos-ti/cerrar-asignacion-dialog';
import CoberturaSheet from '@/components/activos-ti/cobertura-sheet';
import { iconoEquipo } from '@/components/activos-ti/icono-equipo';
import PageHeader from '@/components/sgd/page-header';
import StatCard from '@/components/sgd/stat-card';
import { claseTono } from '@/components/sgd/tono';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatoFecha } from '@/lib/formato';
import { cn } from '@/lib/utils';
import type { AsignacionFila, CatalogosAsignaciones } from '@/types/asignaciones';

const VIGENTES = 'vigentes';

export default function Asignaciones({
    asignaciones,
    catalogos,
}: {
    asignaciones: AsignacionFila[];
    catalogos: CatalogosAsignaciones;
}) {
    const [busqueda, setBusqueda] = useState('');
    const [estatus, setEstatus] = useState(VIGENTES);
    const [tipo, setTipo] = useState('todos');
    const [empresa, setEmpresa] = useState('todas');
    const [soloCruzado, setSoloCruzado] = useState(false);
    const [editando, setEditando] = useState<AsignacionFila | null>(null);
    const [cerrando, setCerrando] = useState<AsignacionFila | null>(null);

    const filtradas = useMemo(() => {
        const termino = busqueda.trim().toLowerCase();

        return asignaciones.filter((a) => {
            const texto = [a.folio, a.empleado.nombre, a.empleado.clave, a.equipo.etiqueta, a.equipo.descripcion, a.equipo.numero_serie]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();
            const coincideEstatus =
                estatus === 'todas' || (estatus === VIGENTES ? a.estatus.es_vigente : a.estatus.clave === estatus);

            return (
                (termino === '' || texto.includes(termino)) &&
                coincideEstatus &&
                (tipo === 'todos' || String(a.equipo.tipo.id) === tipo) &&
                (empresa === 'todas' || String(a.empresa_uso.id) === empresa) &&
                (!soloCruzado || a.uso_cruzado)
            );
        });
    }, [asignaciones, busqueda, estatus, tipo, empresa, soloCruzado]);

    const vigentes = asignaciones.filter((a) => a.estatus.es_vigente);
    const cruzadas = vigentes.filter((a) => a.uso_cruzado).length;
    const sinResponsiva = vigentes.filter((a) => !a.fecha_firma_responsiva).length;
    const porConfirmar = vigentes.filter((a) => a.fecha_entrega_por_confirmar).length;

    return (
        <>
            <Head title="Asignación de equipos" />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Asignación de equipos de cómputo"
                    description="Entrega equipos a los colaboradores, controla responsivas y registra devoluciones, reemplazos, daños y extravíos."
                    actions={
                        <>
                            <CoberturaSheet asignaciones={asignaciones} catalogos={catalogos} />
                            <NuevaAsignacionDialog catalogos={catalogos} />
                        </>
                    }
                />

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard title="Asignaciones vigentes" value={vigentes.length} hint={`${asignaciones.length} registradas en total`} icon={CheckCircle2} tone="success" />
                    <StatCard title="Uso cruzado" value={cruzadas} hint="Equipo de otra empresa" icon={ArrowLeftRight} tone="info" />
                    <StatCard title="Responsivas sin firmar" value={sinResponsiva} hint="De asignaciones vigentes" icon={FileSignature} tone="warning" />
                    <StatCard
                        title="Equipos disponibles"
                        value={catalogos.equipos_disponibles.length}
                        hint="Listos para asignar"
                        icon={PackageCheck}
                    />
                </div>

                {porConfirmar > 0 && (
                    <p className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-4 py-2 text-sm text-amber-700 dark:text-amber-400">
                        <AlertTriangle className="size-4 shrink-0" />
                        {porConfirmar} {porConfirmar === 1 ? 'asignación tiene' : 'asignaciones tienen'} la fecha de entrega por confirmar.
                        Corrígela con «Editar».
                    </p>
                )}

                <Card className="gap-0 py-0">
                    <div className="flex flex-col gap-3 border-b p-4 xl:flex-row xl:items-center">
                        <div className="relative flex-1">
                            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={busqueda}
                                onChange={(e) => setBusqueda(e.target.value)}
                                placeholder="Buscar por folio, colaborador, clave, etiqueta o serie"
                                className="pl-9"
                            />
                        </div>
                        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                            <Select value={estatus} onValueChange={setEstatus}>
                                <SelectTrigger className="w-full sm:w-40">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value={VIGENTES}>Vigentes</SelectItem>
                                    <SelectItem value="todas">Todas</SelectItem>
                                    {catalogos.estatus.map((s) => (
                                        <SelectItem key={s.clave} value={s.clave}>
                                            {s.nombre}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Select value={tipo} onValueChange={setTipo}>
                                <SelectTrigger className="w-full sm:w-44">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="todos">Todos los tipos</SelectItem>
                                    {catalogos.tipos.map((t) => {
                                        const Icono = iconoEquipo(t.icono);

                                        return (
                                            <SelectItem key={t.id} value={String(t.id)}>
                                                <Icono />
                                                {t.nombre}
                                            </SelectItem>
                                        );
                                    })}
                                </SelectContent>
                            </Select>
                            <Select value={empresa} onValueChange={setEmpresa}>
                                <SelectTrigger className="w-full sm:w-48">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="todas">Toda empresa de uso</SelectItem>
                                    {catalogos.empresas.map((e) => (
                                        <SelectItem key={e.id} value={String(e.id)}>
                                            Uso: {e.nombre}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Button
                                type="button"
                                variant={soloCruzado ? 'default' : 'outline'}
                                aria-pressed={soloCruzado}
                                onClick={() => setSoloCruzado((v) => !v)}
                            >
                                <ArrowLeftRight />
                                Uso cruzado
                            </Button>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground uppercase">
                                    <th className="px-4 py-3 font-medium">Folio</th>
                                    <th className="px-4 py-3 font-medium">Colaborador</th>
                                    <th className="px-4 py-3 font-medium">Equipo</th>
                                    <th className="hidden px-4 py-3 font-medium md:table-cell">Entrega</th>
                                    <th className="hidden px-4 py-3 font-medium lg:table-cell">Responsiva</th>
                                    <th className="px-4 py-3 font-medium">Estatus</th>
                                    <th className="px-4 py-3 text-right font-medium">Acción</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtradas.map((a) => (
                                    <Fila key={a.id} asignacion={a} onEditar={() => setEditando(a)} onCerrar={() => setCerrando(a)} />
                                ))}
                                {filtradas.length === 0 && (
                                    <tr>
                                        <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
                                            {asignaciones.length === 0
                                                ? 'Aún no hay asignaciones. Usa «Nueva asignación» o ejecuta el AsignacionesSeeder.'
                                                : 'No hay asignaciones que coincidan con los filtros.'}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 text-xs text-muted-foreground">
                        <span>
                            Mostrando {filtradas.length} de {asignaciones.length} asignaciones
                        </span>
                        <span className="flex gap-4">
                            <Link href="/capital-humano/empleados" className="underline-offset-4 hover:underline">
                                Empleados →
                            </Link>
                            <Link href="/activos-ti/equipos" className="underline-offset-4 hover:underline">
                                Inventario →
                            </Link>
                        </span>
                    </div>
                </Card>
            </div>

            <EditarAsignacionDialog asignacion={editando} catalogos={catalogos} alCerrar={() => setEditando(null)} />
            <CerrarAsignacionDialog asignacion={cerrando} catalogos={catalogos} alCerrar={() => setCerrando(null)} />
        </>
    );
}

function Fila({ asignacion: a, onEditar, onCerrar }: { asignacion: AsignacionFila; onEditar: () => void; onCerrar: () => void }) {
    const Icono = iconoEquipo(a.equipo.tipo.icono);
    const claseEstatus = cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset',
        claseTono(a.estatus.color),
    );

    return (
        <tr className={cn('border-b last:border-0 hover:bg-muted/30', !a.estatus.es_vigente && 'text-muted-foreground')}>
            <td className="px-4 py-3 whitespace-nowrap">
                <p className="font-mono text-xs">{a.folio}</p>
                {a.comodato && (
                    <Link
                        href={`/activos-ti/comodatos?buscar=${encodeURIComponent(a.comodato.folio)}`}
                        className={cn(
                            'mt-1 inline-flex rounded px-1.5 font-mono text-[11px] ring-1 ring-inset hover:underline',
                            claseTono(a.comodato.estatus === 'firmado' ? 'success' : 'warning'),
                        )}
                        title={a.comodato.estatus === 'firmado' ? 'Comodato firmado' : 'Comodato pendiente de firma'}
                    >
                        {a.comodato.folio}
                    </Link>
                )}
            </td>
            <td className="px-4 py-3">
                <p className="font-medium text-foreground">{a.empleado.nombre}</p>
                <p className="text-xs text-muted-foreground">
                    <span className="font-mono">{a.empleado.clave}</span> · {a.empresa_uso.nombre}
                    {!a.empleado.activo && <span className="ml-1 text-red-600 dark:text-red-400">(baja)</span>}
                </p>
            </td>
            <td className="px-4 py-3">
                <div className="flex items-start gap-2">
                    <Icono className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0">
                        <p>
                            <span className="font-mono text-xs">{a.equipo.etiqueta}</span> {a.equipo.descripcion}
                        </p>
                        <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                            <span>Propietaria: {a.equipo.empresa.nombre}</span>
                            {a.uso_cruzado && (
                                <span className="rounded bg-sky-500/10 px-1.5 text-sky-700 dark:text-sky-400">Uso cruzado</span>
                            )}
                        </p>
                        {a.accesorios.length > 0 && <p className="truncate text-xs text-muted-foreground">+ {a.accesorios.join(', ')}</p>}
                    </div>
                </div>
            </td>
            <td className="hidden px-4 py-3 whitespace-nowrap tabular-nums md:table-cell">
                {formatoFecha(a.fecha_entrega)}
                {a.fecha_entrega_por_confirmar && (
                    <span className="mt-0.5 block text-xs text-amber-600 dark:text-amber-400">Por confirmar</span>
                )}
                {a.fecha_fin && <span className="mt-0.5 block text-xs text-muted-foreground">Cierre: {formatoFecha(a.fecha_fin)}</span>}
            </td>
            <td className="hidden px-4 py-3 whitespace-nowrap lg:table-cell">
                {a.fecha_firma_responsiva ? (
                    <span className="text-xs text-muted-foreground">Firmada {formatoFecha(a.fecha_firma_responsiva)}</span>
                ) : a.estatus.es_vigente ? (
                    <span className="text-xs font-medium text-amber-600 dark:text-amber-400">Pendiente</span>
                ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                )}
            </td>
            <td className="px-4 py-3">
                {a.estatus.es_vigente ? (
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <button
                                type="button"
                                onClick={onCerrar}
                                className={cn(
                                    claseEstatus,
                                    'transition hover:brightness-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                                )}
                            >
                                {a.estatus.nombre}
                                <ChevronDown className="size-3" />
                            </button>
                        </TooltipTrigger>
                        <TooltipContent>Clic para registrar devolución, reemplazo, daño o extravío</TooltipContent>
                    </Tooltip>
                ) : (
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <span className={claseEstatus} tabIndex={0}>
                                {a.estatus.nombre}
                            </span>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-64">
                            {a.fecha_fin ? `${formatoFecha(a.fecha_fin)}` : 'Cerrada'}
                            {a.motivo_fin ? ` · ${a.motivo_fin}` : ''}
                        </TooltipContent>
                    </Tooltip>
                )}
            </td>
            <td className="px-4 py-3 text-right">
                <div className="flex justify-end gap-2">
                    {a.estatus.es_vigente && !a.comodato && (
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button variant="outline" size="sm" asChild>
                                    <Link href={`/activos-ti/comodatos?asignacion=${encodeURIComponent(a.folio)}`}>
                                        <FileText />
                                        <span className="sr-only">Comodato</span>
                                    </Link>
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>Generar comodato</TooltipContent>
                        </Tooltip>
                    )}
                    <Button variant="outline" size="sm" onClick={onEditar}>
                        <Pencil />
                        Editar
                    </Button>
                </div>
            </td>
        </tr>
    );
}

Asignaciones.layout = {
    breadcrumbs: [
        { title: 'Activos de TI', href: '/activos-ti/equipos' },
        { title: 'Asignaciones', href: '/activos-ti/asignaciones' },
    ],
};
