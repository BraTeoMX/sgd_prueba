import { Head, router } from '@inertiajs/react';
import { ArrowDown, ArrowUp, Copy, FileCheck2, FileText, FileUp, History, Plus, Printer, RefreshCw, Search, Trash2 } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'sonner';
import RequisicionDocumento from '@/components/compras/requisicion-documento';
import type { DatosRequisicion } from '@/components/compras/requisicion-documento';
import { EstatusRequisicionDialog, SubirFirmadoRequisicionDialog } from '@/components/compras/requisicion-dialogs';
import { textareaClass } from '@/components/sgd/form-styles';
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
import { formatoFecha, hoyISO } from '@/lib/formato';
import { plantillaDeEmpresa } from '@/lib/plantillas-comodato';
import type { ClavePlantilla } from '@/lib/plantillas-comodato';
import { PLANTILLAS_REQUISICION } from '@/lib/plantillas-requisicion';
import { cn } from '@/lib/utils';
import { ESTATUS_REQUISICION, PRIORIDADES, UNIDADES } from '@/types/requisiciones';
import type {
    EmpleadoRequisicion,
    EquipoInventario,
    EstatusRequisicion,
    Firma,
    ModeloCatalogo,
    PartidaFormato,
    Prioridad,
    RequisicionHistorial,
} from '@/types/requisiciones';

type EmpresaReq = { id: number; nombre: string; razon_social: string | null; rfc: string | null; prefijo: string };

/** Partida en edición (los campos numéricos como texto para los inputs). */
type PartidaEdicion = {
    clave: number;
    cantidad: string;
    unidad: string;
    descripcion: string;
    modelo_id: string;
    equipo_reemplazo_id: string;
    destino: string;
    proveedor_id: string;
    proveedor_texto: string;
    precio_unitario: string;
    enlace: string;
    detalles: boolean;
};

/** Firma en edición; "vinculo" la llena con la persona elegida hasta que se edite a mano. */
type FirmaEdicion = Firma & { clave: number; vinculo?: 'solicitante' | 'elabora' };

const NINGUNO = '_';
const OTRO = 'otro';
const CLAVE_ELABORA = 'sgd.requisiciones.elabora';
let siguiente = 1;

const partidaVacia = (): PartidaEdicion => ({
    clave: siguiente++,
    cantidad: '1',
    unidad: 'Pieza',
    descripcion: '',
    modelo_id: NINGUNO,
    equipo_reemplazo_id: NINGUNO,
    destino: '',
    proveedor_id: NINGUNO,
    proveedor_texto: '',
    precio_unitario: '',
    enlace: '',
    detalles: false,
});

const firmasPorDefecto = (): FirmaEdicion[] => [
    { clave: siguiente++, rol: 'Solicita', nombre: '', puesto: '', vinculo: 'solicitante' },
    { clave: siguiente++, rol: 'Elabora', nombre: '', puesto: '', vinculo: 'elabora' },
    { clave: siguiente++, rol: 'Autoriza', nombre: '', puesto: 'Gerente General' },
    { clave: siguiente++, rol: 'Recibe', nombre: '', puesto: 'Almacén' },
];

const leerElabora = (): string => {
    try {
        return window.localStorage.getItem(CLAVE_ELABORA) ?? '';
    } catch {
        return '';
    }
};

