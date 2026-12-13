import { Head, Link } from '@inertiajs/react';
import {
    Building2,
    Download,
    Laptop,
    Mail,
    MapPin,
    MoreHorizontal,
    Plane,
    Search,
    UserCheck,
    UserPlus,
    Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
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
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
    aFecha,
    departamentos,
    empleados,
    equipos,
    formatoFecha,
    iniciales,
    sedes,
} from '@/data/sgd-demo';
import type { EstadoEmpleado } from '@/data/sgd-demo';

const estados: Record<EstadoEmpleado, { label: string; tone: Tono }> = {
    activo: { label: 'Activo', tone: 'success' },
    vacaciones: { label: 'Vacaciones', tone: 'info' },
    incapacidad: { label: 'Incapacidad', tone: 'warning' },
    baja: { label: 'Baja', tone: 'danger' },
};

const HOY = new Date();

function equiposDe(empleadoId: number): number {
    return equipos.filter((equipo) => equipo.empleadoId === empleadoId).length;
}

export default function Empleados() {
    const [busqueda, setBusqueda] = useState('');
    const [departamento, setDepartamento] = useState('todos');
    const [estado, setEstado] = useState('todos');

    const filtrados = useMemo(() => {
        const termino = busqueda.trim().toLowerCase();

        return empleados.filter((empleado) => {
            const coincideTexto =
                termino === '' ||
                [empleado.nombre, empleado.numero, empleado.puesto, empleado.correo]
                    .join(' ')
                    .toLowerCase()
                    .includes(termino);
            const coincideDepto =
                departamento === 'todos' ||
                empleado.departamento === departamento;
            const coincideEstado =
                estado === 'todos' || empleado.estado === estado;

            return coincideTexto && coincideDepto && coincideEstado;
        });
    }, [busqueda, departamento, estado]);

    const activos = empleados.filter((e) => e.estado === 'activo').length;
    const ausentes = empleados.filter(
        (e) => e.estado === 'vacaciones' || e.estado === 'incapacidad',
    ).length;
    const nuevos = empleados.filter((e) => {
        const ingreso = aFecha(e.ingreso);

        return (
            ingreso.getMonth() === HOY.getMonth() &&
            ingreso.getFullYear() === HOY.getFullYear()
        );
    }).length;

    const plantilla = departamentos.map((nombre) => ({
        nombre,
        total: empleados.filter(
            (e) => e.departamento === nombre && e.estado !== 'baja',
        ).length,
    }));
    const maximo = Math.max(...plantilla.map((d) => d.total), 1);

    return (
        <>
            <Head title="Empleados" />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Directorio de empleados"
                    description="Consulta la plantilla, su situación laboral y los equipos de cómputo que tiene a su cargo cada colaborador."
                    actions={
                        <>
                            <Button variant="outline">
                                <Download />
                                Exportar
                            </Button>
                            <NuevoEmpleadoDialog />
                        </>
                    }
                />

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                        title="Plantilla total"
                        value={empleados.length}
                        hint="Incluye bajas del año"
                        icon={Users}
                    />
                    <StatCard
                        title="Activos"
                        value={activos}
                        hint={`${Math.round((activos / empleados.length) * 100)}% de la plantilla`}
                        icon={UserCheck}
                        tone="success"
                    />
                    <StatCard
                        title="Ausencias hoy"
                        value={ausentes}
                        hint="Vacaciones e incapacidades"
                        icon={Plane}
                        tone="info"
                    />
                    <StatCard
                        title="Ingresos del mes"
                        value={nuevos}
                        hint="Requieren equipo y accesos"
                        icon={UserPlus}
                        tone="warning"
                    />
                </div>

                <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
                    <Card className="gap-0 py-0">
                        <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center">
                            <div className="relative flex-1">
                                <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={busqueda}
                                    onChange={(e) => setBusqueda(e.target.value)}
                                    placeholder="Buscar por nombre, número, puesto o correo"
                                    className="pl-9"
                                />
                            </div>
                            <Select
                                value={departamento}
                                onValueChange={setDepartamento}
                            >
                                <SelectTrigger className="w-full lg:w-60">
                                    <SelectValue placeholder="Departamento" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="todos">
                                        Todos los departamentos
                                    </SelectItem>
                                    {departamentos.map((d) => (
                                        <SelectItem key={d} value={d}>
                                            {d}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <ToggleGroup
                                type="single"
                                variant="outline"
                                value={estado}
                                onValueChange={(v) => setEstado(v || 'todos')}
                                className="flex-wrap"
                            >
                                <ToggleGroupItem value="todos" className="px-3">
                                    Todos
                                </ToggleGroupItem>
                                <ToggleGroupItem value="activo" className="px-3">
                                    Activos
                                </ToggleGroupItem>
                                <ToggleGroupItem
                                    value="vacaciones"
                                    className="px-3"
                                >
                                    Ausentes
                                </ToggleGroupItem>
                                <ToggleGroupItem value="baja" className="px-3">
                                    Bajas
                                </ToggleGroupItem>
                            </ToggleGroup>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground uppercase">
                                        <th className="px-4 py-3 font-medium">
                                            Colaborador
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            Departamento
                                        </th>
                                        <th className="hidden px-4 py-3 font-medium md:table-cell">
                                            Sede
                                        </th>
                                        <th className="hidden px-4 py-3 font-medium lg:table-cell">
                                            Ingreso
                                        </th>
                                        <th className="px-4 py-3 text-center font-medium">
                                            Equipos
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            Estado
                                        </th>
                                        <th className="w-12 px-4 py-3">
                                            <span className="sr-only">
                                                Acciones
                                            </span>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filtrados.map((empleado) => (
                                        <tr
                                            key={empleado.id}
                                            className="border-b last:border-0 hover:bg-muted/30"
                                        >
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-3">
                                                    <Avatar className="size-9">
                                                        <AvatarFallback className="text-xs">
                                                            {iniciales(
                                                                empleado.nombre,
                                                            )}
                                                        </AvatarFallback>
                                                    </Avatar>
                                                    <div className="min-w-0">
                                                        <p className="truncate font-medium">
                                                            {empleado.nombre}
                                                        </p>
                                                        <p className="truncate text-xs text-muted-foreground">
                                                            {empleado.numero} ·{' '}
                                                            {empleado.puesto}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-muted-foreground">
                                                {empleado.departamento}
                                            </td>
                                            <td className="hidden px-4 py-3 text-muted-foreground md:table-cell">
                                                {empleado.sede}
                                            </td>
                                            <td className="hidden px-4 py-3 text-muted-foreground tabular-nums lg:table-cell">
                                                {formatoFecha(empleado.ingreso)}
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs font-medium tabular-nums">
                                                    <Laptop className="size-3" />
                                                    {equiposDe(empleado.id)}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <StatusBadge
                                                    tone={
                                                        estados[empleado.estado]
                                                            .tone
                                                    }
                                                >
                                                    {
                                                        estados[empleado.estado]
                                                            .label
                                                    }
                                                </StatusBadge>
                                            </td>
                                            <td className="px-4 py-3">
                                                <AccionesEmpleado
                                                    nombre={empleado.nombre}
                                                    correo={empleado.correo}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                    {filtrados.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan={7}
                                                className="px-4 py-12 text-center text-muted-foreground"
                                            >
                                                No hay colaboradores que
                                                coincidan con los filtros.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="flex items-center justify-between border-t px-4 py-3 text-xs text-muted-foreground">
                            <span>
                                Mostrando {filtrados.length} de{' '}
                                {empleados.length} colaboradores
                            </span>
                            <div className="flex gap-2">
                                <Button variant="outline" size="sm" disabled>
                                    Anterior
                                </Button>
                                <Button variant="outline" size="sm" disabled>
                                    Siguiente
                                </Button>
                            </div>
                        </div>
                    </Card>

                    <div className="flex flex-col gap-6">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <Building2 className="size-4" />
                                    Plantilla por departamento
                                </CardTitle>
                                <CardDescription>
                                    Colaboradores sin contar bajas
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {plantilla.map((depto) => (
                                    <div key={depto.nombre} className="space-y-1">
                                        <div className="flex justify-between text-xs">
                                            <span className="truncate">
                                                {depto.nombre}
                                            </span>
                                            <span className="font-medium tabular-nums">
                                                {depto.total}
                                            </span>
                                        </div>
                                        <div className="h-2 rounded-full bg-muted">
                                            <div
                                                className="h-2 rounded-full bg-primary"
                                                style={{
                                                    width: `${(depto.total / maximo) * 100}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <MapPin className="size-4" />
                                    Sedes
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                {sedes.map((sede) => (
                                    <div
                                        key={sede}
                                        className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm"
                                    >
                                        <span>{sede}</span>
                                        <span className="text-muted-foreground tabular-nums">
                                            {
                                                empleados.filter(
                                                    (e) =>
                                                        e.sede === sede &&
                                                        e.estado !== 'baja',
                                                ).length
                                            }
                                        </span>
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

function AccionesEmpleado({ nombre, correo }: { nombre: string; correo: string }) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="size-8">
                    <MoreHorizontal />
                    <span className="sr-only">Acciones de {nombre}</span>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel className="truncate">{nombre}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem>Ver expediente</DropdownMenuItem>
                <DropdownMenuItem>Editar datos</DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link href="/activos-ti/asignaciones">Asignar equipo</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <a href={`mailto:${correo}`}>
                        <Mail />
                        Enviar correo
                    </a>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive">
                    Registrar baja
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

function NuevoEmpleadoDialog() {
    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button>
                    <UserPlus />
                    Nuevo empleado
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>Alta de colaborador</DialogTitle>
                    <DialogDescription>
                        Vista maquetada: el registro se guardará cuando
                        conectemos la base de datos.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="grid gap-2 sm:col-span-2">
                        <Label htmlFor="emp-nombre">Nombre completo</Label>
                        <Input id="emp-nombre" placeholder="Nombre y apellidos" />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="emp-numero">Número de empleado</Label>
                        <Input id="emp-numero" placeholder="EMP-0045" />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="emp-ingreso">Fecha de ingreso</Label>
                        <Input id="emp-ingreso" type="date" />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="emp-puesto">Puesto</Label>
                        <Input id="emp-puesto" placeholder="Ej. Analista de soporte" />
                    </div>
                    <div className="grid gap-2">
                        <Label>Departamento</Label>
                        <Select>
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Selecciona" />
                            </SelectTrigger>
                            <SelectContent>
                                {departamentos.map((d) => (
                                    <SelectItem key={d} value={d}>
                                        {d}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="emp-correo">Correo corporativo</Label>
                        <Input
                            id="emp-correo"
                            type="email"
                            placeholder="nombre@empresa.mx"
                        />
                    </div>
                    <div className="grid gap-2">
                        <Label>Sede</Label>
                        <Select>
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Selecciona" />
                            </SelectTrigger>
                            <SelectContent>
                                {sedes.map((s) => (
                                    <SelectItem key={s} value={s}>
                                        {s}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">Cancelar</Button>
                    </DialogClose>
                    <DialogClose asChild>
                        <Button>Guardar colaborador</Button>
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

Empleados.layout = {
    breadcrumbs: [
        { title: 'Capital humano', href: '/capital-humano/empleados' },
        { title: 'Empleados', href: '/capital-humano/empleados' },
    ],
};
