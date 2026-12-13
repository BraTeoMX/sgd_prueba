import { BarChart3, Building2, Layers, Smartphone } from 'lucide-react';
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
import type { CatalogosEmpleados, EmpleadoFila } from '@/types/empleados';

type Renglon = { nombre: string; total: number };

/**
 * Panel lateral con la distribución de la plantilla activa. Se abre con un
 * botón para dejar todo el ancho de la página a la lista de empleados.
 */
export default function EstadisticasSheet({
    empleados,
    catalogos,
}: {
    empleados: EmpleadoFila[];
    catalogos: CatalogosEmpleados;
}) {
    const activos = empleados.filter((e) => e.estatus.cuenta_como_activo);

    const agrupar = (lista: { id: number; nombre: string }[], llave: (e: EmpleadoFila) => number | undefined, base = activos): Renglon[] =>
        lista
            .map((item) => ({ nombre: item.nombre, total: base.filter((e) => llave(e) === item.id).length }))
            .filter((r) => r.total > 0)
            .sort((a, b) => b.total - a.total);

    const porArea = agrupar(catalogos.areas, (e) => e.area?.id);
    const porEmpresa = agrupar(catalogos.empresas, (e) => e.empresa.id);
    const celularPorEmpresa = agrupar(
        catalogos.empresas,
        (e) => e.empresa.id,
        activos.filter((e) => e.requiere_celular),
    );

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
                    <SheetTitle>Estadísticas de la plantilla</SheetTitle>
                    <SheetDescription>
                        {activos.length} colaboradores activos de {empleados.length} registrados.
                    </SheetDescription>
                </SheetHeader>
                <div className="space-y-8 p-4">
                    <Bloque titulo="Plantilla activa por área" icono={Layers} renglones={porArea} />
                    <Bloque titulo="Plantilla activa por empresa" icono={Building2} renglones={porEmpresa} />
                    <Bloque titulo="Requieren celular, por empresa" icono={Smartphone} renglones={celularPorEmpresa} />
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
                                    <span className="ml-1 text-muted-foreground">
                                        ({Math.round((r.total / total) * 100)}%)
                                    </span>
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
