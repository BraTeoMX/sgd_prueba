import { Head, Link } from '@inertiajs/react';
import {
    CalendarClock,
    CheckCircle2,
    LayoutGrid,
    List,
    Monitor,
    PackagePlus,
    Printer,
    Search,
    ShieldAlert,
    Smartphone,
    Tablet,
    Wrench,
    Laptop,
    Server,
    Boxes,
    MoreHorizontal,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import PageHeader from '@/components/sgd/page-header';
import StatCard from '@/components/sgd/stat-card';
import StatusBadge from '@/components/sgd/status-badge';
import type { Tono } from '@/components/sgd/status-badge';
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
    buscarEmpleado,
    equipos,
    formatoFecha,
    formatoMoneda,
    sedes,
} from '@/data/sgd-demo';
import type { EstadoEquipo, Equipo, TipoEquipo } from '@/data/sgd-demo';
import { cn } from '@/lib/utils';

const tipos: Record<TipoEquipo, { label: string; icon: LucideIcon }> = {
    laptop: { label: 'Laptop', icon: Laptop },
    escritorio: { label: 'Escritorio', icon: Server },
    monitor: { label: 'Monitor', icon: Monitor },
    impresora: { label: 'Impresora', icon: Printer },
    telefono: { label: 'Teléfono', icon: Smartphone },
    tablet: { label: 'Tablet', icon: Tablet },
};

const estados: Record<EstadoEquipo, { label: string; tone: Tono }> = {
    disponible: { label: 'Disponible', tone: 'success' },
    asignado: { label: 'Asignado', tone: 'info' },
    mantenimiento: { label: 'Mantenimiento', tone: 'warning' },
    baja: { label: 'Baja', tone: 'neutral' },
};

const DIA = 24 * 60 * 60 * 1000;
const HOY = new Date();

function diasParaVencer(fecha: string): number {
    return Math.ceil((aFecha(fecha).getTime() - HOY.getTime()) / DIA);
}

