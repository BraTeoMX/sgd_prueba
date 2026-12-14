import { Head, Link, router, usePage } from '@inertiajs/react';
import { AlertTriangle, Ban, FileCheck2, FileText, FileUp, History, Printer, Search } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'sonner';
import { CancelarComodatoDialog, SubirFirmadoDialog } from '@/components/activos-ti/comodato-dialogs';
import ComodatoDocumento from '@/components/activos-ti/comodato-documento';
import type { DatosComodato } from '@/components/activos-ti/comodato-documento';
import { iconoEquipo } from '@/components/activos-ti/icono-equipo';
import PageHeader from '@/components/sgd/page-header';
import { claseTono } from '@/components/sgd/tono';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatoFecha } from '@/lib/formato';
import { PLANTILLAS, plantillaDeEmpresa } from '@/lib/plantillas-comodato';
import type { ClavePlantilla } from '@/lib/plantillas-comodato';
import { cn } from '@/lib/utils';
import type { AsignacionComodato, ComodatoHistorial, EmpresaComodato, EstatusComodato } from '@/types/comodatos';

/** Equipos que caben en la tabla de la primera hoja. */
const MAX_EQUIPOS = 5;

type Vista = 'generar' | 'historial';

export default function Comodatos({
    asignaciones,
    historial,
    empresas,
    seleccion,
    buscar,
}: {
    asignaciones: AsignacionComodato[];
    historial: ComodatoHistorial[];
    empresas: EmpresaComodato[];
    seleccion: string | null;
    buscar: string | null;
}) {
    const { auth } = usePage().props;

    const [vista, setVista] = useState<Vista>(buscar ? 'historial' : 'generar');
    const [busquedaHistorial, setBusquedaHistorial] = useState(buscar ?? '');

    // ---- Generador ----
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
    const [guardando, setGuardando] = useState(false);

    // ---- Impresión ----
    const [impresion, setImpresion] = useState<DatosComodato | null>(null);
    const [porImprimir, setPorImprimir] = useState<string | null>(null);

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

    // El servidor avisa el folio recién guardado; se imprime en cuanto llega al historial.
    useEffect(
        () =>
            router.on('flash', (evento) => {
                const folio = (evento as CustomEvent).detail?.flash?.comodato_generado;

                if (folio) {
                    setPorImprimir(String(folio));
                }
            }),
        [],
    );

    useEffect(() => {
        const guardado = porImprimir ? historial.find((c) => c.folio === porImprimir) : undefined;

        if (guardado) {
            setPorImprimir(null);
            setEmpleadoId(null);
            setIncluidas([]);
            setVista('historial');
            setBusquedaHistorial(guardado.folio);
            setImpresion(datosDesdeHistorial(guardado));
        }
    }, [porImprimir, historial]);

    // Imprime en cuanto el documento a imprimir quedó montado.
    useEffect(() => {
        if (impresion) {
            void imprimirDocumento(impresion);
        }
    }, [impresion]);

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
    const conComodato = elegidas.filter((a) => a.comodato);
    const base = PLANTILLAS[plantilla];
    const empresaPlantilla = empresas.find((e) => plantillaDeEmpresa(e) === plantilla);
    const otrosPropietarios = elegidas.filter((a) => plantillaDeEmpresa(empresaPorId.get(a.equipo.empresa_id)) !== plantilla);

    const datos: DatosComodato | null =
        elegidas.length > 0
            ? {
                  folio: null,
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

    /** Guarda el comodato (asigna folio) y después lo imprime. */
    const generar = () => {
        if (!datos) {
            return;
        }

        router.post(
            '/activos-ti/comodatos',
            {
                plantilla,
                empresa_id: empresaPlantilla?.id ?? null,
                asignaciones: elegidas.map((a) => a.id),
                lugar,
                fecha: datos.fecha,
                estado_fisico: estadoFisico,
                entrega_nombre: entregaNombre,
                entrega_cargo: entregaCargo,
                gerente_nombre: gerenteNombre,
                razon_social: datos.razonSocial,
                rfc: datos.rfc,
                codigo_formato: base.codigo,
                revision_formato: base.revision,
                fecha_emision: base.fechaEmision,
                fecha_revision: base.fechaRevision,
                nombre_documento: base.nombreDocumento,
            },
            {
                preserveScroll: true,
                onStart: () => setGuardando(true),
                onFinish: () => setGuardando(false),
                onError: (errores) => toast.error(Object.values(errores)[0] ?? 'No se pudo guardar el comodato.'),
            },
        );
    };

    const alternar = (id: number, marcado: boolean) =>
        setIncluidas((actual) => (marcado ? [...actual, id].slice(0, MAX_EQUIPOS) : actual.filter((x) => x !== id)));

    const verEnHistorial = (folio: string) => {
        setBusquedaHistorial(folio);
        setVista('historial');
    };

    return (
        <>
            <Head title="Comodatos" />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Comodatos de equipo"
                    description="Genera, registra y da seguimiento a los comodatos de las asignaciones de equipo, con la plantilla y nomenclatura de cada empresa."
                    actions={
                        vista === 'generar' && (
                            <Button onClick={generar} disabled={!datos || conComodato.length > 0 || guardando}>
                                {guardando ? <Spinner /> : <Printer />}
                                Guardar y generar formato
                            </Button>
                        )
                    }
                />

                <div className="inline-flex w-fit rounded-lg border bg-muted/40 p-1 text-sm">
                    <BotonVista activo={vista === 'generar'} onClick={() => setVista('generar')}>
                        <FileText className="size-4" />
                        Generar
                    </BotonVista>
                    <BotonVista activo={vista === 'historial'} onClick={() => setVista('historial')}>
                        <History className="size-4" />
                        Historial
                        <span className="rounded-full bg-muted px-1.5 text-xs text-muted-foreground">{historial.length}</span>
                    </BotonVista>
                </div>

                {vista === 'generar' ? (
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
                                                {a.comodato && <EtiquetaEstatus estatus={a.comodato.estatus} corta />}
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
                                                {a.comodato && <span className="ml-auto font-mono text-xs text-muted-foreground">{a.comodato.folio}</span>}
                                            </label>
                                        ))}
                                    </div>
                                )}

                                {conComodato.length > 0 && (
                                    <div className="space-y-1 rounded-md border border-amber-500/30 bg-amber-500/5 p-2 text-xs text-amber-700 dark:text-amber-400">
                                        {conComodato.map((a) => (
                                            <p key={a.id} className="flex gap-2">
                                                <AlertTriangle className="size-4 shrink-0" />
                                                <span>
                                                    {a.equipo.etiqueta} ya tiene el comodato{' '}
                                                    <button
                                                        type="button"
                                                        className="font-mono font-medium underline underline-offset-2"
                                                        onClick={() => verEnHistorial(a.comodato!.folio)}
                                                    >
                                                        {a.comodato!.folio}
                                                    </button>
                                                    . Reimprímelo desde el historial, o cancélalo para generar uno nuevo.
                                                </span>
                                            </p>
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
                                    Código {base.codigo} · Rev. {base.revision} · Emisión {base.fechaEmision}. Folio: CMD-{plantilla}-
                                    {(fecha || new Date().toISOString()).slice(0, 4)}-0001, consecutivo por empresa y año.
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
                                    <Campo label="Entrega">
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
                                {datos && <span className="text-xs text-muted-foreground">Carta · 1 hoja · el folio se asigna al guardar</span>}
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
                ) : (
                    <Historial
                        historial={historial}
                        busqueda={busquedaHistorial}
                        setBusqueda={setBusquedaHistorial}
                        onReimprimir={(c) => setImpresion(datosDesdeHistorial(c))}
                    />
                )}
            </div>

            {impresion &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div id="comodato-impresion">
                        <ComodatoDocumento datos={impresion} />
                    </div>,
                    document.body,
                )}
        </>
    );
}

