import { ClipboardList, Laptop, Smartphone, Users } from 'lucide-react';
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
import type { AsignacionFila, CatalogosAsignaciones, EmpleadoAsignable } from '@/types/asignaciones';

const CELULAR = ['celular'];
const COMPUTO = ['computadora', 'laptop'];

const tiene = (e: EmpleadoAsignable, iconos: string[]) => e.equipos.some((q) => iconos.includes(q.tipo.icono));

/**
 * Pendientes y cobertura de equipo de la plantilla activa (equivale a las
 * hojas "Celular" y "Pendientes" del Excel).
 */
export default function CoberturaSheet({
    asignaciones,
    catalogos,
}: {
    asignaciones: AsignacionFila[];
    catalogos: CatalogosAsignaciones;
}) {
    const activos = catalogos.empleados;
    const sinCelular = activos.filter((e) => e.requiere_celular && !tiene(e, CELULAR));
    const sinComputo = activos.filter((e) => !tiene(e, COMPUTO));
    const completos = activos.filter((e) => tiene(e, COMPUTO) && (!e.requiere_celular || tiene(e, CELULAR)));
    const vigentes = asignaciones.filter((a) => a.estatus.es_vigente);
    const porConfirmar = vigentes.filter((a) => a.fecha_entrega_por_confirmar);
    const sinResponsiva = vigentes.filter((a) => !a.fecha_firma_responsiva);
    const cobertura = activos.length === 0 ? 0 : Math.round((completos.length / activos.length) * 100);
    // Personas con al menos un faltante (no se cuentan dos veces).
    const conFaltantes = activos.length - completos.length;

    return (
        <Sheet>
            <SheetTrigger asChild>
                <Button variant="outline">
                    <ClipboardList />
                    Pendientes
                    {conFaltantes > 0 && (
                        <span className="rounded-full bg-amber-500/15 px-1.5 text-xs text-amber-700 tabular-nums dark:text-amber-400">
                            {conFaltantes}
                        </span>
                    )}
                </Button>
            </SheetTrigger>
            <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-md">
                <SheetHeader className="border-b">
                    <SheetTitle>Pendientes y cobertura</SheetTitle>
                    <SheetDescription>
                        {completos.length} de {activos.length} colaboradores activos con cobertura completa ({cobertura}%).
                    </SheetDescription>
                </SheetHeader>
                <div className="space-y-8 p-4">
                    <div className="grid grid-cols-2 gap-2 text-center">
                        <Dato titulo="Celulares por solicitar" valor={sinCelular.length} />
                        <Dato titulo="Sin computadora o laptop" valor={sinComputo.length} />
                        <Dato titulo="Responsivas sin firmar" valor={sinResponsiva.length} />
                        <Dato titulo="Fechas por confirmar" valor={porConfirmar.length} />
                    </div>

                    <Lista
                        titulo="Requieren celular y no tienen"
                        icono={Smartphone}
                        empleados={sinCelular}
                        vacio="Todos los que requieren celular ya tienen uno."
                    />
                    <Lista
                        titulo="Sin computadora ni laptop"
                        icono={Laptop}
                        empleados={sinComputo}
                        vacio="Todos los colaboradores tienen equipo de cómputo."
                    />
                    <Lista titulo="Cobertura completa" icono={Users} empleados={completos} vacio="Nadie tiene todavía cobertura completa." />
                </div>
            </SheetContent>
        </Sheet>
    );
}

function Dato({ titulo, valor }: { titulo: string; valor: number }) {
    return (
        <div className="rounded-lg border p-3">
            <p className="text-2xl font-semibold tabular-nums">{valor}</p>
            <p className="text-xs text-muted-foreground">{titulo}</p>
        </div>
    );
}

function Lista({
    titulo,
    icono: Icono,
    empleados,
    vacio,
}: {
    titulo: string;
    icono: LucideIcon;
    empleados: EmpleadoAsignable[];
    vacio: string;
}) {
    return (
        <section className="space-y-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
                <Icono className="size-4" />
                {titulo}
                <span className="text-muted-foreground tabular-nums">({empleados.length})</span>
            </h3>
            {empleados.length === 0 ? (
                <p className="text-sm text-muted-foreground">{vacio}</p>
            ) : (
                <ul className="divide-y rounded-lg border text-sm">
                    {empleados.map((e) => (
                        <li key={e.id} className="flex items-center justify-between gap-2 px-3 py-2">
                            <span className="min-w-0">
                                <span className="block truncate">{e.nombre}</span>
                                <span className="block truncate text-xs text-muted-foreground">
                                    <span className="font-mono">{e.clave}</span> · {e.puesto}
                                </span>
                            </span>
                            <span className="shrink-0 text-xs text-muted-foreground">{e.empresa.nombre}</span>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
