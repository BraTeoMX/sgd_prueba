import { Head, Link } from '@inertiajs/react';
import {
    Building2,
    Layers,
    Mail,
    MoreHorizontal,
    Search,
    Smartphone,
    UserCheck,
    UserMinus,
    Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import NuevoEmpleadoDialog from '@/components/capital-humano/nuevo-empleado-dialog';
import PageHeader from '@/components/sgd/page-header';
import StatCard from '@/components/sgd/stat-card';
import StatusBadge from '@/components/sgd/status-badge';
import type { Tono } from '@/components/sgd/status-badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { formatoFecha, iniciales } from '@/lib/formato';
import type { CatalogosEmpleados, EmpleadoFila } from '@/types/empleados';

const TONOS: Tono[] = ['neutral', 'success', 'warning', 'danger', 'info'];

function tono(color: string): Tono {
    return (TONOS as string[]).includes(color) ? (color as Tono) : 'neutral';
}

function porcentaje(parte: number, total: number): number {
    return total === 0 ? 0 : Math.round((parte / total) * 100);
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
    const bajas = empleados.length - activos.length;
    const requierenCelular = activos.filter((e) => e.requiere_celular).length;

    const conteo = (lista: { id: number; nombre: string }[], clave: (e: EmpleadoFila) => number | undefined) =>
        lista
            .map((item) => ({
                nombre: item.nombre,
                total: activos.filter((e) => clave(e) === item.id).length,
            }))
            .filter((item) => item.total > 0)
            .sort((a, b) => b.total - a.total);

    const porArea = conteo(catalogos.areas, (e) => e.area?.id);
    const porEmpresa = conteo(catalogos.empresas, (e) => e.empresa.id);
    const maximoArea = Math.max(...porArea.map((a) => a.total), 1);

    return (
        <>
            <Head title="Empleados" />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Directorio de empleados"
                    description="Consulta la plantilla de 7m Telecom y GO Telecom, su puesto, área y situación laboral."
                    actions={<NuevoEmpleadoDialog catalogos={catalogos} />}
                />

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                        title="Plantilla registrada"
                        value={empleados.length}
                        hint="Incluye bajas"
                        icon={Users}
                    />
                    <StatCard
                        title="Activos"
                        value={activos.length}
                        hint={`${porcentaje(activos.length, empleados.length)}% de la plantilla`}
                        icon={UserCheck}
                        tone="success"
                    />
                    <StatCard
                        title="Bajas"
                        value={bajas}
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

                <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
                    <Card className="gap-0 py-0">
                        <div className="flex flex-col gap-3 border-b p-4">
                            <div className="relative">
                                <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={busqueda}
                                    onChange={(e) => setBusqueda(e.target.value)}
                                    placeholder="Buscar por nombre, clave, puesto o correo"
                                    className="pl-9"
                                />
                            </div>
                            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                                <Select value={empresa} onValueChange={setEmpresa}>
                                    <SelectTrigger className="w-full lg:w-44">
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
                                    <SelectTrigger className="w-full lg:w-60">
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
                                    className="lg:ml-auto"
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
                                        <th className="hidden px-4 py-3 font-medium lg:table-cell">Ingreso</th>
                                        <th className="px-4 py-3 text-center font-medium">Celular</th>
                                        <th className="px-4 py-3 font-medium">Estatus</th>
                                        <th className="w-12 px-4 py-3">
                                            <span className="sr-only">Acciones</span>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filtrados.map((e) => (
                                        <tr key={e.id} className="border-b last:border-0 hover:bg-muted/30">
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-3">
                                                    <Avatar className="size-9">
                                                        <AvatarFallback className="text-xs">
                                                            {iniciales(e.nombre_completo)}
                                                        </AvatarFallback>
                                                    </Avatar>
                                                    <div className="min-w-0">
                                                        <p className="truncate font-medium">{e.nombre_completo}</p>
                                                        <p className="truncate text-xs text-muted-foreground">
                                                            <span className="font-mono">{e.clave}</span> · {e.puesto.nombre}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                                                {e.empresa.nombre}
                                            </td>
                                            <td className="hidden px-4 py-3 text-muted-foreground md:table-cell">
                                                {e.area?.nombre ?? '—'}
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
                                                <StatusBadge tone={tono(e.estatus.color)}>{e.estatus.nombre}</StatusBadge>
                                            </td>
                                            <td className="px-4 py-3">
                                                <AccionesEmpleado empleado={e} />
                                            </td>
                                        </tr>
                                    ))}
                                    {filtrados.length === 0 && (
                                        <tr>
                                            <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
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

                    <div className="flex flex-col gap-6">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <Layers className="size-4" />
                                    Plantilla activa por área
                                </CardTitle>
                                <CardDescription>Según el área de cada puesto</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {porArea.length === 0 && (
                                    <p className="text-sm text-muted-foreground">Sin datos todavía.</p>
                                )}
                                {porArea.map((a) => (
                                    <div key={a.nombre} className="space-y-1">
                                        <div className="flex justify-between gap-2 text-xs">
                                            <span className="truncate">{a.nombre}</span>
                                            <span className="font-medium tabular-nums">{a.total}</span>
                                        </div>
                                        <div className="h-2 rounded-full bg-muted">
                                            <div
                                                className="h-2 rounded-full bg-primary"
                                                style={{ width: `${(a.total / maximoArea) * 100}%` }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <Building2 className="size-4" />
                                    Plantilla activa por empresa
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                {porEmpresa.length === 0 && (
                                    <p className="text-sm text-muted-foreground">Sin datos todavía.</p>
                                )}
                                {porEmpresa.map((e) => (
                                    <div
                                        key={e.nombre}
                                        className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm"
                                    >
                                        <span>{e.nombre}</span>
                                        <span className="text-muted-foreground tabular-nums">{e.total}</span>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </>
    );
}

function AccionesEmpleado({ empleado }: { empleado: EmpleadoFila }) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="size-8">
                    <MoreHorizontal />
                    <span className="sr-only">Acciones de {empleado.nombre_completo}</span>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="truncate">{empleado.clave}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                    <Link href="/activos-ti/asignaciones">Asignar equipo</Link>
                </DropdownMenuItem>
                {empleado.correo_corporativo && (
                    <DropdownMenuItem asChild>
                        <a href={`mailto:${empleado.correo_corporativo}`}>
                            <Mail />
                            Enviar correo
                        </a>
                    </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem disabled>Ver expediente (próximamente)</DropdownMenuItem>
                <DropdownMenuItem disabled>Editar (próximamente)</DropdownMenuItem>
                <DropdownMenuItem disabled>Registrar baja (próximamente)</DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

Empleados.layout = {
    breadcrumbs: [
        { title: 'Capital humano', href: '/capital-humano/empleados' },
        { title: 'Empleados', href: '/capital-humano/empleados' },
    ],
};
