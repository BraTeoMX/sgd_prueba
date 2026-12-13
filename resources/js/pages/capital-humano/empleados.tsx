import { Head } from '@inertiajs/react';
import { ChevronDown, Pencil, Search, Smartphone, UserCheck, UserMinus, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import CambiarEstatusDialog from '@/components/capital-humano/cambiar-estatus-dialog';
import { EditarEmpleadoDialog, NuevoEmpleadoDialog } from '@/components/capital-humano/empleado-formulario-dialog';
import EstadisticasSheet from '@/components/capital-humano/estadisticas-sheet';
import PageHeader from '@/components/sgd/page-header';
import StatCard from '@/components/sgd/stat-card';
import type { Tono } from '@/components/sgd/status-badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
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
import { formatoFecha, iniciales } from '@/lib/formato';
import { cn } from '@/lib/utils';
import type { CatalogosEmpleados, EmpleadoFila } from '@/types/empleados';

const TONOS: Record<Tono, string> = {
    neutral: 'bg-muted text-muted-foreground ring-border',
    success: 'bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:text-emerald-400',
    warning: 'bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-400',
    danger: 'bg-red-500/10 text-red-700 ring-red-500/20 dark:text-red-400',
    info: 'bg-sky-500/10 text-sky-700 ring-sky-500/20 dark:text-sky-400',
};

function claseTono(color: string): string {
    return color in TONOS ? TONOS[color as Tono] : TONOS.neutral;
}

export default function Empleados({
    empleados,
    catalogos,
}: {
    empleados: EmpleadoFila[];
    catalogos: CatalogosEmpleados;
}) {
    const [busqueda, setBusqueda] = useState('');
    const [empresa, setEmpresa] = useState('todas');
    const [area, setArea] = useState('todas');
    const [estatus, setEstatus] = useState('todos');
    const [editando, setEditando] = useState<string | null>(null);
    const [cambiandoEstatus, setCambiandoEstatus] = useState<EmpleadoFila | null>(null);

    const filtrados = useMemo(() => {
        const termino = busqueda.trim().toLowerCase();

        return empleados.filter((e) => {
            const texto = [e.nombre_completo, e.clave, e.puesto.nombre, e.correo_corporativo ?? '']
                .join(' ')
                .toLowerCase();

            return (
                (termino === '' || texto.includes(termino)) &&
                (empresa === 'todas' || String(e.empresa.id) === empresa) &&
                (area === 'todas' || String(e.area?.id) === area) &&
                (estatus === 'todos' || e.estatus.clave === estatus)
            );
        });
    }, [empleados, busqueda, empresa, area, estatus]);

    const activos = empleados.filter((e) => e.estatus.cuenta_como_activo);
    const requierenCelular = activos.filter((e) => e.requiere_celular).length;
    const porcentajeActivos = empleados.length === 0 ? 0 : Math.round((activos.length / empleados.length) * 100);

    return (
        <>
            <Head title="Empleados" />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Directorio de empleados"
                    description="Consulta la plantilla de 7m Telecom y GO Telecom, su puesto, área y situación laboral."
                    actions={
                        <>
                            <EstadisticasSheet empleados={empleados} catalogos={catalogos} />
                            <NuevoEmpleadoDialog catalogos={catalogos} />
                        </>
                    }
                />

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard title="Plantilla registrada" value={empleados.length} hint="Incluye bajas" icon={Users} />
                    <StatCard
                        title="Activos"
                        value={activos.length}
                        hint={`${porcentajeActivos}% de la plantilla`}
                        icon={UserCheck}
                        tone="success"
                    />
                    <StatCard
                        title="Bajas"
                        value={empleados.length - activos.length}
                        hint="Conservadas para el historial"
                        icon={UserMinus}
                        tone="danger"
                    />
                    <StatCard
                        title="Requieren celular"
                        value={requierenCelular}
                        hint={`De ${activos.length} empleados activos`}
                        icon={Smartphone}
                        tone="info"
                    />
                </div>

                <Card className="gap-0 py-0">
                    <div className="flex flex-col gap-3 border-b p-4 xl:flex-row xl:items-center">
                        <div className="relative flex-1">
                            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={busqueda}
                                onChange={(e) => setBusqueda(e.target.value)}
                                placeholder="Buscar por nombre, clave, puesto o correo"
                                className="pl-9"
                            />
                        </div>
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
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
                            <Select value={area} onValueChange={setArea}>
                                <SelectTrigger className="w-full sm:w-56">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="todas">Todas las áreas</SelectItem>
                                    {catalogos.areas.map((a) => (
                                        <SelectItem key={a.id} value={String(a.id)}>
                                            {a.nombre}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <ToggleGroup
                                type="single"
                                variant="outline"
                                value={estatus}
                                onValueChange={(v) => setEstatus(v || 'todos')}
                            >
                                <ToggleGroupItem value="todos" className="px-3">
                                    Todos
                                </ToggleGroupItem>
                                {catalogos.estatus.map((s) => (
                                    <ToggleGroupItem key={s.clave} value={s.clave} className="px-3">
                                        {s.nombre}
                                    </ToggleGroupItem>
                                ))}
                            </ToggleGroup>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground uppercase">
                                    <th className="px-4 py-3 font-medium">Colaborador</th>
                                    <th className="px-4 py-3 font-medium">Empresa</th>
                                    <th className="hidden px-4 py-3 font-medium md:table-cell">Área</th>
                                    <th className="hidden px-4 py-3 font-medium lg:table-cell">Jefe inmediato</th>
                                    <th className="hidden px-4 py-3 font-medium lg:table-cell">Ingreso</th>
                                    <th className="px-4 py-3 text-center font-medium">Celular</th>
                                    <th className="px-4 py-3 font-medium">Estatus</th>
                                    <th className="px-4 py-3 text-right font-medium">Acción</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtrados.map((e) => (
                                    <tr
                                        key={e.id}
                                        className={cn(
                                            'border-b last:border-0 hover:bg-muted/30',
                                            !e.estatus.cuenta_como_activo && 'text-muted-foreground',
                                        )}
                                    >
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-3">
                                                <Avatar className={cn('size-9', !e.estatus.cuenta_como_activo && 'opacity-50')}>
                                                    <AvatarFallback className="text-xs">{iniciales(e.nombre_completo)}</AvatarFallback>
                                                </Avatar>
                                                <div className="min-w-0">
                                                    <p className="truncate font-medium text-foreground">{e.nombre_completo}</p>
                                                    <p className="truncate text-xs text-muted-foreground">
                                                        <span className="font-mono">{e.clave}</span> · {e.puesto.nombre}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{e.empresa.nombre}</td>
                                        <td className="hidden px-4 py-3 text-muted-foreground md:table-cell">
                                            {e.area?.nombre ?? '—'}
                                        </td>
                                        <td className="hidden px-4 py-3 text-muted-foreground lg:table-cell">
                                            {e.jefe_inmediato ?? '—'}
                                        </td>
                                        <td className="hidden px-4 py-3 whitespace-nowrap text-muted-foreground tabular-nums lg:table-cell">
                                            {formatoFecha(e.fecha_ingreso)}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            {e.requiere_celular ? (
                                                <span className="inline-flex items-center gap-1 rounded-md bg-sky-500/10 px-2 py-0.5 text-xs font-medium text-sky-700 dark:text-sky-400">
                                                    <Smartphone className="size-3" />
                                                    Sí
                                                </span>
                                            ) : (
                                                <span className="text-xs text-muted-foreground">No</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <button
                                                        type="button"
                                                        onClick={() => setCambiandoEstatus(e)}
                                                        className={cn(
                                                            'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 transition hover:brightness-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ring-inset',
                                                            claseTono(e.estatus.color),
                                                        )}
                                                    >
                                                        {e.estatus.nombre}
                                                        <ChevronDown className="size-3" />
                                                    </button>
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    {e.estatus.cuenta_como_activo
                                                        ? 'Clic para dar de baja'
                                                        : `Baja${e.fecha_baja ? ` desde ${formatoFecha(e.fecha_baja)}` : ''}${e.motivo_baja ? ` · ${e.motivo_baja}` : ''}. Clic para reactivar`}
                                                </TooltipContent>
                                            </Tooltip>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <Button variant="outline" size="sm" onClick={() => setEditando(e.clave)}>
                                                <Pencil />
                                                Editar
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                                {filtrados.length === 0 && (
                                    <tr>
                                        <td colSpan={8} className="px-4 py-12 text-center text-muted-foreground">
                                            {empleados.length === 0
                                                ? 'Aún no hay empleados registrados. Usa «Nuevo empleado» o ejecuta el EmpleadosSeeder.'
                                                : 'No hay colaboradores que coincidan con los filtros.'}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="border-t px-4 py-3 text-xs text-muted-foreground">
                        Mostrando {filtrados.length} de {empleados.length} colaboradores
                    </div>
                </Card>
            </div>

            <EditarEmpleadoDialog clave={editando} catalogos={catalogos} alCerrar={() => setEditando(null)} />
            <CambiarEstatusDialog
                empleado={cambiandoEstatus}
                catalogos={catalogos}
                alCerrar={() => setCambiandoEstatus(null)}
            />
        </>
    );
}

Empleados.layout = {
    breadcrumbs: [
        { title: 'Capital humano', href: '/capital-humano/empleados' },
        { title: 'Empleados', href: '/capital-humano/empleados' },
    ],
};