// ---------------------------------------------------------------------------
// Historial
// ---------------------------------------------------------------------------

function Historial({
    historial,
    busqueda,
    setBusqueda,
    onReimprimir,
}: {
    historial: ComodatoHistorial[];
    busqueda: string;
    setBusqueda: (valor: string) => void;
    onReimprimir: (c: ComodatoHistorial) => void;
}) {
    const [estatus, setEstatus] = useState<'todos' | EstatusComodato>('todos');
    const [subiendo, setSubiendo] = useState<ComodatoHistorial | null>(null);
    const [cancelando, setCancelando] = useState<ComodatoHistorial | null>(null);

    const filtrados = useMemo(() => {
        const t = busqueda.trim().toLowerCase();

        return historial.filter(
            (c) =>
                (estatus === 'todos' || c.estatus === estatus) &&
                (t === '' ||
                    [c.folio, c.empleado.nombre, c.empleado.clave, ...c.equipos, ...c.asignaciones]
                        .filter(Boolean)
                        .join(' ')
                        .toLowerCase()
                        .includes(t)),
        );
    }, [historial, busqueda, estatus]);

    const pendientes = historial.filter((c) => c.estatus === 'generado').length;

    return (
        <Card className="gap-0 py-0">
            <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center">
                <div className="relative flex-1">
                    <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        placeholder="Buscar por folio CMD, colaborador, clave, etiqueta o folio de asignación"
                        className="pl-9"
                    />
                </div>
                <Select value={estatus} onValueChange={(v) => setEstatus(v as typeof estatus)}>
                    <SelectTrigger className="w-full lg:w-48">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="todos">Todos los estatus</SelectItem>
                        <SelectItem value="generado">Pendientes de firma ({pendientes})</SelectItem>
                        <SelectItem value="firmado">Firmados</SelectItem>
                        <SelectItem value="cancelado">Cancelados</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground uppercase">
                            <th className="px-4 py-3 font-medium">Folio</th>
                            <th className="px-4 py-3 font-medium">Colaborador</th>
                            <th className="px-4 py-3 font-medium">Equipos</th>
                            <th className="hidden px-4 py-3 font-medium md:table-cell">Generado</th>
                            <th className="px-4 py-3 font-medium">Estatus</th>
                            <th className="px-4 py-3 text-right font-medium">Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtrados.map((c) => (
                            <tr key={c.id} className={cn('border-b last:border-0 hover:bg-muted/30', c.estatus === 'cancelado' && 'text-muted-foreground')}>
                                <td className="px-4 py-3 whitespace-nowrap">
                                    <p className="font-mono text-xs font-medium">{c.folio}</p>
                                    <p className="text-xs text-muted-foreground">{c.codigo_formato}</p>
                                </td>
                                <td className="px-4 py-3">
                                    <p className="font-medium text-foreground">{c.empleado.nombre ?? '—'}</p>
                                    <p className="font-mono text-xs text-muted-foreground">{c.empleado.clave}</p>
                                </td>
                                <td className="px-4 py-3">
                                    <p className="font-mono text-xs">{c.equipos.join(', ')}</p>
                                    <p className="font-mono text-xs text-muted-foreground">{c.asignaciones.join(', ')}</p>
                                </td>
                                <td className="hidden px-4 py-3 whitespace-nowrap md:table-cell">
                                    <p className="tabular-nums">{formatoFecha(c.fecha)}</p>
                                    {c.generado_por && <p className="text-xs text-muted-foreground">por {c.generado_por}</p>}
                                </td>
                                <td className="px-4 py-3">
                                    {c.estatus === 'cancelado' ? (
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <span tabIndex={0}>
                                                    <EtiquetaEstatus estatus={c.estatus} />
                                                </span>
                                            </TooltipTrigger>
                                            <TooltipContent className="max-w-64">
                                                {c.cancelado_at ? formatoFecha(c.cancelado_at) : ''}
                                                {c.cancelado_por ? ` · ${c.cancelado_por}` : ''}
                                                {c.motivo_cancelacion ? ` · ${c.motivo_cancelacion}` : ''}
                                            </TooltipContent>
                                        </Tooltip>
                                    ) : (
                                        <EtiquetaEstatus estatus={c.estatus} />
                                    )}
                                    {c.fecha_firma && <p className="mt-0.5 text-xs text-muted-foreground">Firma: {formatoFecha(c.fecha_firma)}</p>}
                                </td>
                                <td className="px-4 py-3">
                                    <div className="flex justify-end gap-1.5">
                                        <Accion etiqueta="Reimprimir" onClick={() => onReimprimir(c)}>
                                            <Printer />
                                        </Accion>
                                        {c.tiene_archivo && (
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <Button variant="outline" size="sm" asChild>
                                                        <a href={`/activos-ti/comodatos/${encodeURIComponent(c.folio)}/archivo`} target="_blank" rel="noreferrer">
                                                            <FileCheck2 />
                                                            <span className="sr-only">Ver PDF firmado</span>
                                                        </a>
                                                    </Button>
                                                </TooltipTrigger>
                                                <TooltipContent>Ver PDF firmado</TooltipContent>
                                            </Tooltip>
                                        )}
                                        {c.estatus !== 'cancelado' && (
                                            <>
                                                <Accion etiqueta={c.tiene_archivo ? 'Reemplazar PDF firmado' : 'Subir PDF firmado'} onClick={() => setSubiendo(c)}>
                                                    <FileUp />
                                                </Accion>
                                                <Accion etiqueta="Cancelar comodato" onClick={() => setCancelando(c)}>
                                                    <Ban />
                                                </Accion>
                                            </>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {filtrados.length === 0 && (
                            <tr>
                                <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                                    {historial.length === 0 ? 'Todavía no se ha generado ningún comodato.' : 'No hay comodatos que coincidan.'}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="border-t px-4 py-3 text-xs text-muted-foreground">
                Mostrando {filtrados.length} de {historial.length} comodatos · {pendientes} pendientes de firma
            </div>

            <SubirFirmadoDialog comodato={subiendo} alCerrar={() => setSubiendo(null)} />
            <CancelarComodatoDialog comodato={cancelando} alCerrar={() => setCancelando(null)} />
        </Card>
    );
}

const ESTATUS: Record<EstatusComodato, { nombre: string; corto: string; tono: string }> = {
    generado: { nombre: 'Pendiente de firma', corto: 'Sin firma', tono: 'warning' },
    firmado: { nombre: 'Firmado', corto: 'Firmado', tono: 'success' },
    cancelado: { nombre: 'Cancelado', corto: 'Cancelado', tono: 'danger' },
};

export function EtiquetaEstatus({ estatus, corta = false }: { estatus: EstatusComodato; corta?: boolean }) {
    const info = ESTATUS[estatus];

    return (
        <span
            className={cn(
                'inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset',
                claseTono(info.tono),
            )}
        >
            {corta ? info.corto : info.nombre}
        </span>
    );
}

function Accion({ etiqueta, onClick, children }: { etiqueta: string; onClick: () => void; children: ReactNode }) {
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <Button variant="outline" size="sm" onClick={onClick}>
                    {children}
                    <span className="sr-only">{etiqueta}</span>
                </Button>
            </TooltipTrigger>
            <TooltipContent>{etiqueta}</TooltipContent>
        </Tooltip>
    );
}

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------

/** Reconstruye el formato tal como se imprimió, a partir de la copia guardada. */
function datosDesdeHistorial(c: ComodatoHistorial): DatosComodato {
    const { plantilla, ...resto } = c.datos;

    return {
        ...resto,
        folio: c.folio,
        plantilla: { ...PLANTILLAS[plantilla.clave], ...plantilla },
    };
}

/** Espera a que carguen los logos y abre la impresión con un nombre de archivo útil. */
async function imprimirDocumento(datos: DatosComodato) {
    const imagenes = Array.from(document.querySelectorAll<HTMLImageElement>('#comodato-impresion img'));
    await Promise.all(imagenes.map((img) => (img.complete ? null : img.decode().catch(() => null))));

    const empleado = datos.asignaciones[0]?.empleado;
    const anterior = document.title;
    document.title = [datos.folio, datos.asignaciones.map((a) => a.equipo.etiqueta).join(' '), empleado?.nombre].filter(Boolean).join(' ');
    window.addEventListener('afterprint', () => (document.title = anterior), { once: true });
    window.print();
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

function BotonVista({ activo, onClick, children }: { activo: boolean; onClick: () => void; children: ReactNode }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={cn(
                'inline-flex items-center gap-2 rounded-md px-3 py-1.5 font-medium transition-colors',
                activo ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground',
            )}
        >
            {children}
        </button>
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
