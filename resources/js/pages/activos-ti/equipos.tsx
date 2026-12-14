import { Head, Link } from '@inertiajs/react';
import {
    AlertTriangle,
    Boxes,
    CheckCircle2,
    ChevronDown,
    LayoutGrid,
    List,
    MessageSquareText,
    PackageCheck,
    Pencil,
    Search,
    Wrench,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import CambiarEstadoEquipoDialog from '@/components/activos-ti/cambiar-estado-equipo-dialog';
import { EditarEquipoDialog, RegistrarEquipoDialog } from '@/components/activos-ti/equipo-formulario-dialog';
import EstadisticasEquiposSheet from '@/components/activos-ti/estadisticas-equipos-sheet';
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
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { aFecha, formatoFecha } from '@/lib/formato';
import { cn } from '@/lib/utils';
import type { CatalogosEquipos, EquipoFila } from '@/types/equipos';

const DIA = 24 * 60 * 60 * 1000;

function diasParaVencer(fecha: string | null): number | null {
    return fecha ? Math.ceil((aFecha(fecha).getTime() - Date.now()) / DIA) : null;
}

export default function Equipos({
    equipos,
    catalogos,
}: {
    equipos: EquipoFila[];
    catalogos: CatalogosEquipos;
}) {
    const [vista, setVista] = useState<'lista' | 'tarjetas'>('lista');
    const [busqueda, setBusqueda] = useState('');
    const [tipo, setTipo] = useState('todos');
    const [empresa, setEmpresa] = useState('todas');
    const [estado, setEstado] = useState('todos');
    const [editando, setEditando] = useState<string | null>(null);
    const [cambiandoEstado, setCambiandoEstado] = useState<EquipoFila | null>(null);

    const filtrados = useMemo(() => {
        const termino = busqueda.trim().toLowerCase();

        return equipos.filter((e) => {
            const texto = [e.etiqueta, e.marca, e.modelo, e.numero_parte, e.numero_serie, e.imei_1, e.numero_linea, e.observaciones, e.asignado_a?.nombre, e.asignado_a?.clave]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();

            return (
                (termino === '' || texto.includes(termino)) &&
                (tipo === 'todos' || String(e.tipo.id) === tipo) &&
                (empresa === 'todas' || String(e.empresa.id) === empresa) &&
                (estado === 'todos' || e.estado.clave === estado)
            );
        });
    }, [equipos, busqueda, tipo, empresa, estado]);

    const inventario = equipos.filter((e) => e.estado.cuenta_en_inventario);
    const contarEstado = (clave: string) => equipos.filter((e) => e.estado.clave === clave).length;
    const atencion = contarEstado('en_reparacion') + contarEstado('danado');
    const garantiasPorVencer = inventario.filter((e) => {
        const dias = diasParaVencer(e.garantia_hasta);

        return dias !== null && dias <= 90;
    }).length;

    const acciones = {
        editar: (e: EquipoFila) => setEditando(e.etiqueta),
        cambiarEstado: (e: EquipoFila) => setCambiandoEstado(e),
    };

    return (
        <>
            <Head title="Inventario de equipos" />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Inventario de equipos"
                    description="Computadoras, laptops, celulares y demás activos de TI: alta, características, garantía y estado."
                    actions={
                        <>
                            <EstadisticasEquiposSheet equipos={equipos} catalogos={catalogos} />
                            <RegistrarEquipoDialog catalogos={catalogos} />
                        </>
                    }
                />

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard title="En inventario" value={inventario.length} hint={`${equipos.length} registrados en total`} icon={Boxes} />
                    <StatCard title="Disponibles" value={contarEstado('disponible')} hint="Listos para asignar" icon={PackageCheck} tone="success" />
                    <StatCard title="En uso" value={contarEstado('en_uso')} hint="Con asignación vigente" icon={CheckCircle2} tone="info" />
                    <StatCard title="Requieren atención" value={atencion} hint="En reparación o dañados" icon={Wrench} tone="warning" />
                </div>

                {garantiasPorVencer > 0 && (
                    <p className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-4 py-2 text-sm text-amber-700 dark:text-amber-400">
                        <AlertTriangle className="size-4 shrink-0" />
                        {garantiasPorVencer} {garantiasPorVencer === 1 ? 'garantía vence' : 'garantías vencen'} en los próximos 90 días.
                        Consulta el detalle en Estadísticas.
                    </p>
                )}

                <Card className="gap-0 py-0">
                    <div className="flex flex-col gap-3 border-b p-4 xl:flex-row xl:items-center">
                        <div className="relative flex-1">
                            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={busqueda}
                                onChange={(e) => setBusqueda(e.target.value)}
                                placeholder="Buscar por etiqueta, marca, modelo, serie, IMEI, línea o responsable"
                                className="pl-9"
                            />
                        </div>
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                            <Select value={tipo} onValueChange={setTipo}>
                                <SelectTrigger className="w-full sm:w-48">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="todos">Todos los tipos</SelectItem>
                                    {catalogos.tipos.map((t) => {
                                        const Icono = iconoEquipo(t.icono);
                                        const total = equipos.filter((e) => e.tipo.id === t.id).length;

                                        return (
                                            <SelectItem key={t.id} value={String(t.id)}>
                                                <Icono />
                                                {t.nombre}
                                                <span className="text-muted-foreground tabular-nums">({total})</span>
                                            </SelectItem>
                                        );
                                    })}
                                </SelectContent>
                            </Select>
                            <Select value={empresa} onValueChange={setEmpresa}>
                                <SelectTrigger className="w-full sm:w-44">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="todas">Todas las empresas</SelectItem>
                                    {catalogos.empresas.map((e) => (
                                        <SelectItem key={e.id} value={String(e.id)}>
                                            {e.nombre}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Select value={estado} onValueChange={setEstado}>
                                <SelectTrigger className="w-full sm:w-44">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="todos">Todos los estados</SelectItem>
                                    {catalogos.estados.map((s) => (
                                        <SelectItem key={s.clave} value={s.clave}>
                                            {s.nombre}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <ToggleGroup
                                type="single"
                                variant="outline"
                                value={vista}
                                onValueChange={(v) => v && setVista(v as 'lista' | 'tarjetas')}
                            >
                                <ToggleGroupItem value="lista" aria-label="Vista de lista">
                                    <List />
                                </ToggleGroupItem>
                                <ToggleGroupItem value="tarjetas" aria-label="Vista de tarjetas">
                                    <LayoutGrid />
                                </ToggleGroupItem>
                            </ToggleGroup>
                        </div>
                    </div>

                    {filtrados.length === 0 ? (
                        <div className="p-12 text-center text-sm text-muted-foreground">
                            {equipos.length === 0
                                ? 'Aún no hay equipos registrados. Usa «Registrar equipo» o ejecuta el EquiposSeeder.'
                                : 'No hay equipos que coincidan con los filtros.'}
                        </div>
                    ) : vista === 'lista' ? (
                        <TablaEquipos equipos={filtrados} {...acciones} />
                    ) : (
                        <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
                            {filtrados.map((e) => (
                                <TarjetaEquipo key={e.id} equipo={e} {...acciones} />
                            ))}
                        </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 text-xs text-muted-foreground">
                        <span>
                            Mostrando {filtrados.length} de {equipos.length} equipos
                        </span>
                        <Link href="/activos-ti/asignaciones" className="underline-offset-4 hover:underline">
                            Ir a asignaciones →
                        </Link>
                    </div>
                </Card>
            </div>

            <EditarEquipoDialog etiqueta={editando} catalogos={catalogos} alCerrar={() => setEditando(null)} />
            <CambiarEstadoEquipoDialog equipo={cambiandoEstado} catalogos={catalogos} alCerrar={() => setCambiandoEstado(null)} />
        </>
    );
}

type Acciones = {
    editar: (equipo: EquipoFila) => void;
    cambiarEstado: (equipo: EquipoFila) => void;
};

function TablaEquipos({ equipos, editar, cambiarEstado }: { equipos: EquipoFila[] } & Acciones) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead>
                    <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground uppercase">
                        <th className="px-4 py-3 font-medium">Equipo</th>
                        <th className="hidden px-4 py-3 font-medium md:table-cell">Serie / IMEI / Línea</th>
                        <th className="hidden px-4 py-3 font-medium lg:table-cell">Asignado a</th>
                        <th className="hidden px-4 py-3 font-medium lg:table-cell">Empresa</th>
                        <th className="hidden px-4 py-3 font-medium 2xl:table-cell">Registro</th>
                        <th className="hidden px-4 py-3 font-medium xl:table-cell">Garantía</th>
                        <th className="px-4 py-3 font-medium">Estado</th>
                        <th className="px-4 py-3 text-right font-medium">Acción</th>
                    </tr>
                </thead>
                <tbody>
                    {equipos.map((e) => {
                        const Icono = iconoEquipo(e.tipo.icono);
                        const dias = diasParaVencer(e.garantia_hasta);

                        return (
                            <tr
                                key={e.id}
                                className={cn('border-b last:border-0 hover:bg-muted/30', !e.estado.cuenta_en_inventario && 'opacity-60')}
                            >
                                <td className="px-4 py-3">
                                    <div className="flex items-center gap-3">
                                        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                                            <Icono className="size-4" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="flex items-center gap-1.5 truncate font-medium">
                                                {e.marca} {e.modelo}
                                                {e.observaciones && <Observaciones texto={e.observaciones} />}
                                            </p>
                                            <p className="truncate text-xs text-muted-foreground">
                                                <span className="font-mono">{e.etiqueta}</span> · {e.tipo.nombre}
                                                {e.especificaciones && ` · ${e.especificaciones}`}
                                            </p>
                                        </div>
                                    </div>
                                </td>
                                <td className="hidden px-4 py-3 font-mono text-xs text-muted-foreground md:table-cell">
                                    <Identificadores equipo={e} />
                                </td>
                                <td className="hidden px-4 py-3 lg:table-cell">
                                    {e.asignado_a ? (
                                        <div className="min-w-0">
                                            <p className="truncate">{e.asignado_a.nombre}</p>
                                            <p className="truncate text-xs text-muted-foreground">
                                                <span className="font-mono">{e.asignado_a.folio}</span> · desde {formatoFecha(e.asignado_a.desde)}
                                            </p>
                                        </div>
                                    ) : (
                                        <span className="text-xs text-muted-foreground">—</span>
                                    )}
                                </td>
                                <td className="hidden px-4 py-3 whitespace-nowrap text-muted-foreground lg:table-cell">{e.empresa.nombre}</td>
                                <td className="hidden px-4 py-3 whitespace-nowrap text-muted-foreground tabular-nums 2xl:table-cell">
                                    {formatoFecha(e.fecha_registro)}
                                </td>
                                <td
                                    className={cn(
                                        'hidden px-4 py-3 whitespace-nowrap tabular-nums xl:table-cell',
                                        dias !== null && dias <= 90 ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground',
                                    )}
                                >
                                    {formatoFecha(e.garantia_hasta)}
                                </td>
                                <td className="px-4 py-3">
                                    <BotonEstado equipo={e} onClick={() => cambiarEstado(e)} />
                                </td>
                                <td className="px-4 py-3 text-right">
                                    <Button variant="outline" size="sm" onClick={() => editar(e)}>
                                        <Pencil />
                                        Editar
                                    </Button>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

function TarjetaEquipo({ equipo: e, editar, cambiarEstado }: { equipo: EquipoFila } & Acciones) {
    const Icono = iconoEquipo(e.tipo.icono);

    return (
        <div className={cn('flex flex-col gap-3 rounded-xl border p-4', !e.estado.cuenta_en_inventario && 'opacity-60')}>
            <div className="flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                    <Icono className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 truncate font-medium">
                        {e.marca} {e.modelo}
                        {e.observaciones && <Observaciones texto={e.observaciones} />}
                    </p>
                    <p className="font-mono text-xs text-muted-foreground">{e.etiqueta}</p>
                </div>
                <BotonEstado equipo={e} onClick={() => cambiarEstado(e)} />
            </div>
            {e.especificaciones && <p className="text-xs text-muted-foreground">{e.especificaciones}</p>}
            <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-muted/50 p-2">
                    <p className="text-muted-foreground">Serie / IMEI</p>
                    <p className="truncate font-mono">{e.numero_serie ?? e.imei_1 ?? '—'}</p>
                </div>
                <div className="rounded-lg bg-muted/50 p-2">
                    <p className="text-muted-foreground">Garantía</p>
                    <p>{formatoFecha(e.garantia_hasta)}</p>
                </div>
            </div>
            <div className="mt-auto flex items-center justify-between gap-2 border-t pt-3">
                <span className="truncate text-xs text-muted-foreground">
                    {e.asignado_a ? `Asignado a ${e.asignado_a.nombre}` : e.empresa.nombre}
                </span>
                <Button variant="outline" size="sm" onClick={() => editar(e)}>
                    <Pencil />
                    Editar
                </Button>
            </div>
        </div>
    );
}

function BotonEstado({ equipo, onClick }: { equipo: EquipoFila; onClick: () => void }) {
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <button
                    type="button"
                    onClick={onClick}
                    className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset transition hover:brightness-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                        claseTono(equipo.estado.color),
                    )}
                >
                    {equipo.estado.nombre}
                    <ChevronDown className="size-3" />
                </button>
            </TooltipTrigger>
            <TooltipContent>Clic para cambiar el estado</TooltipContent>
        </Tooltip>
    );
}

function Identificadores({ equipo: e }: { equipo: EquipoFila }) {
    const datos = [
        e.numero_serie && `S/N ${e.numero_serie}`,
        e.imei_1 && `IMEI ${e.imei_1}`,
        e.numero_linea && `Tel. ${e.numero_linea}`,
    ].filter(Boolean);

    if (datos.length === 0) {
        return <span className="font-sans text-amber-600 dark:text-amber-400">Sin capturar</span>;
    }

    return (
        <div className="max-w-56 space-y-0.5">
            {datos.map((d) => (
                <p key={d as string} className="truncate">
                    {d}
                </p>
            ))}
        </div>
    );
}

function Observaciones({ texto }: { texto: string }) {
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <MessageSquareText className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400" aria-label="Tiene observaciones" />
            </TooltipTrigger>
            <TooltipContent className="max-w-64">{texto}</TooltipContent>
        </Tooltip>
    );
}

Equipos.layout = {
    breadcrumbs: [
        { title: 'Activos de TI', href: '/activos-ti/equipos' },
        { title: 'Inventario de equipos', href: '/activos-ti/equipos' },
    ],
};