export default function Equipos() {
    const [vista, setVista] = useState<'tarjetas' | 'lista'>('tarjetas');
    const [busqueda, setBusqueda] = useState('');
    const [tipo, setTipo] = useState('todos');
    const [estado, setEstado] = useState('todos');

    const filtrados = useMemo(() => {
        const termino = busqueda.trim().toLowerCase();

        return equipos.filter((equipo) => {
            const responsable = buscarEmpleado(equipo.empleadoId)?.nombre ?? '';
            const coincideTexto =
                termino === '' ||
                [equipo.etiqueta, equipo.marca, equipo.modelo, equipo.serie, responsable]
                    .join(' ')
                    .toLowerCase()
                    .includes(termino);

            return (
                coincideTexto &&
                (tipo === 'todos' || equipo.tipo === tipo) &&
                (estado === 'todos' || equipo.estado === estado)
            );
        });
    }, [busqueda, tipo, estado]);

    const contar = (e: EstadoEquipo) =>
        equipos.filter((equipo) => equipo.estado === e).length;
    const valorInventario = equipos
        .filter((e) => e.estado !== 'baja')
        .reduce((total, e) => total + e.costo, 0);
    const porVencer = equipos
        .filter((e) => e.estado !== 'baja')
        .map((e) => ({ equipo: e, dias: diasParaVencer(e.garantia) }))
        .filter(({ dias }) => dias <= 90)
        .sort((a, b) => a.dias - b.dias);

    return (
        <>
            <Head title="Inventario de equipos" />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Inventario de equipos"
                    description="Controla el ciclo de vida de los activos de TI: alta, asignación, mantenimiento, garantías y baja."
                    actions={
                        <>
                            <Button variant="outline" asChild>
                                <Link href="/activos-ti/asignaciones">
                                    Ir a asignaciones
                                </Link>
                            </Button>
                            <RegistrarEquipoDialog />
                        </>
                    }
                />

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                        title="Activos registrados"
                        value={equipos.length}
                        hint={`Valor en uso: ${formatoMoneda(valorInventario)}`}
                        icon={Boxes}
                    />
                    <StatCard
                        title="Asignados"
                        value={contar('asignado')}
                        hint="Con responsiva vigente"
                        icon={CheckCircle2}
                        tone="info"
                    />
                    <StatCard
                        title="Disponibles"
                        value={contar('disponible')}
                        hint="Listos para entregar"
                        icon={PackagePlus}
                        tone="success"
                    />
                    <StatCard
                        title="En mantenimiento"
                        value={contar('mantenimiento')}
                        hint="Soporte interno o proveedor"
                        icon={Wrench}
                        tone="warning"
                    />
                </div>

                {porVencer.length > 0 && (
                    <div className="flex flex-col gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 sm:flex-row sm:items-center">
                        <ShieldAlert className="size-5 shrink-0 text-amber-600 dark:text-amber-400" />
                        <div className="flex-1 text-sm">
                            <p className="font-medium">
                                {porVencer.length} garantías vencen en los
                                próximos 90 días
                            </p>
                            <p className="text-muted-foreground">
                                {porVencer
                                    .slice(0, 3)
                                    .map(
                                        ({ equipo, dias }) =>
                                            `${equipo.etiqueta} (${dias < 0 ? 'vencida' : `${dias} días`})`,
                                    )
                                    .join(' · ')}
                                {porVencer.length > 3 && ' · …'}
                            </p>
                        </div>
                        <Button variant="outline" size="sm">
                            <CalendarClock />
                            Ver calendario
                        </Button>
                    </div>
                )}

                <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={busqueda}
                            onChange={(e) => setBusqueda(e.target.value)}
                            placeholder="Buscar por etiqueta, marca, modelo, serie o responsable"
                            className="pl-9"
                        />
                    </div>
                    <Select value={tipo} onValueChange={setTipo}>
                        <SelectTrigger className="w-full lg:w-44">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="todos">Todos los tipos</SelectItem>
                            {Object.entries(tipos).map(([valor, t]) => (
                                <SelectItem key={valor} value={valor}>
                                    {t.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <Select value={estado} onValueChange={setEstado}>
                        <SelectTrigger className="w-full lg:w-44">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="todos">Todos los estados</SelectItem>
                            {Object.entries(estados).map(([valor, e]) => (
                                <SelectItem key={valor} value={valor}>
                                    {e.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <ToggleGroup
                        type="single"
                        variant="outline"
                        value={vista}
                        onValueChange={(v) =>
                            v && setVista(v as 'tarjetas' | 'lista')
                        }
                    >
                        <ToggleGroupItem value="tarjetas" aria-label="Vista de tarjetas">
                            <LayoutGrid />
                        </ToggleGroupItem>
                        <ToggleGroupItem value="lista" aria-label="Vista de lista">
                            <List />
                        </ToggleGroupItem>
                    </ToggleGroup>
                </div>

                {filtrados.length === 0 ? (
                    <div className="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">
                        No hay equipos que coincidan con los filtros.
                    </div>
                ) : vista === 'tarjetas' ? (
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {filtrados.map((equipo) => (
                            <TarjetaEquipo key={equipo.id} equipo={equipo} />
                        ))}
                    </div>
                ) : (
                    <Card className="gap-0 overflow-hidden py-0">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground uppercase">
                                        <th className="px-4 py-3 font-medium">Etiqueta</th>
                                        <th className="px-4 py-3 font-medium">Equipo</th>
                                        <th className="hidden px-4 py-3 font-medium md:table-cell">Serie</th>
                                        <th className="px-4 py-3 font-medium">Responsable</th>
                                        <th className="hidden px-4 py-3 font-medium lg:table-cell">Garantía</th>
                                        <th className="px-4 py-3 font-medium">Estado</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filtrados.map((equipo) => {
                                        const Icono = tipos[equipo.tipo].icon;

                                        return (
                                            <tr key={equipo.id} className="border-b last:border-0 hover:bg-muted/30">
                                                <td className="px-4 py-3 font-mono text-xs">{equipo.etiqueta}</td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-2">
                                                        <Icono className="size-4 text-muted-foreground" />
                                                        <span className="font-medium">
                                                            {equipo.marca} {equipo.modelo}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="hidden px-4 py-3 font-mono text-xs text-muted-foreground md:table-cell">
                                                    {equipo.serie}
                                                </td>
                                                <td className="px-4 py-3 text-muted-foreground">
                                                    {buscarEmpleado(equipo.empleadoId)?.nombre ?? '—'}
                                                </td>
                                                <td className="hidden px-4 py-3 text-muted-foreground tabular-nums lg:table-cell">
                                                    {formatoFecha(equipo.garantia)}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <StatusBadge tone={estados[equipo.estado].tone}>
                                                        {estados[equipo.estado].label}
                                                    </StatusBadge>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </Card>
                )}
            </div>
        </>
    );
}

function TarjetaEquipo({ equipo }: { equipo: Equipo }) {
    const Icono = tipos[equipo.tipo].icon;
    const responsable = buscarEmpleado(equipo.empleadoId);
    const dias = diasParaVencer(equipo.garantia);

    return (
        <Card className="gap-4">
            <CardHeader className="flex flex-row items-start gap-3">
                <div
                    className={cn(
                        'flex size-11 shrink-0 items-center justify-center rounded-lg bg-muted',
                        equipo.estado === 'baja' && 'opacity-50',
                    )}
                >
                    <Icono className="size-5" />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                    <CardTitle className="truncate text-base">
                        {equipo.marca} {equipo.modelo}
                    </CardTitle>
                    <CardDescription className="font-mono text-xs">
                        {equipo.etiqueta} · S/N {equipo.serie}
                    </CardDescription>
                </div>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="-mt-1 -mr-2 size-8">
                            <MoreHorizontal />
                            <span className="sr-only">Acciones</span>
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuItem>Ver ficha técnica</DropdownMenuItem>
                        <DropdownMenuItem>Historial de movimientos</DropdownMenuItem>
                        <DropdownMenuItem>Enviar a mantenimiento</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive">Dar de baja</DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
                <p className="text-muted-foreground">{equipo.especificaciones}</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-muted/50 p-2">
                        <p className="text-muted-foreground">Sede</p>
                        <p className="truncate font-medium">{equipo.sede}</p>
                    </div>
                    <div className="rounded-lg bg-muted/50 p-2">
                        <p className="text-muted-foreground">Garantía</p>
                        <p
                            className={cn(
                                'font-medium',
                                dias <= 90 && equipo.estado !== 'baja' && 'text-amber-600 dark:text-amber-400',
                            )}
                        >
                            {formatoFecha(equipo.garantia)}
                        </p>
                    </div>
                </div>
                <div className="flex items-center justify-between gap-2 border-t pt-3">
                    <span className="truncate text-xs text-muted-foreground">
                        {responsable ? `Asignado a ${responsable.nombre}` : tipos[equipo.tipo].label}
                    </span>
                    <StatusBadge tone={estados[equipo.estado].tone}>
                        {estados[equipo.estado].label}
                    </StatusBadge>
                </div>
            </CardContent>
        </Card>
    );
}

function RegistrarEquipoDialog() {
    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button>
                    <PackagePlus />
                    Registrar equipo
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>Registrar equipo</DialogTitle>
                    <DialogDescription>
                        Vista maquetada: el alta se guardará cuando conectemos
                        la base de datos.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="grid gap-2">
                        <Label>Tipo de equipo</Label>
                        <Select>
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Selecciona" />
                            </SelectTrigger>
                            <SelectContent>
                                {Object.entries(tipos).map(([valor, t]) => (
                                    <SelectItem key={valor} value={valor}>
                                        {t.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="eq-etiqueta">Etiqueta de inventario</Label>
                        <Input id="eq-etiqueta" placeholder="TI-LAP-0107" />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="eq-marca">Marca</Label>
                        <Input id="eq-marca" placeholder="Lenovo, Dell, HP…" />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="eq-modelo">Modelo</Label>
                        <Input id="eq-modelo" placeholder="ThinkPad T14" />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="eq-serie">Número de serie</Label>
                        <Input id="eq-serie" placeholder="S/N" />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="eq-costo">Costo de adquisición (MXN)</Label>
                        <Input id="eq-costo" type="number" min={0} placeholder="0.00" />
                    </div>
                    <div className="grid gap-2 sm:col-span-2">
                        <Label htmlFor="eq-specs">Especificaciones</Label>
                        <Input id="eq-specs" placeholder="Procesador · RAM · Almacenamiento" />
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
                    <div className="grid gap-2">
                        <Label htmlFor="eq-garantia">Fin de garantía</Label>
                        <Input id="eq-garantia" type="date" />
                    </div>
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">Cancelar</Button>
                    </DialogClose>
                    <DialogClose asChild>
                        <Button>Guardar equipo</Button>
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

Equipos.layout = {
    breadcrumbs: [
        { title: 'Activos de TI', href: '/activos-ti/equipos' },
        { title: 'Inventario de equipos', href: '/activos-ti/equipos' },
    ],
};
