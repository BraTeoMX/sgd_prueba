import { Head } from '@inertiajs/react';
import {
    ArrowLeftRight,
    CheckCircle2,
    Clock3,
    FileSignature,
    History,
    Laptop,
    PackageCheck,
    RotateCcw,
    Search,
    UserRound,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { textareaClass } from '@/components/sgd/form-styles';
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
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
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
    asignaciones,
    buscarEmpleado,
    buscarEquipo,
    empleados,
    equipos,
    formatoFecha,
    iniciales,
} from '@/data/sgd-demo';
import type { EstadoAsignacion } from '@/data/sgd-demo';

const estados: Record<EstadoAsignacion, { label: string; tone: Tono }> = {
    vigente: { label: 'Vigente', tone: 'success' },
    pendiente_firma: { label: 'Pendiente de firma', tone: 'warning' },
    devuelto: { label: 'Devuelto', tone: 'neutral' },
};

const accesoriosDisponibles = [
    'Cargador',
    'Mouse',
    'Teclado',
    'Mochila',
    'Base / docking',
    'Audífonos',
    'Cable USB-C',
    'Funda',
];

const hoyISO = (() => {
    const hoy = new Date();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');

    return `${hoy.getFullYear()}-${mes}-${dia}`;
})();

export default function Asignaciones() {
    const [empleadoId, setEmpleadoId] = useState('');
    const [equipoId, setEquipoId] = useState('');
    const [accesorios, setAccesorios] = useState<string[]>(['Cargador']);
    const [filtro, setFiltro] = useState('todas');
    const [busqueda, setBusqueda] = useState('');

    const empleadosActivos = empleados.filter((e) => e.estado !== 'baja');
    const disponibles = equipos.filter((e) => e.estado === 'disponible');
    const empleado = buscarEmpleado(Number(empleadoId) || null);
    const equipo = buscarEquipo(Number(equipoId) || null);
    const equiposActuales = empleado
        ? equipos.filter((e) => e.empleadoId === empleado.id)
        : [];

    const listado = useMemo(() => {
        const termino = busqueda.trim().toLowerCase();

        return asignaciones
            .filter((a) => filtro === 'todas' || a.estado === filtro)
            .filter((a) => {
                if (termino === '') {
                    return true;
                }

                const texto = [
                    a.folio,
                    buscarEmpleado(a.empleadoId)?.nombre,
                    buscarEquipo(a.equipoId)?.etiqueta,
                ]
                    .join(' ')
                    .toLowerCase();

                return texto.includes(termino);
            })
            .sort((a, b) => b.fechaEntrega.localeCompare(a.fechaEntrega));
    }, [filtro, busqueda]);

    const alternarAccesorio = (nombre: string, marcado: boolean) =>
        setAccesorios((actual) =>
            marcado ? [...actual, nombre] : actual.filter((a) => a !== nombre),
        );

    const generarResponsiva = () => {
        if (!empleado || !equipo) {
            toast.error('Selecciona un colaborador y un equipo disponible.');

            return;
        }

        toast.success(
            `Responsiva maquetada: ${equipo.etiqueta} para ${empleado.nombre}.`,
        );
        setEquipoId('');
    };

    const contar = (e: EstadoAsignacion) =>
        asignaciones.filter((a) => a.estado === e).length;

    return (
        <>
            <Head title="Asignación de equipos" />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Asignación de equipos de cómputo"
                    description="Entrega equipos a los colaboradores, genera la responsiva para firma y registra las devoluciones."
                />

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                        title="Asignaciones vigentes"
                        value={contar('vigente')}
                        icon={CheckCircle2}
                        tone="success"
                    />
                    <StatCard
                        title="Pendientes de firma"
                        value={contar('pendiente_firma')}
                        hint="Responsiva sin firmar"
                        icon={FileSignature}
                        tone="warning"
                    />
                    <StatCard
                        title="Equipos disponibles"
                        value={disponibles.length}
                        hint="Listos para asignar"
                        icon={PackageCheck}
                        tone="info"
                    />
                    <StatCard
                        title="Devoluciones del año"
                        value={contar('devuelto')}
                        icon={RotateCcw}
                    />
                </div>

                <div className="grid gap-6 xl:grid-cols-[400px_1fr]">
                    <Card className="h-fit">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <ArrowLeftRight className="size-4" />
                                Nueva asignación
                            </CardTitle>
                            <CardDescription>
                                Solo se muestran equipos con estado disponible.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-5">
                            <div className="grid gap-2">
                                <Label>Colaborador</Label>
                                <Select value={empleadoId} onValueChange={setEmpleadoId}>
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Selecciona un colaborador" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {empleadosActivos.map((e) => (
                                            <SelectItem key={e.id} value={String(e.id)}>
                                                {e.nombre}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {empleado && (
                                <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3">
                                    <Avatar className="size-10">
                                        <AvatarFallback className="text-xs">
                                            {iniciales(empleado.nombre)}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="min-w-0 flex-1 text-sm">
                                        <p className="truncate font-medium">{empleado.nombre}</p>
                                        <p className="truncate text-xs text-muted-foreground">
                                            {empleado.puesto} · {empleado.departamento}
                                        </p>
                                        <p className="mt-2 text-xs text-muted-foreground">
                                            {equiposActuales.length === 0
                                                ? 'Sin equipos asignados actualmente.'
                                                : `Tiene a su cargo: ${equiposActuales.map((e) => e.etiqueta).join(', ')}`}
                                        </p>
                                    </div>
                                </div>
                            )}

                            <div className="grid gap-2">
                                <Label>Equipo</Label>
                                <Select value={equipoId} onValueChange={setEquipoId}>
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Selecciona un equipo disponible" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {disponibles.map((e) => (
                                            <SelectItem key={e.id} value={String(e.id)}>
                                                {e.etiqueta} · {e.marca} {e.modelo}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {equipo && (
                                    <p className="text-xs text-muted-foreground">
                                        {equipo.especificaciones} · {equipo.sede}
                                    </p>
                                )}
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="asg-fecha">Fecha de entrega</Label>
                                <Input id="asg-fecha" type="date" defaultValue={hoyISO} />
                            </div>

                            <div className="grid gap-3">
                                <Label>Accesorios entregados</Label>
                                <div className="grid grid-cols-2 gap-2">
                                    {accesoriosDisponibles.map((nombre) => {
                                        const id = `acc-${nombre}`;

                                        return (
                                            <div key={nombre} className="flex items-center gap-2">
                                                <Checkbox
                                                    id={id}
                                                    checked={accesorios.includes(nombre)}
                                                    onCheckedChange={(v) =>
                                                        alternarAccesorio(nombre, v === true)
                                                    }
                                                />
                                                <Label htmlFor={id} className="text-sm font-normal">
                                                    {nombre}
                                                </Label>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="asg-notas">Observaciones</Label>
                                <textarea
                                    id="asg-notas"
                                    className={textareaClass}
                                    placeholder="Estado físico del equipo, detalles de la entrega…"
                                />
                            </div>
                        </CardContent>
                        <CardFooter className="flex-col gap-2">
                            <Button className="w-full" onClick={generarResponsiva}>
                                <FileSignature />
                                Generar responsiva
                            </Button>
                            <p className="text-center text-xs text-muted-foreground">
                                Se genera un folio ASG y el equipo pasa a estado
                                asignado.
                            </p>
                        </CardFooter>
                    </Card>

                    <div className="flex flex-col gap-6">
                        <Card className="gap-0 py-0">
                            <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center">
                                <div className="relative flex-1">
                                    <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        value={busqueda}
                                        onChange={(e) => setBusqueda(e.target.value)}
                                        placeholder="Buscar por folio, colaborador o etiqueta"
                                        className="pl-9"
                                    />
                                </div>
                                <ToggleGroup
                                    type="single"
                                    variant="outline"
                                    value={filtro}
                                    onValueChange={(v) => setFiltro(v || 'todas')}
                                    className="flex-wrap"
                                >
                                    <ToggleGroupItem value="todas" className="px-3">Todas</ToggleGroupItem>
                                    <ToggleGroupItem value="vigente" className="px-3">Vigentes</ToggleGroupItem>
                                    <ToggleGroupItem value="pendiente_firma" className="px-3">Por firmar</ToggleGroupItem>
                                    <ToggleGroupItem value="devuelto" className="px-3">Devueltas</ToggleGroupItem>
                                </ToggleGroup>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground uppercase">
                                            <th className="px-4 py-3 font-medium">Folio</th>
                                            <th className="px-4 py-3 font-medium">Colaborador</th>
                                            <th className="px-4 py-3 font-medium">Equipo</th>
                                            <th className="hidden px-4 py-3 font-medium md:table-cell">Entrega</th>
                                            <th className="px-4 py-3 font-medium">Estado</th>
                                            <th className="px-4 py-3 text-right font-medium">Acción</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {listado.map((a) => {
                                            const emp = buscarEmpleado(a.empleadoId);
                                            const eq = buscarEquipo(a.equipoId);

                                            return (
                                                <tr key={a.id} className="border-b last:border-0 hover:bg-muted/30">
                                                    <td className="px-4 py-3 font-mono text-xs">{a.folio}</td>
                                                    <td className="px-4 py-3">
                                                        <p className="font-medium">{emp?.nombre}</p>
                                                        <p className="text-xs text-muted-foreground">{emp?.departamento}</p>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <p className="font-mono text-xs">{eq?.etiqueta}</p>
                                                        <p className="text-xs text-muted-foreground">
                                                            {eq?.marca} {eq?.modelo}
                                                        </p>
                                                    </td>
                                                    <td className="hidden px-4 py-3 text-muted-foreground tabular-nums md:table-cell">
                                                        {formatoFecha(a.fechaEntrega)}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <StatusBadge tone={estados[a.estado].tone}>
                                                            {estados[a.estado].label}
                                                        </StatusBadge>
                                                    </td>
                                                    <td className="px-4 py-3 text-right">
                                                        {a.estado === 'pendiente_firma' && (
                                                            <Button size="sm" variant="outline">Firmar</Button>
                                                        )}
                                                        {a.estado === 'vigente' && (
                                                            <Button size="sm" variant="ghost">Devolución</Button>
                                                        )}
                                                        {a.estado === 'devuelto' && (
                                                            <span className="text-xs text-muted-foreground">
                                                                {a.fechaDevolucion && formatoFecha(a.fechaDevolucion)}
                                                            </span>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        {listado.length === 0 && (
                                            <tr>
                                                <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                                                    No hay asignaciones con esos filtros.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <History className="size-4" />
                                    Movimientos recientes
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <ol className="relative space-y-5 border-l pl-6">
                                    {[...asignaciones]
                                        .sort((a, b) => b.fechaEntrega.localeCompare(a.fechaEntrega))
                                        .slice(0, 5)
                                        .map((a) => {
                                            const Icono =
                                                a.estado === 'devuelto'
                                                    ? RotateCcw
                                                    : a.estado === 'pendiente_firma'
                                                      ? Clock3
                                                      : Laptop;

                                            return (
                                                <li key={a.id} className="relative">
                                                    <span className="absolute top-0.5 -left-[35px] flex size-6 items-center justify-center rounded-full border bg-background">
                                                        <Icono className="size-3" />
                                                    </span>
                                                    <p className="text-sm">
                                                        <span className="font-medium">
                                                            {buscarEquipo(a.equipoId)?.etiqueta}
                                                        </span>{' '}
                                                        {a.estado === 'devuelto' ? 'devuelto por' : 'entregado a'}{' '}
                                                        <span className="inline-flex items-center gap-1 font-medium">
                                                            <UserRound className="size-3" />
                                                            {buscarEmpleado(a.empleadoId)?.nombre}
                                                        </span>
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {formatoFecha(a.fechaDevolucion ?? a.fechaEntrega)} · {a.folio} ·{' '}
                                                        {a.accesorios.join(', ')}
                                                    </p>
                                                </li>
                                            );
                                        })}
                                </ol>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </>
    );
}

Asignaciones.layout = {
    breadcrumbs: [
        { title: 'Activos de TI', href: '/activos-ti/equipos' },
        { title: 'Asignaciones', href: '/activos-ti/asignaciones' },
    ],
};