export default function Requisiciones({
    empleados,
    empresas,
    areas,
    modelos,
    equipos,
    proveedores,
    historial,
    buscar,
}: {
    empleados: EmpleadoRequisicion[];
    empresas: EmpresaReq[];
    areas: string[];
    modelos: ModeloCatalogo[];
    equipos: EquipoInventario[];
    proveedores: { id: number; nombre: string }[];
    historial: RequisicionHistorial[];
    buscar: string | null;
}) {
    const [vista, setVista] = useState<'nueva' | 'historial'>(buscar ? 'historial' : 'nueva');
    const [busquedaHistorial, setBusquedaHistorial] = useState(buscar ?? '');

    // ---- Asistente ----
    const [plantilla, setPlantilla] = useState<ClavePlantilla>('7M');
    const [elaboraId, setElaboraId] = useState('');
    const [otraPersona, setOtraPersona] = useState(false);
    const [solicitanteId, setSolicitanteId] = useState('');
    const [areaSolicitante, setAreaSolicitante] = useState('');
    const [partidas, setPartidas] = useState<PartidaEdicion[]>(() => [partidaVacia()]);
    const [fecha, setFecha] = useState(hoyISO());
    const [fechaRequerida, setFechaRequerida] = useState('');
    const [prioridad, setPrioridad] = useState<Prioridad>('normal');
    const [justificacion, setJustificacion] = useState('');
    const [observaciones, setObservaciones] = useState('');
    const [mostrarPrecios, setMostrarPrecios] = useState(false);
    const [firmas, setFirmas] = useState<FirmaEdicion[]>(firmasPorDefecto);
    const [guardando, setGuardando] = useState(false);

    // ---- Impresión ----
    const [impresion, setImpresion] = useState<DatosRequisicion | null>(null);
    const [porImprimir, setPorImprimir] = useState<string | null>(null);

    const empleadoPorId = useMemo(() => new Map(empleados.map((e) => [String(e.id), e])), [empleados]);

    // Recuerda quién elabora (normalmente tú) en este navegador.
    useEffect(() => {
        const guardado = leerElabora();

        if (guardado && empleadoPorId.has(guardado)) {
            setElaboraId(guardado);
        }
    }, []);

    const elegirElabora = (id: string) => {
        setElaboraId(id);

        try {
            window.localStorage.setItem(CLAVE_ELABORA, id);
        } catch {
            // Sin almacenamiento disponible: solo no se recuerda.
        }

        const e = empleadoPorId.get(id);
        const sugerida = plantillaDeEmpresa(empresas.find((x) => x.id === e?.empresa_id));

        if (sugerida) {
            setPlantilla(sugerida);
        }
    };

    const elabora = empleadoPorId.get(elaboraId);
    const solicitante = otraPersona ? empleadoPorId.get(solicitanteId) : elabora;

    useEffect(() => {
        setAreaSolicitante(solicitante?.area ?? '');
    }, [solicitante?.id]);

    // Se imprime en cuanto la requisición recién guardada llega al historial.
    useEffect(
        () =>
            router.on('flash', (evento) => {
                const folio = (evento as CustomEvent).detail?.flash?.requisicion_generada;

                if (folio) {
                    setPorImprimir(String(folio));
                }
            }),
        [],
    );

    useEffect(() => {
        const guardada = porImprimir ? historial.find((r) => r.folio === porImprimir) : undefined;

        if (guardada) {
            setPorImprimir(null);
            reiniciar();
            setVista('historial');
            setBusquedaHistorial(guardada.folio);
            setImpresion(datosDesdeHistorial(guardada));
        }
    }, [porImprimir, historial]);

    useEffect(() => {
        if (impresion) {
            void imprimir(impresion);
        }
    }, [impresion]);

    const base = PLANTILLAS_REQUISICION[plantilla];
    const empresa = empresas.find((e) => plantillaDeEmpresa(e) === plantilla);

    const persona = (e: EmpleadoRequisicion | undefined) => ({
        id: e?.id ?? 0,
        clave: e?.clave ?? null,
        nombre: e?.nombre ?? '________________',
        puesto: e?.puesto ?? null,
        area: e?.area ?? null,
    });

    /** Firmas finales: las vinculadas toman nombre y puesto de la persona; si solicita y elabora es la misma, se juntan. */
    const firmasFinales: Firma[] = useMemo(() => {
        const misma = !otraPersona || solicitante?.id === elabora?.id;
        const resueltas = firmas.map((f) => {
            const p = f.vinculo === 'solicitante' ? solicitante : f.vinculo === 'elabora' ? elabora : undefined;

            return f.vinculo ? { ...f, nombre: p?.nombre ?? '', puesto: [p?.puesto, p?.area].filter(Boolean).join(' · ') } : f;
        });

        return resueltas
            .filter((f, i) => !(misma && f.vinculo === 'elabora' && resueltas.some((g, j) => j < i && g.vinculo === 'solicitante')))
            .map((f) => ({
                rol: misma && f.vinculo === 'solicitante' && resueltas.some((g) => g.vinculo === 'elabora') ? 'Solicita y elabora' : f.rol,
                nombre: f.nombre,
                puesto: f.puesto,
            }));
    }, [firmas, solicitante, elabora, otraPersona]);

    const proveedorPorId = useMemo(() => new Map(proveedores.map((p) => [String(p.id), p.nombre])), [proveedores]);
    const equipoPorId = useMemo(() => new Map(equipos.map((e) => [String(e.id), e])), [equipos]);

    const partidasFormato: PartidaFormato[] = partidas
        .filter((p) => p.descripcion.trim())
        .map((p, i) => ({
            orden: i + 1,
            cantidad: Number(p.cantidad) || 0,
            unidad: p.unidad || 'Pieza',
            descripcion: p.descripcion.trim(),
            modelo_id: p.modelo_id === NINGUNO ? null : Number(p.modelo_id),
            equipo_reemplazo_id: p.equipo_reemplazo_id === NINGUNO ? null : Number(p.equipo_reemplazo_id),
            reemplazo: p.equipo_reemplazo_id === NINGUNO ? null : (equipoPorId.get(p.equipo_reemplazo_id)?.etiqueta ?? null),
            destino: p.destino.trim() || null,
            proveedor_id: p.proveedor_id === NINGUNO || p.proveedor_id === OTRO ? null : Number(p.proveedor_id),
            proveedor:
                p.proveedor_id === OTRO ? p.proveedor_texto.trim() || null : p.proveedor_id === NINGUNO ? null : (proveedorPorId.get(p.proveedor_id) ?? null),
            proveedor_texto: p.proveedor_id === OTRO ? p.proveedor_texto.trim() || null : null,
            precio_unitario: mostrarPrecios && p.precio_unitario !== '' ? Number(p.precio_unitario) : null,
            enlace: p.enlace.trim() || null,
        }));

    const datos: DatosRequisicion = {
        folio: null,
        plantilla: base,
        razonSocial: empresa?.razon_social || base.razonSocial,
        rfc: empresa?.rfc ?? null,
        fecha,
        fechaRequerida: fechaRequerida || null,
        prioridad,
        elabora: persona(elabora),
        solicitante: persona(solicitante),
        areaSolicitante: areaSolicitante.trim() || null,
        justificacion: justificacion.trim() || '________________',
        observaciones: observaciones.trim() || null,
        mostrarPrecios,
        firmas: firmasFinales,
        partidas: partidasFormato,
    };

    const faltantes = [
        !elabora && 'quién elabora',
        otraPersona && !solicitante && 'quién solicita',
        partidasFormato.length === 0 && 'al menos una partida con descripción',
        partidasFormato.some((p) => p.cantidad <= 0) && 'cantidades mayores a cero',
        !justificacion.trim() && 'la justificación',
        firmasFinales.length === 0 && 'al menos una firma',
    ].filter(Boolean) as string[];

    const generar = () => {
        if (faltantes.length > 0) {
            toast.error(`Falta: ${faltantes.join(', ')}.`);

            return;
        }

        router.post(
            '/compras/requisiciones',
            {
                plantilla,
                empresa_id: empresa?.id ?? null,
                razon_social: datos.razonSocial,
                rfc: datos.rfc,
                codigo_formato: base.codigo,
                revision_formato: base.revision,
                fecha_emision: base.fechaEmision,
                fecha_revision: base.fechaRevision,
                nombre_documento: base.nombreDocumento,
                elabora_empleado_id: elabora!.id,
                solicitante_empleado_id: solicitante!.id,
                area_solicitante: datos.areaSolicitante,
                fecha,
                fecha_requerida: fechaRequerida || null,
                prioridad,
                justificacion: justificacion.trim(),
                observaciones: datos.observaciones,
                mostrar_precios: mostrarPrecios,
                firmas: firmasFinales,
                partidas: partidasFormato.map((p) => ({
                    cantidad: p.cantidad,
                    unidad: p.unidad,
                    descripcion: p.descripcion,
                    modelo_id: p.modelo_id,
                    equipo_reemplazo_id: p.equipo_reemplazo_id,
                    destino: p.destino,
                    proveedor_id: p.proveedor_id,
                    proveedor_texto: p.proveedor_texto,
                    precio_unitario: p.precio_unitario,
                    enlace: p.enlace,
                })),
            },
            {
                preserveScroll: true,
                onStart: () => setGuardando(true),
                onFinish: () => setGuardando(false),
                onError: (errores) => toast.error(Object.values(errores)[0] ?? 'No se pudo guardar la requisición.'),
            },
        );
    };

    function reiniciar() {
        setPartidas([partidaVacia()]);
        setJustificacion('');
        setObservaciones('');
        setFechaRequerida('');
        setPrioridad('normal');
        setFecha(hoyISO());
        setOtraPersona(false);
        setSolicitanteId('');
        setFirmas(firmasPorDefecto());
    }

    /** Carga una requisición del historial en el asistente como nueva (otro folio). */
    const duplicar = (r: RequisicionHistorial) => {
        const d = r.datos;
        setPlantilla(d.plantilla.clave);
        setOtraPersona(d.solicitante.id !== d.elabora.id);
        setSolicitanteId(String(d.solicitante.id));
        setPrioridad(d.prioridad);
        setJustificacion(d.justificacion);
        setObservaciones(d.observaciones ?? '');
        setMostrarPrecios(d.mostrarPrecios);
        setFecha(hoyISO());
        setFechaRequerida('');
        setPartidas(
            d.partidas.map((p) => ({
                ...partidaVacia(),
                cantidad: String(p.cantidad),
                unidad: p.unidad,
                descripcion: p.descripcion,
                modelo_id: p.modelo_id ? String(p.modelo_id) : NINGUNO,
                equipo_reemplazo_id: p.equipo_reemplazo_id ? String(p.equipo_reemplazo_id) : NINGUNO,
                destino: p.destino ?? '',
                proveedor_id: p.proveedor_id ? String(p.proveedor_id) : p.proveedor_texto ? OTRO : NINGUNO,
                proveedor_texto: p.proveedor_texto ?? '',
                precio_unitario: p.precio_unitario !== null ? String(p.precio_unitario) : '',
                enlace: p.enlace ?? '',
            })),
        );
        setVista('nueva');
        toast.success(`Se copió ${r.folio}. Revisa los datos y genera la nueva requisición.`);
    };

    const sugerenciasDestino = useMemo(
        () => Array.from(new Set(['Stock de Sistemas', 'Varios colaboradores', ...areas, ...empleados.map((e) => e.nombre)])),
        [areas, empleados],
    );

    const actualizar = (clave: number, cambios: Partial<PartidaEdicion>) =>
        setPartidas((ps) => ps.map((p) => (p.clave === clave ? { ...p, ...cambios } : p)));

    const mover = (i: number, delta: number) =>
        setPartidas((ps) => {
            const copia = [...ps];
            const [p] = copia.splice(i, 1);
            copia.splice(i + delta, 0, p);

            return copia;
        });

    return (
        <>
            <Head title="Requisiciones" />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Requisiciones de compra"
                    description="Genera la requisición con la plantilla y nomenclatura de cada empresa (FOAL-01), da seguimiento a su autorización y guarda el PDF firmado."
                    actions={
                        vista === 'nueva' && (
                            <Button onClick={generar} disabled={guardando}>
                                {guardando ? <Spinner /> : <Printer />}
                                Guardar y generar formato
                            </Button>
                        )
                    }
                />

                <div className="inline-flex w-fit rounded-lg border bg-muted/40 p-1 text-sm">
                    <BotonVista activo={vista === 'nueva'} onClick={() => setVista('nueva')}>
                        <FileText className="size-4" />
                        Nueva requisición
                    </BotonVista>
                    <BotonVista activo={vista === 'historial'} onClick={() => setVista('historial')}>
                        <History className="size-4" />
                        Historial
                        <span className="rounded-full bg-muted px-1.5 text-xs text-muted-foreground">{historial.length}</span>
                    </BotonVista>
                </div>

                {vista === 'nueva' ? (
                    <div className="grid gap-6 2xl:grid-cols-[minmax(0,560px)_1fr]">
                        <div className="flex min-w-0 flex-col gap-4">
                            {/* 1. Empresa */}
                            <Card className="gap-3 p-4">
                                <Paso numero={1} titulo="Empresa que solicita la compra" />
                                <div className="grid grid-cols-2 gap-2">
                                    {Object.values(PLANTILLAS_REQUISICION).map((p) => (
                                        <button
                                            key={p.clave}
                                            type="button"
                                            onClick={() => setPlantilla(p.clave)}
                                            className={cn(
                                                'flex items-center gap-3 rounded-md border p-3 text-left text-sm transition-colors',
                                                plantilla === p.clave ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'hover:bg-muted/50',
                                            )}
                                        >
                                            <img src={p.logo} alt="" className="h-8 w-14 object-contain" />
                                            <span>
                                                <span className="block font-medium">{p.etiqueta}</span>
                                                <span className="font-mono text-xs text-muted-foreground">{p.codigo}</span>
                                            </span>
                                        </button>
                                    ))}
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    Rev. {base.revision} · emisión {base.fechaEmision} · folio REQ-{plantilla}-{fecha.slice(0, 4)}-0001 (consecutivo por
                                    empresa y año).
                                </p>
                            </Card>

                            {/* 2. Personas */}
                            <Card className="gap-3 p-4">
                                <Paso numero={2} titulo="¿Quién elabora y quién solicita?" />
                                <Campo label="Elabora (gestiona la requisición)">
                                    <SelectorEmpleado empleados={empleados} valor={elaboraId} onChange={elegirElabora} />
                                    <p className="text-xs text-muted-foreground">Se recuerda en este navegador para la próxima vez.</p>
                                </Campo>
                                <label className="flex items-center gap-2 text-sm">
                                    <Checkbox checked={otraPersona} onCheckedChange={(v) => setOtraPersona(v === true)} />
                                    La solicita otra persona u otra área (yo solo la gestiono)
                                </label>
                                {otraPersona && (
                                    <Campo label="Solicita">
                                        <SelectorEmpleado empleados={empleados} valor={solicitanteId} onChange={setSolicitanteId} />
                                    </Campo>
                                )}
                                <Campo label="Área solicitante">
                                    <Input value={areaSolicitante} onChange={(e) => setAreaSolicitante(e.target.value)} list="req-areas" maxLength={100} />
                                    <datalist id="req-areas">
                                        {areas.map((a) => (
                                            <option key={a} value={a} />
                                        ))}
                                    </datalist>
                                </Campo>
                            </Card>

                            {/* 3. Partidas */}
                            <Card className="gap-3 p-4">
                                <div className="flex items-center justify-between gap-2">
                                    <Paso numero={3} titulo={`Partidas (${partidasFormato.length})`} />
                                    <label className="flex items-center gap-2 text-xs text-muted-foreground">
                                        <Checkbox checked={mostrarPrecios} onCheckedChange={(v) => setMostrarPrecios(v === true)} />
                                        Incluir precios estimados
                                    </label>
                                </div>

                                <datalist id="req-destinos">
                                    {sugerenciasDestino.map((s) => (
                                        <option key={s} value={s} />
                                    ))}
                                </datalist>
                                <datalist id="req-unidades">
                                    {UNIDADES.map((u) => (
                                        <option key={u} value={u} />
                                    ))}
                                </datalist>

                                {partidas.map((p, i) => (
                                    <div key={p.clave} className="space-y-2 rounded-md border p-3">
                                        <div className="flex items-center gap-2">
                                            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium">{i + 1}</span>
                                            <Select
                                                value={p.modelo_id}
                                                onValueChange={(v) => {
                                                    const m = modelos.find((x) => String(x.id) === v);
                                                    actualizar(p.clave, {
                                                        modelo_id: v,
                                                        ...(m ? { descripcion: [m.tipo, m.marca, m.nombre].filter(Boolean).join(' ') } : {}),
                                                    });
                                                }}
                                            >
                                                <SelectTrigger className="h-8 flex-1 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value={NINGUNO}>Escribir a mano (sin catálogo)</SelectItem>
                                                    {modelos.map((m) => (
                                                        <SelectItem key={m.id} value={String(m.id)}>
                                                            {[m.tipo, m.marca, m.nombre].filter(Boolean).join(' · ')}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <BotonIcono etiqueta="Subir" onClick={() => mover(i, -1)} disabled={i === 0}>
                                                <ArrowUp />
                                            </BotonIcono>
                                            <BotonIcono etiqueta="Bajar" onClick={() => mover(i, 1)} disabled={i === partidas.length - 1}>
                                                <ArrowDown />
                                            </BotonIcono>
                                            <BotonIcono
                                                etiqueta="Duplicar"
                                                onClick={() => setPartidas((ps) => [...ps.slice(0, i + 1), { ...p, clave: siguiente++ }, ...ps.slice(i + 1)])}
                                            >
                                                <Copy />
                                            </BotonIcono>
                                            <BotonIcono
                                                etiqueta="Quitar"
                                                onClick={() => setPartidas((ps) => (ps.length === 1 ? [partidaVacia()] : ps.filter((x) => x.clave !== p.clave)))}
                                            >
                                                <Trash2 />
                                            </BotonIcono>
                                        </div>

                                        <textarea
                                            value={p.descripcion}
                                            onChange={(e) => actualizar(p.clave, { descripcion: e.target.value })}
                                            rows={2}
                                            maxLength={500}
                                            className={cn(textareaClass, 'min-h-14')}
                                            placeholder="Descripción: qué se necesita, características, medidas, color…"
                                        />

                                        <div className="grid grid-cols-[80px_110px_1fr] gap-2">
                                            <Input
                                                type="number"
                                                min="0.01"
                                                step="any"
                                                value={p.cantidad}
                                                onChange={(e) => actualizar(p.clave, { cantidad: e.target.value })}
                                                aria-label="Cantidad"
                                            />
                                            <Input
                                                value={p.unidad}
                                                onChange={(e) => actualizar(p.clave, { unidad: e.target.value })}
                                                list="req-unidades"
                                                maxLength={20}
                                                aria-label="Unidad"
                                            />
                                            <Input
                                                value={p.destino}
                                                onChange={(e) => actualizar(p.clave, { destino: e.target.value })}
                                                list="req-destinos"
                                                maxLength={150}
                                                placeholder="Para (persona, área o stock)"
                                            />
                                        </div>

                                        {mostrarPrecios && (
                                            <Input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={p.precio_unitario}
                                                onChange={(e) => actualizar(p.clave, { precio_unitario: e.target.value })}
                                                placeholder="Precio unitario estimado (sin IVA)"
                                                className="sm:max-w-64"
                                            />
                                        )}

                                        <button
                                            type="button"
                                            onClick={() => actualizar(p.clave, { detalles: !p.detalles })}
                                            className="text-xs text-muted-foreground hover:text-foreground hover:underline"
                                        >
                                            {p.detalles ? 'Ocultar' : 'Más datos:'} reemplazo, proveedor sugerido, liga
                                        </button>

                                        {p.detalles && (
                                            <div className="grid gap-2 sm:grid-cols-2">
                                                <Campo label="Reemplaza a (equipo del inventario)">
                                                    <Select value={p.equipo_reemplazo_id} onValueChange={(v) => actualizar(p.clave, { equipo_reemplazo_id: v })}>
                                                        <SelectTrigger className="h-8 text-xs">
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value={NINGUNO}>No reemplaza a ninguno</SelectItem>
                                                            {equipos.map((e) => (
                                                                <SelectItem key={e.id} value={String(e.id)}>
                                                                    {e.etiqueta} · {e.descripcion}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                </Campo>
                                                <Campo label="Proveedor sugerido">
                                                    <Select value={p.proveedor_id} onValueChange={(v) => actualizar(p.clave, { proveedor_id: v })}>
                                                        <SelectTrigger className="h-8 text-xs">
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value={NINGUNO}>Sin proveedor sugerido</SelectItem>
                                                            {proveedores.map((x) => (
                                                                <SelectItem key={x.id} value={String(x.id)}>
                                                                    {x.nombre}
                                                                </SelectItem>
                                                            ))}
                                                            <SelectItem value={OTRO}>Otro (escribir)…</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                    {p.proveedor_id === OTRO && (
                                                        <Input
                                                            value={p.proveedor_texto}
                                                            onChange={(e) => actualizar(p.clave, { proveedor_texto: e.target.value })}
                                                            maxLength={120}
                                                            placeholder="Nombre del proveedor"
                                                            className="h-8 text-xs"
                                                        />
                                                    )}
                                                </Campo>
                                                <Campo label="Liga de referencia o cotización (no se imprime)" className="sm:col-span-2">
                                                    <Input
                                                        value={p.enlace}
                                                        onChange={(e) => actualizar(p.clave, { enlace: e.target.value })}
                                                        maxLength={500}
                                                        placeholder="https://…"
                                                        className="h-8 text-xs"
                                                    />
                                                </Campo>
                                            </div>
                                        )}
                                    </div>
                                ))}

                                <Button variant="outline" size="sm" className="w-fit" onClick={() => setPartidas((ps) => [...ps, partidaVacia()])}>
                                    <Plus />
                                    Agregar partida
                                </Button>
                            </Card>

                            {/* 4. Datos y firmas */}
                            <Card className="gap-3 p-4">
                                <Paso numero={4} titulo="Datos generales y firmas" />
                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                    <Campo label="Fecha">
                                        <Input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
                                    </Campo>
                                    <Campo label="Se requiere para">
                                        <Input type="date" value={fechaRequerida} min={fecha} onChange={(e) => setFechaRequerida(e.target.value)} />
                                    </Campo>
                                    <Campo label="Prioridad" className="col-span-2 sm:col-span-1">
                                        <Select value={prioridad} onValueChange={(v) => setPrioridad(v as Prioridad)}>
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {Object.entries(PRIORIDADES).map(([valor, nombre]) => (
                                                    <SelectItem key={valor} value={valor}>
                                                        {nombre}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </Campo>
                                </div>
                                <Campo label="Justificación *">
                                    <textarea
                                        value={justificacion}
                                        onChange={(e) => setJustificacion(e.target.value)}
                                        rows={3}
                                        maxLength={1000}
                                        className={textareaClass}
                                        placeholder="¿Para qué se necesita? Reposición, nuevo ingreso, falla, proyecto…"
                                    />
                                </Campo>
                                <Campo label="Observaciones">
                                    <textarea
                                        value={observaciones}
                                        onChange={(e) => setObservaciones(e.target.value)}
                                        rows={2}
                                        maxLength={1000}
                                        className={textareaClass}
                                        placeholder="Lugar de entrega, condiciones, notas para Almacén…"
                                    />
                                </Campo>

                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <Label className="text-xs">Firmas ({firmas.length})</Label>
                                        <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setFirmas(firmasPorDefecto())}>
                                            <RefreshCw className="size-3.5" />
                                            Restablecer
                                        </Button>
                                    </div>
                                    {firmas.map((f, i) => {
                                        const p = f.vinculo === 'solicitante' ? solicitante : f.vinculo === 'elabora' ? elabora : undefined;

                                        return (
                                            <div key={f.clave} className="grid grid-cols-[110px_1fr_1fr_auto] gap-2">
                                                <Input
                                                    value={f.rol}
                                                    onChange={(e) => setFirmas((fs) => fs.map((x, j) => (j === i ? { ...x, rol: e.target.value } : x)))}
                                                    maxLength={40}
                                                    aria-label="Rol"
                                                    className="h-8 text-xs font-medium"
                                                />
                                                <Input
                                                    value={f.vinculo ? (p?.nombre ?? '') : f.nombre}
                                                    onChange={(e) =>
                                                        setFirmas((fs) =>
                                                            fs.map((x, j) =>
                                                                j === i
                                                                    ? { ...x, nombre: e.target.value, puesto: x.vinculo ? [p?.puesto, p?.area].filter(Boolean).join(' · ') : x.puesto, vinculo: undefined }
                                                                    : x,
                                                            ),
                                                        )
                                                    }
                                                    maxLength={120}
                                                    placeholder={f.vinculo ? 'Se llena con la persona elegida' : 'Nombre (opcional)'}
                                                    className="h-8 text-xs"
                                                />
                                                <Input
                                                    value={f.vinculo ? [p?.puesto, p?.area].filter(Boolean).join(' · ') : f.puesto}
                                                    onChange={(e) =>
                                                        setFirmas((fs) =>
                                                            fs.map((x, j) => (j === i ? { ...x, puesto: e.target.value, nombre: x.vinculo ? (p?.nombre ?? '') : x.nombre, vinculo: undefined } : x)),
                                                        )
                                                    }
                                                    maxLength={120}
                                                    placeholder="Puesto o área"
                                                    className="h-8 text-xs"
                                                />
                                                <BotonIcono etiqueta="Quitar firma" onClick={() => setFirmas((fs) => fs.filter((_, j) => j !== i))}>
                                                    <Trash2 />
                                                </BotonIcono>
                                            </div>
                                        );
                                    })}
                                    {firmas.length < 6 && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setFirmas((fs) => [...fs, { clave: siguiente++, rol: 'Vo. Bo.', nombre: '', puesto: '' }])}
                                        >
                                            <Plus />
                                            Agregar firma
                                        </Button>
                                    )}
                                    {(!otraPersona || solicitante?.id === elabora?.id) && (
                                        <p className="text-xs text-muted-foreground">
                                            Como solicita y elabora la misma persona, en el formato se juntan en una sola firma.
                                        </p>
                                    )}
                                </div>
                            </Card>
                        </div>

                        <Card className="min-w-0 gap-0 overflow-hidden bg-muted/40 py-0 2xl:sticky 2xl:top-4 2xl:self-start">
                            <div className="flex items-center justify-between border-b bg-card px-4 py-3 text-sm">
                                <span className="font-medium">Vista previa</span>
                                <span className="text-xs text-muted-foreground">
                                    {faltantes.length > 0 ? `Falta: ${faltantes.join(', ')}` : 'Lista para generar · el folio se asigna al guardar'}
                                </span>
                            </div>
                            <VistaPrevia>
                                <RequisicionDocumento datos={datos} />
                            </VistaPrevia>
                        </Card>
                    </div>
                ) : (
                    <Historial
                        historial={historial}
                        busqueda={busquedaHistorial}
                        setBusqueda={setBusquedaHistorial}
                        onReimprimir={(r) => setImpresion(datosDesdeHistorial(r))}
                        onDuplicar={duplicar}
                    />
                )}
            </div>

            {impresion &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div id="documento-impresion">
                        <RequisicionDocumento datos={impresion} />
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
    onDuplicar,
}: {
    historial: RequisicionHistorial[];
    busqueda: string;
    setBusqueda: (v: string) => void;
    onReimprimir: (r: RequisicionHistorial) => void;
    onDuplicar: (r: RequisicionHistorial) => void;
}) {
    const [estatus, setEstatus] = useState<'todos' | EstatusRequisicion>('todos');
    const [subiendo, setSubiendo] = useState<RequisicionHistorial | null>(null);
    const [cambiando, setCambiando] = useState<RequisicionHistorial | null>(null);

    const filtradas = useMemo(() => {
        const t = busqueda.trim().toLowerCase();

        return historial.filter(
            (r) =>
                (estatus === 'todos' || r.estatus === estatus) &&
                (t === '' ||
                    [
                        r.folio,
                        r.datos.solicitante.nombre,
                        r.datos.elabora.nombre,
                        r.datos.areaSolicitante,
                        r.datos.justificacion,
                        ...r.datos.partidas.flatMap((p) => [p.descripcion, p.destino, p.reemplazo]),
                    ]
                        .filter(Boolean)
                        .join(' ')
                        .toLowerCase()
                        .includes(t)),
        );
    }, [historial, busqueda, estatus]);

    const abiertas = (r: RequisicionHistorial) => r.estatus === 'en_autorizacion' || r.estatus === 'autorizada';

    return (
        <Card className="gap-0 py-0">
            <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center">
                <div className="relative flex-1">
                    <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        placeholder="Folio, solicitante, área, material o equipo que reemplaza"
                        className="pl-9"
                    />
                </div>
                <Select value={estatus} onValueChange={(v) => setEstatus(v as typeof estatus)}>
                    <SelectTrigger className="w-full lg:w-52">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="todos">Todos los estatus</SelectItem>
                        {Object.entries(ESTATUS_REQUISICION).map(([valor, e]) => (
                            <SelectItem key={valor} value={valor}>
                                {e.nombre} ({historial.filter((r) => r.estatus === valor).length})
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground uppercase">
                            <th className="px-4 py-3 font-medium">Folio</th>
                            <th className="px-4 py-3 font-medium">Solicita</th>
                            <th className="px-4 py-3 font-medium">Material</th>
                            <th className="hidden px-4 py-3 font-medium md:table-cell">Fecha</th>
                            <th className="px-4 py-3 font-medium">Estatus</th>
                            <th className="px-4 py-3 text-right font-medium">Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtradas.map((r) => {
                            const e = ESTATUS_REQUISICION[r.estatus];
                            const primera = r.datos.partidas[0];

                            return (
                                <tr key={r.id} className={cn('border-b last:border-0 hover:bg-muted/30', !abiertas(r) && r.estatus !== 'surtida' && 'text-muted-foreground')}>
                                    <td className="px-4 py-3 whitespace-nowrap">
                                        <p className="font-mono text-xs font-medium">{r.folio}</p>
                                        <p className="text-xs text-muted-foreground">{PRIORIDADES[r.prioridad]}</p>
                                    </td>
                                    <td className="px-4 py-3">
                                        <p className="font-medium text-foreground">{r.datos.solicitante.nombre}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {r.datos.areaSolicitante ?? r.datos.solicitante.area}
                                            {r.datos.solicitante.id !== r.datos.elabora.id ? ` · gestiona ${r.datos.elabora.nombre}` : ''}
                                        </p>
                                    </td>
                                    <td className="max-w-80 px-4 py-3">
                                        <p className="truncate">
                                            {primera ? `${primera.cantidad} ${primera.unidad} · ${primera.descripcion}` : '—'}
                                        </p>
                                        {r.partidas > 1 && <p className="text-xs text-muted-foreground">y {r.partidas - 1} partida(s) más</p>}
                                    </td>
                                    <td className="hidden px-4 py-3 whitespace-nowrap md:table-cell">
                                        <p className="tabular-nums">{formatoFecha(r.fecha)}</p>
                                        {r.generado_por && <p className="text-xs text-muted-foreground">por {r.generado_por}</p>}
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className={cn('inline-flex rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset', claseTono(e.tono))}>
                                            {e.nombre}
                                        </span>
                                        <p className="mt-0.5 max-w-48 truncate text-xs text-muted-foreground" title={r.motivo ?? undefined}>
                                            {r.estatus === 'surtida' && r.fecha_surtida && `el ${formatoFecha(r.fecha_surtida)}`}
                                            {r.estatus === 'autorizada' && r.fecha_autorizacion && `el ${formatoFecha(r.fecha_autorizacion)}`}
                                            {(r.estatus === 'rechazada' || r.estatus === 'cancelada') && r.motivo}
                                        </p>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex justify-end gap-1.5">
                                            <BotonIcono etiqueta="Reimprimir" onClick={() => onReimprimir(r)} variante="outline">
                                                <Printer />
                                            </BotonIcono>
                                            <BotonIcono etiqueta="Duplicar como nueva" onClick={() => onDuplicar(r)} variante="outline">
                                                <Copy />
                                            </BotonIcono>
                                            {r.tiene_archivo && (
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Button variant="outline" size="sm" asChild>
                                                            <a href={`/compras/requisiciones/${encodeURIComponent(r.folio)}/archivo`} target="_blank" rel="noreferrer">
                                                                <FileCheck2 />
                                                                <span className="sr-only">Ver PDF firmado</span>
                                                            </a>
                                                        </Button>
                                                    </TooltipTrigger>
                                                    <TooltipContent>Ver PDF firmado</TooltipContent>
                                                </Tooltip>
                                            )}
                                            {abiertas(r) && (
                                                <>
                                                    <BotonIcono etiqueta={r.tiene_archivo ? 'Reemplazar PDF firmado' : 'Subir PDF firmado'} onClick={() => setSubiendo(r)} variante="outline">
                                                        <FileUp />
                                                    </BotonIcono>
                                                    <Button variant="outline" size="sm" onClick={() => setCambiando(r)}>
                                                        Estatus
                                                    </Button>
                                                </>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                        {filtradas.length === 0 && (
                            <tr>
                                <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                                    {historial.length === 0 ? 'Todavía no se ha generado ninguna requisición.' : 'No hay requisiciones que coincidan.'}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="border-t px-4 py-3 text-xs text-muted-foreground">
                Mostrando {filtradas.length} de {historial.length} requisiciones · {historial.filter((r) => r.estatus === 'en_autorizacion').length} en
                autorización
            </div>

            <SubirFirmadoRequisicionDialog requisicion={subiendo} alCerrar={() => setSubiendo(null)} />
            <EstatusRequisicionDialog requisicion={cambiando} alCerrar={() => setCambiando(null)} />
        </Card>
    );
}

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------

function datosDesdeHistorial(r: RequisicionHistorial): DatosRequisicion {
    const { plantilla, ...resto } = r.datos;

    return { ...resto, folio: r.folio, plantilla: { ...PLANTILLAS_REQUISICION[plantilla.clave], ...plantilla } };
}

async function imprimir(datos: DatosRequisicion) {
    const imagenes = Array.from(document.querySelectorAll<HTMLImageElement>('#documento-impresion img'));
    await Promise.all(imagenes.map((img) => (img.complete ? null : img.decode().catch(() => null))));

    const anterior = document.title;
    document.title = [datos.folio, 'Requisicion', datos.solicitante.nombre].filter(Boolean).join(' ');
    window.addEventListener('afterprint', () => (document.title = anterior), { once: true });
    window.print();
}

function SelectorEmpleado({ empleados, valor, onChange }: { empleados: EmpleadoRequisicion[]; valor: string; onChange: (v: string) => void }) {
    return (
        <Select value={valor} onValueChange={onChange}>
            <SelectTrigger>
                <SelectValue placeholder="Elige un colaborador" />
            </SelectTrigger>
            <SelectContent>
                {empleados.map((e) => (
                    <SelectItem key={e.id} value={String(e.id)}>
                        {e.nombre}
                        <span className="text-muted-foreground"> · {[e.puesto, e.area].filter(Boolean).join(' · ')}</span>
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}

const ANCHO_HOJA = 816;

function VistaPrevia({ children }: { children: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);
    const [escala, setEscala] = useState(1);

    useLayoutEffect(() => {
        const el = ref.current;

        if (!el) {
            return;
        }

        const observador = new ResizeObserver(([entrada]) => setEscala(Math.min(1, (entrada.contentRect.width - 32) / ANCHO_HOJA)));
        observador.observe(el);

        return () => observador.disconnect();
    }, []);

    return (
        <div ref={ref} className="max-h-[85vh] overflow-auto p-4">
            <div className="cmd-vista" style={{ zoom: escala }}>
                {children}
            </div>
        </div>
    );
}

function BotonIcono({
    etiqueta,
    onClick,
    disabled,
    variante = 'ghost',
    children,
}: {
    etiqueta: string;
    onClick: () => void;
    disabled?: boolean;
    variante?: 'ghost' | 'outline';
    children: ReactNode;
}) {
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <Button variant={variante} size={variante === 'ghost' ? 'icon' : 'sm'} className={variante === 'ghost' ? 'size-8' : undefined} onClick={onClick} disabled={disabled}>
                    {children}
                    <span className="sr-only">{etiqueta}</span>
                </Button>
            </TooltipTrigger>
            <TooltipContent>{etiqueta}</TooltipContent>
        </Tooltip>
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

Requisiciones.layout = {
    breadcrumbs: [
        { title: 'Compras', href: '/compras/requisiciones' },
        { title: 'Requisiciones', href: '/compras/requisiciones' },
    ],
};
