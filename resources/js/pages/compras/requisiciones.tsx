import { Head } from '@inertiajs/react';
import {
    Check,
    ClipboardList,
    FileClock,
    FilePlus2,
    Plus,
    Save,
    Send,
    ShoppingCart,
    Trash2,
    Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { textareaClass } from '@/components/sgd/form-styles';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
    categoriasRequisicion,
    departamentos,
    empleados,
    formatoFecha,
    formatoMoneda,
    requisiciones,
} from '@/data/sgd-demo';
import type {
    EstadoRequisicion,
    PrioridadRequisicion,
} from '@/data/sgd-demo';
import { cn } from '@/lib/utils';

const IVA = 0.16;

const estados: Record<EstadoRequisicion, { label: string; tone: Tono }> = {
    borrador: { label: 'Borrador', tone: 'neutral' },
    en_revision: { label: 'En revisión', tone: 'warning' },
    aprobada: { label: 'Aprobada', tone: 'success' },
    rechazada: { label: 'Rechazada', tone: 'danger' },
    surtida: { label: 'Surtida', tone: 'info' },
};

const prioridades: Record<PrioridadRequisicion, { label: string; tone: Tono }> = {
    baja: { label: 'Baja', tone: 'neutral' },
    media: { label: 'Media', tone: 'info' },
    alta: { label: 'Alta', tone: 'warning' },
    urgente: { label: 'Urgente', tone: 'danger' },
};

const unidades = ['Pieza', 'Caja', 'Paquete', 'Licencia', 'Servicio', 'Metro'];

const flujo = [
    { paso: 'Solicitante', detalle: 'Captura y envía' },
    { paso: 'Jefe de área', detalle: 'Valida la necesidad' },
    { paso: 'Compras', detalle: 'Cotiza con proveedores' },
    { paso: 'Finanzas', detalle: 'Autoriza presupuesto' },
];

type Partida = {
    id: number;
    descripcion: string;
    cantidad: number;
    unidad: string;
    precio: number;
};

let siguienteId = 3;

