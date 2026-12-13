import { BarChart3, Boxes, Building2, ShieldAlert, Tags } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { aFecha, formatoFecha } from '@/lib/formato';
import type { CatalogosEquipos, EquipoFila } from '@/types/equipos';

type Renglon = { nombre: string; total: number };

const DIA = 24 * 60 * 60 * 1000;
const moneda = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });

/** Panel lateral con la distribución del inventario. */
export default function EstadisticasEquiposSheet({
    equipos,
    catalogos,
}: {
    equipos: EquipoFila[];
    catalogos: CatalogosEquipos;
}) {
    const inventario = equipos.filter((e) => e.estado.cuenta_en_inventario);

    const contar = (claves: string[], llave: (e: EquipoFila) => string, base: EquipoFila[]): Renglon[] =>
        claves
            .map((nombre) => ({ nombre, total: base.filter((e) => llave(e) === nombre).length }))
            .filter((r) => r.total > 0)
            .sort((a, b) => b.total - a.total);

    const porTipo = contar(catalogos.tipos.map((t) => t.nombre), (e) => e.tipo.nombre, inventario);
    const porEstado = contar(catalogos.estados.map((s) => s.nombre), (e) => e.estado.nombre, equipos);
    const porEmpresa = contar(catalogos.empresas.map((s) => s.nombre), (e) => e.empresa.nombre, inventario);
    const valor = inventario.reduce((suma, e) => suma + (e.costo ?? 0), 0);
    const sinCosto = inventario.filter((e) => e.costo === null).length;

    const hoy = Date.now();
    const garantias = inventario
        .filter((e) => e.garantia_hasta)
        .map((e) => ({ equipo: e, dias: Math.ceil((aFecha(e.garantia_hasta!).getTime() - hoy) / DIA) }))
        .filter(({ dias }) => dias <= 90)
        .sort((a, b) => a.dias - b.dias);

    return (
        <Sheet>
            <SheetTrigger asChild>
                <Button variant="outline">
                    <BarChart3 />
                    Estadísticas
                </Button>
            </SheetTrigger>
            <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-md">
                <SheetHeader className="border-b">
                    <SheetTitle>Estadísticas del inventario</SheetTitle>
                    <SheetDescription>
                        {inventario.length} equipos en inventario de {equipos.length} registrados.
                    </SheetDescription>
                </SheetHeader>
                <div className="space-y-8 p-4">
                    <div className="rounded-lg border p-3">
                        <p className="text-xs text-muted-foreground">Valor del inventario</p>
                        <p className="text-xl font-semibold tabular-nums">{moneda.format(valor)}</p>
                        {sinCosto > 0 && (
                            <p className="text-xs text-muted-foreground">{sinCosto} equipos sin costo capturado</p>
                        )}
                    </div>
                    <Bloque titulo="Inventario por tipo" icono={Tags} renglones={porTipo} />
                    <Bloque titulo="Equipos por estado" icono={Boxes} renglones={porEstado} />
                    <Bloque titulo="Inventario por empresa" icono={Building2} renglones={porEmpresa} />
                    <section className="space-y-3">
                        <h3 className="flex items-center gap-2 text-sm font-semibold">
                            <ShieldAlert className="size-4" />
                            Garantías que vencen en 90 días
                        </h3>
                        {garantias.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                Ninguna. Captura la fecha de fin de garantía para recibir avisos.
                            </p>
                        ) : (
                            <ul className="space-y-2 text-sm">
                                {garantias.map(({ equipo, dias }) => (
                                    <li key={equipo.id} className="flex justify-between gap-2 rounded-lg border px-3 py-2">
                                        <span>
                                            <span className="font-mono text-xs">{equipo.etiqueta}</span> {equipo.marca} {equipo.modelo}
                                        </span>
                                        <span className={dias < 0 ? 'text-red-600 dark:text-red-400' : 'text-amber-600 dark:text-amber-400'}>
                                            {dias < 0 ? 'Vencida' : formatoFecha(equipo.garantia_hasta)}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </div>
            </SheetContent>
        </Sheet>
    );
}

function Bloque({ titulo, icono: Icono, renglones }: { titulo: string; icono: LucideIcon; renglones: Renglon[] }) {
    const maximo = Math.max(...renglones.map((r) => r.total), 1);
    const total = renglones.reduce((suma, r) => suma + r.total, 0);

    return (
        <section className="space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
                <Icono className="size-4" />
                {titulo}
            </h3>
            {renglones.length === 0 ? (
                <p className="text-sm text-muted-foreground">Sin datos todavía.</p>
            ) : (
                <div className="space-y-3">
                    {renglones.map((r) => (
                        <div key={r.nombre} className="space-y-1">
                            <div className="flex justify-between gap-2 text-xs">
                                <span className="truncate">{r.nombre}</span>
                                <span className="font-medium tabular-nums">
                                    {r.total}
                                    <span className="ml-1 text-muted-foreground">({Math.round((r.total / total) * 100)}%)</span>
                                </span>
                            </div>
                            <div className="h-2 rounded-full bg-muted">
                                <div className="h-2 rounded-full bg-primary" style={{ width: `${(r.total / maximo) * 100}%` }} />
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}
