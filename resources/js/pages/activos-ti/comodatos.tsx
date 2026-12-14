import { Head, Link, usePage } from '@inertiajs/react';
import { AlertTriangle, FileText, Printer, Search } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import ComodatoDocumento from '@/components/activos-ti/comodato-documento';
import type { DatosComodato } from '@/components/activos-ti/comodato-documento';
import { iconoEquipo } from '@/components/activos-ti/icono-equipo';
import PageHeader from '@/components/sgd/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatoFecha } from '@/lib/formato';
import { PLANTILLAS, plantillaDeEmpresa } from '@/lib/plantillas-comodato';
import type { ClavePlantilla } from '@/lib/plantillas-comodato';
import { cn } from '@/lib/utils';
import type { AsignacionComodato, EmpresaComodato } from '@/types/comodatos';

/** Equipos que caben en la tabla de la primera hoja. */
const MAX_EQUIPOS = 5;

export default function Comodatos({
    asignaciones,
    empresas,
    seleccion,
}: {
    asignaciones: AsignacionComodato[];
    empresas: EmpresaComodato[];
    seleccion: string | null;
}) {
    const { auth } = usePage().props;

    const [busqueda, setBusqueda] = useState('');
    const [empleadoId, setEmpleadoId] = useState<number | null>(null);
    const [incluidas, setIncluidas] = useState<number[]>([]);
    const [plantilla, setPlantilla] = useState<ClavePlantilla>('7M');
    const [lugar, setLugar] = useState('Ciudad de México');
    const [fecha, setFecha] = useState('');
    const [estadoFisico, setEstadoFisico] = useState('Funcional, sin daños visibles y en buen estado.');
    const [entregaNombre, setEntregaNombre] = useState(auth.user?.name ?? '');
    const [entregaCargo, setEntregaCargo] = useState('Área de Sistemas');
    const [gerenteNombre, setGerenteNombre] = useState('');

    const empresaPorId = useMemo(() => new Map(empresas.map((e) => [e.id, e])), [empresas]);

    /** Elige una asignación: carga al colaborador, sus equipos y la plantilla de la empresa propietaria. */
    const elegir = (a: AsignacionComodato) => {
        setEmpleadoId(a.empleado.id);
        setIncluidas([a.id]);
        setFecha(a.fecha_entrega);
        setPlantilla(plantillaDeEmpresa(empresaPorId.get(a.equipo.empresa_id)) ?? plantillaDeEmpresa(a.empleado.empresa ?? undefined) ?? '7M');
    };

    // Preselección desde la vista de asignaciones (?asignacion=ASIG-014).
    useEffect(() => {
        const inicial = asignaciones.find((a) => a.folio === seleccion);

        if (inicial) {
            elegir(inicial);
        }
    }, []);

    const filtradas = useMemo(() => {
        const t = busqueda.trim().toLowerCase();

        return asignaciones.filter((a) =>
            t === ''
                ? true
                : [a.folio, a.empleado.nombre, a.empleado.clave, a.equipo.etiqueta, a.equipo.numero_serie, a.equipo.marca, a.equipo.modelo]
                      .filter(Boolean)
                      .join(' ')
                      .toLowerCase()
                      .includes(t),
        );
    }, [asignaciones, busqueda]);

    const delEmpleado = asignaciones.filter((a) => a.empleado.id === empleadoId);
    const elegidas = delEmpleado.filter((a) => incluidas.includes(a.id));
    const base = PLANTILLAS[plantilla];
    const empresaPlantilla = empresas.find((e) => plantillaDeEmpresa(e) === plantilla);

    const otrosPropietarios = elegidas.filter((a) => plantillaDeEmpresa(empresaPorId.get(a.equipo.empresa_id)) !== plantilla);

    const datos: DatosComodato | null =
        elegidas.length > 0
            ? {
                  plantilla: base,
                  razonSocial: empresaPlantilla?.razon_social || base.razonSocial,
                  rfc: empresaPlantilla?.rfc ?? null,
                  lugar,
                  fecha: fecha || elegidas[0].fecha_entrega,
                  estadoFisico,
                  entregaNombre,
                  entregaCargo,
                  gerenteNombre,
                  asignaciones: elegidas,
              }
            : null;

    const imprimir = () => {
        if (!datos) {
            return;
        }

        // El título de la pestaña es el nombre sugerido del PDF.
        const anterior = document.title;
        const empleado = elegidas[0].empleado;
        document.title = `${base.codigo} Comodato ${elegidas.map((a) => a.equipo.etiqueta).join(' ')} ${empleado.clave} ${empleado.nombre}`;
        window.addEventListener('afterprint', () => (document.title = anterior), { once: true });
        window.print();
    };

    const alternar = (id: number, marcado: boolean) =>
        setIncluidas((actual) => (marcado ? [...actual, id].slice(0, MAX_EQUIPOS) : actual.filter((x) => x !== id)));

    return (
        <>
            <Head title="Comodatos" />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Comodatos de equipo"
                    description="Genera el contrato de comodato de una asignación vigente con la plantilla y la nomenclatura de cada empresa."
                    actions={
                        <Button onClick={imprimir} disabled={!datos}>
                            <Printer />
                            Generar formato
                        </Button>
                    }
                />

                <div className="grid gap-6 xl:grid-cols-[400px_1fr]">
                    <div className="flex flex-col gap-4">
                        {/* 1. Asignación */}
                        <Card className="gap-3 p-4">
                            <Paso numero={1} titulo="Asignación" />
                            <div className="relative">
                                <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={busqueda}
                                    onChange={(e) => setBusqueda(e.target.value)}
                                    placeholder="Folio, colaborador, etiqueta o serie"
                                    className="pl-9"
                                />
                            </div>
                            <div className="max-h-64 overflow-y-auto rounded-md border">
                                {filtradas.map((a) => {
                                    const Icono = iconoEquipo(a.equipo.tipo.icono);
                                    const activa = incluidas.includes(a.id);

                                    return (
                                        <button
                                            key={a.id}
                                            type="button"
                                            onClick={() => elegir(a)}
                                            className={cn(
                                                'flex w-full items-start gap-2 border-b px-3 py-2 text-left text-sm last:border-0 hover:bg-muted/50',
                                                activa && 'bg-primary/5',
                                            )}
                                        >
                                            <Icono className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate font-medium">{a.empleado.nombre}</span>
                                                <span className="block truncate text-xs text-muted-foreground">
                                                    <span className="font-mono">{a.folio}</span> · {a.equipo.etiqueta}{' '}
                                                    {[a.equipo.marca, a.equipo.modelo].filter(Boolean).join(' ')}
                                                </span>
                                            </span>
                                        </button>
                                    );
                                })}
                                {filtradas.length === 0 && (
                                    <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                                        {asignaciones.length === 0 ? 'No hay asignaciones vigentes.' : 'Sin coincidencias.'}
                                    </p>
                                )}
                            </div>

                            {delEmpleado.length > 1 && (
                                <div className="space-y-2 rounded-md bg-muted/40 p-3">
                                    <p className="text-xs text-muted-foreground">
                                        Equipos vigentes del colaborador que se incluirán en el mismo comodato (máx. {MAX_EQUIPOS}):
                                    </p>
                                    {delEmpleado.map((a) => (
                                        <label key={a.id} className="flex items-center gap-2 text-sm">
                                            <Checkbox
                                                checked={incluidas.includes(a.id)}
                                                onCheckedChange={(v) => alternar(a.id, v === true)}
                                                disabled={!incluidas.includes(a.id) && incluidas.length >= MAX_EQUIPOS}
                                            />
                                            <span className="font-mono text-xs">{a.equipo.etiqueta}</span>
                                            <span className="truncate text-muted-foreground">
                                                {a.equipo.tipo.nombre} · {formatoFecha(a.fecha_entrega)}
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            )}
                        </Card>

                        {/* 2. Plantilla */}
                        <Card className="gap-3 p-4">
                            <Paso numero={2} titulo="Plantilla por empresa" />
                            <Select value={plantilla} onValueChange={(v) => setPlantilla(v as ClavePlantilla)}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {Object.values(PLANTILLAS).map((p) => (
                                        <SelectItem key={p.clave} value={p.clave}>
                                            {p.etiqueta} · {p.codigo}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <p className="text-xs text-muted-foreground">
                                Código {base.codigo} · Rev. {base.revision} · Emisión {base.fechaEmision}. Se elige sola según la empresa
                                propietaria del equipo.
                            </p>
                            {otrosPropietarios.length > 0 && (
                                <p className="flex gap-2 rounded-md border border-amber-500/30 bg-amber-500/5 p-2 text-xs text-amber-700 dark:text-amber-400">
                                    <AlertTriangle className="size-4 shrink-0" />
                                    {otrosPropietarios.map((a) => a.equipo.etiqueta).join(', ')}{' '}
                                    {otrosPropietarios.length === 1 ? 'es propiedad' : 'son propiedad'} de otra empresa. El comodante
                                    debe ser la empresa dueña del equipo.
                                </p>
                            )}
                        </Card>

                        {/* 3. Datos del formato */}
                        <Card className="gap-3 p-4">
                            <Paso numero={3} titulo="Datos del formato" />
                            <div className="grid grid-cols-2 gap-3">
                                <Campo label="Lugar" className="col-span-2 sm:col-span-1">
                                    <Input value={lugar} onChange={(e) => setLugar(e.target.value)} />
                                </Campo>
                                <Campo label="Fecha" className="col-span-2 sm:col-span-1">
                                    <Input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
                                </Campo>
                                <Campo label="Estado físico al entregar" className="col-span-2">
                                    <Input value={estadoFisico} onChange={(e) => setEstadoFisico(e.target.value)} />
                                </Campo>
                                <Campo label="Entrega (comodante)">
                                    <Input value={entregaNombre} onChange={(e) => setEntregaNombre(e.target.value)} />
                                </Campo>
                                <Campo label="Cargo">
                                    <Input value={entregaCargo} onChange={(e) => setEntregaCargo(e.target.value)} />
                                </Campo>
                                <Campo label="Gerente General" className="col-span-2">
                                    <Input
                                        value={gerenteNombre}
                                        onChange={(e) => setGerenteNombre(e.target.value)}
                                        placeholder="Nombre (si se deja vacío, queda la línea para firmar)"
                                    />
                                </Campo>
                            </div>
                        </Card>
                    </div>

                    {/* Vista previa */}
                    <Card className="min-w-0 gap-0 overflow-hidden bg-muted/40 py-0">
                        <div className="flex items-center justify-between border-b bg-card px-4 py-3 text-sm">
                            <span className="font-medium">Vista previa</span>
                            {datos && <span className="text-xs text-muted-foreground">Carta · 2 hojas</span>}
                        </div>
                        {datos ? (
                            <VistaPrevia datos={datos} />
                        ) : (
                            <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-24 text-center text-sm text-muted-foreground">
                                <FileText className="size-8" />
                                Elige una asignación para ver el formato.
                                <Link href="/activos-ti/asignaciones" className="text-xs underline-offset-4 hover:underline">
                                    Ir a asignaciones →
                                </Link>
                            </div>
                        )}
                    </Card>
                </div>
            </div>

            {datos &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div id="comodato-impresion">
                        <ComodatoDocumento datos={datos} />
                    </div>,
                    document.body,
                )}
        </>
    );
}

/** Ancho de una hoja carta a 96 dpi. */
const ANCHO_HOJA = 816;

function VistaPrevia({ datos }: { datos: DatosComodato }) {
    const ref = useRef<HTMLDivElement>(null);
    const [escala, setEscala] = useState(1);

    useLayoutEffect(() => {
        const el = ref.current;

        if (!el) {
            return;
        }

        const observador = new ResizeObserver(([entrada]) => {
            setEscala(Math.min(1, (entrada.contentRect.width - 32) / ANCHO_HOJA));
        });
        observador.observe(el);

        return () => observador.disconnect();
    }, []);

    return (
        <div ref={ref} className="overflow-auto p-4">
            <div className="cmd-vista" style={{ zoom: escala }}>
                <ComodatoDocumento datos={datos} />
            </div>
        </div>
    );
}

function Paso({ numero, titulo }: { numero: number; titulo: string }) {
    return (
        <h2 className="flex items-center gap-2 text-sm font-semibold">
            <span className="flex size-5 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">{numero}</span>
            {titulo}
        </h2>
    );
}

function Campo({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
    return (
        <div className={cn('grid gap-1.5', className)}>
            <Label className="text-xs">{label}</Label>
            {children}
        </div>
    );
}

Comodatos.layout = {
    breadcrumbs: [
        { title: 'Activos de TI', href: '/activos-ti/equipos' },
        { title: 'Comodatos', href: '/activos-ti/comodatos' },
    ],
};