export default function Requisiciones() {
    const [prioridad, setPrioridad] = useState<PrioridadRequisicion>('media');
    const [partidas, setPartidas] = useState<Partida[]>([
        { id: 1, descripcion: 'Laptop Core i5, 16 GB RAM, 512 GB SSD', cantidad: 2, unidad: 'Pieza', precio: 18900 },
        { id: 2, descripcion: 'Monitor 24" Full HD', cantidad: 2, unidad: 'Pieza', precio: 3450 },
    ]);

    const actualizar = <K extends keyof Partida>(id: number, campo: K, valor: Partida[K]) =>
        setPartidas((actual) =>
            actual.map((p) => (p.id === id ? { ...p, [campo]: valor } : p)),
        );

    const agregar = () =>
        setPartidas((actual) => [
            ...actual,
            { id: siguienteId++, descripcion: '', cantidad: 1, unidad: 'Pieza', precio: 0 },
        ]);

    const quitar = (id: number) =>
        setPartidas((actual) => actual.filter((p) => p.id !== id));

    const subtotal = partidas.reduce((t, p) => t + p.cantidad * p.precio, 0);
    const iva = subtotal * IVA;
    const total = subtotal + iva;

    const enRevision = requisiciones.filter((r) => r.estado === 'en_revision').length;
    const aprobadoMes = requisiciones
        .filter((r) => r.estado === 'aprobada' || r.estado === 'surtida')
        .reduce((t, r) => t + r.total, 0);

    return (
        <>
            <Head title="Requisiciones" />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Generar requisición"
                    description="Solicita bienes o servicios. La requisición pasa por validación del área, cotización de compras y autorización de finanzas."
                    actions={
                        <span className="rounded-md border bg-muted/40 px-3 py-1.5 font-mono text-xs">
                            Folio: REQ-2026-0150 (borrador)
                        </span>
                    }
                />

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard title="Requisiciones del mes" value={requisiciones.length} icon={ClipboardList} />
                    <StatCard title="En revisión" value={enRevision} hint="Esperando autorización" icon={FileClock} tone="warning" />
                    <StatCard title="Monto aprobado" value={formatoMoneda(aprobadoMes)} hint="Aprobadas y surtidas" icon={Wallet} tone="success" />
                    <StatCard title="Órdenes de compra" value={1} hint="Generadas desde requisición" icon={ShoppingCart} tone="info" />
                </div>

                <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
                    <div className="flex flex-col gap-6">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base">Datos generales</CardTitle>
                                <CardDescription>
                                    Información del solicitante y del destino del gasto.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="grid gap-4 md:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label>Solicitante</Label>
                                    <Select defaultValue="2">
                                        <SelectTrigger className="w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {empleados
                                                .filter((e) => e.estado !== 'baja')
                                                .map((e) => (
                                                    <SelectItem key={e.id} value={String(e.id)}>
                                                        {e.nombre}
                                                    </SelectItem>
                                                ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="grid gap-2">
                                    <Label>Departamento</Label>
                                    <Select defaultValue="Tecnologías de la Información">
                                        <SelectTrigger className="w-full">
                                            <SelectValue />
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
                                    <Label>Categoría</Label>
                                    <Select defaultValue="Equipo de cómputo">
                                        <SelectTrigger className="w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {categoriasRequisicion.map((c) => (
                                                <SelectItem key={c} value={c}>
                                                    {c}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="req-cc">Centro de costos</Label>
                                    <Input id="req-cc" placeholder="CC-TI-001" />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="req-fecha">Fecha requerida</Label>
                                    <Input id="req-fecha" type="date" />
                                </div>
                                <div className="grid gap-2">
                                    <Label>Prioridad</Label>
                                    <div className="grid grid-cols-4 gap-1 rounded-lg border p-1">
                                        {(Object.keys(prioridades) as PrioridadRequisicion[]).map((p) => (
                                            <button
                                                key={p}
                                                type="button"
                                                onClick={() => setPrioridad(p)}
                                                className={cn(
                                                    'rounded-md px-2 py-1.5 text-xs font-medium transition-colors',
                                                    prioridad === p
                                                        ? 'bg-primary text-primary-foreground'
                                                        : 'text-muted-foreground hover:bg-muted',
                                                )}
                                            >
                                                {prioridades[p].label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div className="grid gap-2 md:col-span-2">
                                    <Label htmlFor="req-justificacion">Justificación</Label>
                                    <textarea
                                        id="req-justificacion"
                                        className={textareaClass}
                                        placeholder="Explica para qué se necesita y qué pasa si no se adquiere…"
                                    />
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="gap-0 pb-0">
                            <CardHeader className="flex flex-row items-center justify-between pb-4">
                                <div className="space-y-1.5">
                                    <CardTitle className="text-base">Partidas</CardTitle>
                                    <CardDescription>
                                        Precios unitarios estimados antes de IVA.
                                    </CardDescription>
                                </div>
                                <Button variant="outline" size="sm" onClick={agregar}>
                                    <Plus />
                                    Agregar partida
                                </Button>
                            </CardHeader>
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[640px] text-sm">
                                    <thead>
                                        <tr className="border-y bg-muted/40 text-left text-xs text-muted-foreground uppercase">
                                            <th className="w-10 px-4 py-2 font-medium">#</th>
                                            <th className="px-2 py-2 font-medium">Descripción</th>
                                            <th className="w-24 px-2 py-2 font-medium">Cant.</th>
                                            <th className="w-32 px-2 py-2 font-medium">Unidad</th>
                                            <th className="w-36 px-2 py-2 font-medium">P. unitario</th>
                                            <th className="w-32 px-2 py-2 text-right font-medium">Importe</th>
                                            <th className="w-12 px-2 py-2" />
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {partidas.map((p, indice) => (
                                            <tr key={p.id} className="border-b last:border-0">
                                                <td className="px-4 py-2 text-muted-foreground tabular-nums">{indice + 1}</td>
                                                <td className="px-2 py-2">
                                                    <Input
                                                        value={p.descripcion}
                                                        onChange={(e) => actualizar(p.id, 'descripcion', e.target.value)}
                                                        placeholder="Describe el bien o servicio"
                                                    />
                                                </td>
                                                <td className="px-2 py-2">
                                                    <Input
                                                        type="number"
                                                        min={1}
                                                        value={p.cantidad}
                                                        onChange={(e) => actualizar(p.id, 'cantidad', Math.max(0, Number(e.target.value)))}
                                                    />
                                                </td>
                                                <td className="px-2 py-2">
                                                    <Select value={p.unidad} onValueChange={(v) => actualizar(p.id, 'unidad', v)}>
                                                        <SelectTrigger className="w-full">
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {unidades.map((u) => (
                                                                <SelectItem key={u} value={u}>
                                                                    {u}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                </td>
                                                <td className="px-2 py-2">
                                                    <Input
                                                        type="number"
                                                        min={0}
                                                        step="0.01"
                                                        value={p.precio}
                                                        onChange={(e) => actualizar(p.id, 'precio', Math.max(0, Number(e.target.value)))}
                                                    />
                                                </td>
                                                <td className="px-2 py-2 text-right font-medium tabular-nums">
                                                    {formatoMoneda(p.cantidad * p.precio)}
                                                </td>
                                                <td className="px-2 py-2">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="size-8 text-muted-foreground hover:text-destructive"
                                                        onClick={() => quitar(p.id)}
                                                        disabled={partidas.length === 1}
                                                    >
                                                        <Trash2 />
                                                        <span className="sr-only">Quitar partida</span>
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </Card>
                    </div>

                    <div className="flex flex-col gap-6">
                        <Card className="xl:sticky xl:top-4">
                            <CardHeader>
                                <CardTitle className="flex items-center justify-between text-base">
                                    Resumen
                                    <StatusBadge tone={prioridades[prioridad].tone}>
                                        Prioridad {prioridades[prioridad].label.toLowerCase()}
                                    </StatusBadge>
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2 text-sm">
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Partidas</span>
                                        <span className="tabular-nums">{partidas.length}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Subtotal</span>
                                        <span className="tabular-nums">{formatoMoneda(subtotal)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">IVA (16%)</span>
                                        <span className="tabular-nums">{formatoMoneda(iva)}</span>
                                    </div>
                                    <Separator />
                                    <div className="flex justify-between text-base font-semibold">
                                        <span>Total estimado</span>
                                        <span className="tabular-nums">{formatoMoneda(total)}</span>
                                    </div>
                                </div>
                                <div className="grid gap-2">
                                    <Button
                                        onClick={() =>
                                            toast.success(`Requisición maquetada enviada a aprobación por ${formatoMoneda(total)}.`)
                                        }
                                        disabled={subtotal === 0}
                                    >
                                        <Send />
                                        Enviar a aprobación
                                    </Button>
                                    <Button variant="outline" onClick={() => toast('Borrador guardado (maquetado).')}>
                                        <Save />
                                        Guardar borrador
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base">Flujo de autorización</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <ol className="space-y-4">
                                    {flujo.map((etapa, i) => (
                                        <li key={etapa.paso} className="flex items-start gap-3">
                                            <span
                                                className={cn(
                                                    'flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-medium',
                                                    i === 0 && 'border-primary bg-primary text-primary-foreground',
                                                )}
                                            >
                                                {i === 0 ? <Check className="size-3.5" /> : i + 1}
                                            </span>
                                            <div className="text-sm">
                                                <p className="font-medium">{etapa.paso}</p>
                                                <p className="text-xs text-muted-foreground">{etapa.detalle}</p>
                                            </div>
                                        </li>
                                    ))}
                                </ol>
                            </CardContent>
                        </Card>
                    </div>
                </div>

                <Card className="gap-0 pb-0">
                    <CardHeader className="pb-4">
                        <CardTitle className="flex items-center gap-2 text-base">
                            <FilePlus2 className="size-4" />
                            Requisiciones recientes
                        </CardTitle>
                    </CardHeader>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-y bg-muted/40 text-left text-xs text-muted-foreground uppercase">
                                    <th className="px-4 py-3 font-medium">Folio</th>
                                    <th className="px-4 py-3 font-medium">Solicitante</th>
                                    <th className="hidden px-4 py-3 font-medium md:table-cell">Categoría</th>
                                    <th className="hidden px-4 py-3 font-medium lg:table-cell">Fecha</th>
                                    <th className="px-4 py-3 font-medium">Prioridad</th>
                                    <th className="px-4 py-3 text-right font-medium">Total</th>
                                    <th className="px-4 py-3 font-medium">Estado</th>
                                </tr>
                            </thead>
                            <tbody>
                                {requisiciones.map((r) => (
                                    <tr key={r.id} className="border-b last:border-0 hover:bg-muted/30">
                                        <td className="px-4 py-3 font-mono text-xs">{r.folio}</td>
                                        <td className="px-4 py-3">
                                            <p className="font-medium">{r.solicitante}</p>
                                            <p className="text-xs text-muted-foreground">{r.departamento}</p>
                                        </td>
                                        <td className="hidden px-4 py-3 text-muted-foreground md:table-cell">{r.categoria}</td>
                                        <td className="hidden px-4 py-3 text-muted-foreground tabular-nums lg:table-cell">
                                            {formatoFecha(r.fecha)}
                                        </td>
                                        <td className="px-4 py-3">
                                            <StatusBadge tone={prioridades[r.prioridad].tone}>
                                                {prioridades[r.prioridad].label}
                                            </StatusBadge>
                                        </td>
                                        <td className="px-4 py-3 text-right font-medium tabular-nums">
                                            {formatoMoneda(r.total)}
                                        </td>
                                        <td className="px-4 py-3">
                                            <StatusBadge tone={estados[r.estado].tone}>
                                                {estados[r.estado].label}
                                            </StatusBadge>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>
            </div>
        </>
    );
}

Requisiciones.layout = {
    breadcrumbs: [
        { title: 'Compras', href: '/compras/requisiciones' },
        { title: 'Requisiciones', href: '/compras/requisiciones' },
    ],
};
