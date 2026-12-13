import { Form } from '@inertiajs/react';
import { PackagePlus } from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { iconoEquipo } from '@/components/activos-ti/icono-equipo';
import InputError from '@/components/input-error';
import { textareaClass } from '@/components/sgd/form-styles';
import { Button } from '@/components/ui/button';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectSeparator,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { useDetalle } from '@/hooks/use-detalle';
import { hoyISO } from '@/lib/formato';
import { cn } from '@/lib/utils';
import type { CatalogosEquipos, EquipoDetalle } from '@/types/equipos';

const URL_BASE = '/activos-ti/equipos';
const NUEVO = 'nuevo';
const NINGUNO = 'ninguno';

/** Botón + diálogo para registrar un equipo. */
export function RegistrarEquipoDialog({ catalogos }: { catalogos: CatalogosEquipos }) {
    const [abierto, setAbierto] = useState(false);

    return (
        <Dialog open={abierto} onOpenChange={setAbierto}>
            <DialogTrigger asChild>
                <Button>
                    <PackagePlus />
                    Registrar equipo
                </Button>
            </DialogTrigger>
            <DialogContent className="flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-2xl">
                <DialogHeader className="border-b p-6">
                    <DialogTitle>Registrar equipo</DialogTitle>
                    <DialogDescription>
                        Los campos con * son obligatorios. El equipo entra como Disponible y la etiqueta se asigna
                        automáticamente según el tipo.
                    </DialogDescription>
                </DialogHeader>
                <FormularioEquipo catalogos={catalogos} alGuardar={() => setAbierto(false)} />
            </DialogContent>
        </Dialog>
    );
}

/** Diálogo de edición: se abre cuando `etiqueta` tiene valor. */
export function EditarEquipoDialog({
    etiqueta,
    catalogos,
    alCerrar,
}: {
    etiqueta: string | null;
    catalogos: CatalogosEquipos;
    alCerrar: () => void;
}) {
    const { detalle, cargando, error } = useDetalle<EquipoDetalle>(
        etiqueta ? `${URL_BASE}/${encodeURIComponent(etiqueta)}` : null,
    );

    return (
        <Dialog open={etiqueta !== null} onOpenChange={(abierto) => !abierto && alCerrar()}>
            <DialogContent className="flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-2xl">
                <DialogHeader className="border-b p-6">
                    <DialogTitle>
                        Editar equipo {etiqueta && <span className="font-mono">{etiqueta}</span>}
                    </DialogTitle>
                    <DialogDescription>
                        El tipo y la etiqueta no se pueden cambiar. El estado se cambia desde la columna «Estado».
                    </DialogDescription>
                </DialogHeader>
                {cargando && (
                    <div className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground">
                        <Spinner /> Cargando datos…
                    </div>
                )}
                {error && <p className="p-6 text-sm text-red-600 dark:text-red-400">{error}</p>}
                {detalle && detalle.etiqueta === etiqueta && (
                    <FormularioEquipo key={detalle.id} catalogos={catalogos} equipo={detalle} alGuardar={alCerrar} />
                )}
            </DialogContent>
        </Dialog>
    );
}

function FormularioEquipo({
    catalogos,
    equipo,
    alGuardar,
}: {
    catalogos: CatalogosEquipos;
    equipo?: EquipoDetalle;
    alGuardar: () => void;
}) {
    const editando = equipo !== undefined;
    const [tipoId, setTipoId] = useState(equipo ? String(equipo.tipo_equipo_id) : '');
    const [empresaId, setEmpresaId] = useState(
        equipo ? String(equipo.empresa_id) : catalogos.empresas.length === 1 ? String(catalogos.empresas[0].id) : '',
    );
    const [marcaSel, setMarcaSel] = useState(equipo ? String(equipo.marca_id) : '');
    const [modeloSel, setModeloSel] = useState(equipo ? String(equipo.modelo_id) : '');
    const [proveedorSel, setProveedorSel] = useState(equipo?.proveedor_id ? String(equipo.proveedor_id) : NINGUNO);
    const [companiaSel, setCompaniaSel] = useState(
        equipo?.compania_telefonica_id ? String(equipo.compania_telefonica_id) : NINGUNO,
    );
    const [almacenamientoSel, setAlmacenamientoSel] = useState(equipo?.tipo_almacenamiento ?? NINGUNO);

    const tipo = catalogos.tipos.find((t) => String(t.id) === tipoId);
    const marca = catalogos.marcas.find((m) => String(m.id) === marcaSel);
    const marcaNueva = marcaSel === NUEVO;
    const modeloNuevo = marcaNueva || modeloSel === NUEVO;
    const modelo = marca?.modelos.find((m) => String(m.id) === modeloSel);

    const elegirMarca = (valor: string) => {
        setMarcaSel(valor);
        setModeloSel(valor === NUEVO ? NUEVO : '');
    };

    const accion = editando ? `${URL_BASE}/${encodeURIComponent(equipo.etiqueta)}?_method=PUT` : URL_BASE;

    return (
        <Form
            action={accion}
            method="post"
            options={{ preserveScroll: true }}
            onSuccess={alGuardar}
            className="flex min-h-0 flex-1 flex-col"
        >
            {({ processing, errors }) => (
                <>
                    {!editando && <input type="hidden" name="tipo_equipo_id" value={tipoId} />}
                    <input type="hidden" name="empresa_id" value={empresaId} />
                    <input type="hidden" name="marca_id" value={marcaNueva ? '' : marcaSel} />
                    <input type="hidden" name="modelo_id" value={modeloNuevo ? '' : modeloSel} />
                    <input type="hidden" name="proveedor_id" value={[NINGUNO, NUEVO].includes(proveedorSel) ? '' : proveedorSel} />
                    <input type="hidden" name="compania_telefonica_id" value={companiaSel === NINGUNO ? '' : companiaSel} />
                    <input type="hidden" name="tipo_almacenamiento" value={almacenamientoSel === NINGUNO ? '' : almacenamientoSel} />

                    <div className="flex-1 space-y-8 overflow-y-auto p-6">
                        <Seccion titulo="Tipo de equipo">
                            {editando ? (
                                <div className="flex items-center gap-3 rounded-lg border bg-muted/30 p-3 sm:col-span-2">
                                    {tipo && <IconoTipo icono={tipo.icono} />}
                                    <div className="text-sm">
                                        <p className="font-medium">{tipo?.nombre}</p>
                                        <p className="font-mono text-xs text-muted-foreground">{equipo.etiqueta}</p>
                                    </div>
                                </div>
                            ) : (
                                <div className="grid gap-2 sm:col-span-2">
                                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                        {catalogos.tipos.map((t) => (
                                            <button
                                                key={t.id}
                                                type="button"
                                                onClick={() => setTipoId(String(t.id))}
                                                className={cn(
                                                    'flex flex-col items-center gap-1.5 rounded-lg border p-3 text-xs font-medium transition-colors',
                                                    tipoId === String(t.id)
                                                        ? 'border-primary bg-primary/5'
                                                        : 'text-muted-foreground hover:bg-muted',
                                                )}
                                            >
                                                <IconoTipo icono={t.icono} />
                                                {t.nombre}
                                            </button>
                                        ))}
                                    </div>
                                    {errors.tipo_equipo_id ? (
                                        <InputError message={errors.tipo_equipo_id} />
                                    ) : (
                                        <p className="text-xs text-muted-foreground">
                                            {tipo
                                                ? `Etiqueta que se asignará: ${tipo.siguiente_etiqueta}`
                                                : 'Elige el tipo para continuar.'}
                                        </p>
                                    )}
                                </div>
                            )}
                        </Seccion>

                        {tipo && (
                            <>
                                <Seccion titulo="Identificación">
                                    <Campo etiqueta="Empresa propietaria *" error={errors.empresa_id}>
                                        <Select value={empresaId} onValueChange={setEmpresaId}>
                                            <SelectTrigger className="w-full">
                                                <SelectValue placeholder="Selecciona la empresa" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {catalogos.empresas.map((e) => (
                                                    <SelectItem key={e.id} value={String(e.id)}>
                                                        {e.nombre}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </Campo>
                                    <Campo etiqueta="Fecha de registro *" htmlFor="fecha_registro" error={errors.fecha_registro}>
                                        <Input
                                            id="fecha_registro"
                                            name="fecha_registro"
                                            type="date"
                                            max={hoyISO()}
                                            defaultValue={equipo?.fecha_registro ?? hoyISO()}
                                        />
                                    </Campo>
                                    <Campo etiqueta="Marca *" error={errors.marca_id ?? errors.marca_nueva}>
                                        <Select value={marcaSel} onValueChange={elegirMarca}>
                                            <SelectTrigger className="w-full">
                                                <SelectValue placeholder="Selecciona la marca" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {catalogos.marcas.map((m) => (
                                                    <SelectItem key={m.id} value={String(m.id)}>
                                                        {m.nombre}
                                                    </SelectItem>
                                                ))}
                                                <SelectSeparator />
                                                <SelectItem value={NUEVO}>+ Otra marca…</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        {marcaNueva && (
                                            <Input name="marca_nueva" placeholder="Nombre de la marca" autoComplete="off" />
                                        )}
                                    </Campo>
                                    <Campo
                                        etiqueta="Modelo *"
                                        error={errors.modelo_id ?? errors.modelo_nuevo}
                                        ayuda={modelo?.numero_parte ? `No. de parte: ${modelo.numero_parte}` : undefined}
                                    >
                                        {!marcaNueva && (
                                            <Select value={modeloSel} onValueChange={setModeloSel} disabled={!marca}>
                                                <SelectTrigger className="w-full">
                                                    <SelectValue placeholder={marca ? 'Selecciona el modelo' : 'Primero elige la marca'} />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {marca?.modelos.map((m) => (
                                                        <SelectItem key={m.id} value={String(m.id)}>
                                                            {m.nombre}
                                                        </SelectItem>
                                                    ))}
                                                    {marca && marca.modelos.length > 0 && <SelectSeparator />}
                                                    <SelectItem value={NUEVO}>+ Otro modelo…</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        )}
                                        {modeloNuevo && (
                                            <div className="grid grid-cols-2 gap-2">
                                                <Input name="modelo_nuevo" placeholder="Modelo" autoComplete="off" />
                                                <Input name="numero_parte" placeholder="No. de parte (opcional)" autoComplete="off" />
                                            </div>
                                        )}
                                    </Campo>
                                    <Campo
                                        etiqueta="Número de serie"
                                        htmlFor="numero_serie"
                                        error={errors.numero_serie}
                                        className="sm:col-span-2"
                                    >
                                        <Input
                                            id="numero_serie"
                                            name="numero_serie"
                                            autoComplete="off"
                                            className="font-mono"
                                            defaultValue={equipo?.numero_serie ?? ''}
                                        />
                                    </Campo>
                                </Seccion>

                                {tipo.usa_imei && (
                                    <Seccion titulo="IMEI" ayuda="Márcalo con *#06# en el teléfono. El IMEI 2 aplica a equipos con doble SIM.">
                                        <Campo etiqueta="IMEI 1" htmlFor="imei_1" error={errors.imei_1} ayuda="15 dígitos">
                                            <Input id="imei_1" name="imei_1" inputMode="numeric" maxLength={15} className="font-mono" defaultValue={equipo?.imei_1 ?? ''} />
                                        </Campo>
                                        <Campo etiqueta="IMEI 2" htmlFor="imei_2" error={errors.imei_2} ayuda="15 dígitos">
                                            <Input id="imei_2" name="imei_2" inputMode="numeric" maxLength={15} className="font-mono" defaultValue={equipo?.imei_2 ?? ''} />
                                        </Campo>
                                    </Seccion>
                                )}

                                {tipo.usa_linea && (
                                    <Seccion titulo="Línea telefónica">
                                        <Campo etiqueta="Número de línea" htmlFor="numero_linea" error={errors.numero_linea} ayuda="10 dígitos">
                                            <Input id="numero_linea" name="numero_linea" type="tel" inputMode="numeric" defaultValue={equipo?.numero_linea ?? ''} />
                                        </Campo>
                                        <Campo etiqueta="Compañía" error={errors.compania_telefonica_id}>
                                            <Select value={companiaSel} onValueChange={setCompaniaSel}>
                                                <SelectTrigger className="w-full">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value={NINGUNO}>Sin especificar</SelectItem>
                                                    {catalogos.companias.map((c) => (
                                                        <SelectItem key={c.id} value={String(c.id)}>
                                                            {c.nombre}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </Campo>
                                    </Seccion>
                                )}

                                {tipo.usa_especificaciones && (
                                    <Seccion titulo="Especificaciones técnicas">
                                        <Campo etiqueta="Procesador" htmlFor="procesador" error={errors.procesador} className="sm:col-span-2">
                                            <Input id="procesador" name="procesador" placeholder="Intel Core i5-1235U" defaultValue={equipo?.procesador ?? ''} />
                                        </Campo>
                                        <Campo etiqueta="Memoria RAM (GB)" htmlFor="ram_gb" error={errors.ram_gb}>
                                            <Input id="ram_gb" name="ram_gb" type="number" min={1} defaultValue={equipo?.ram_gb ?? ''} />
                                        </Campo>
                                        <Campo etiqueta="Sistema operativo" htmlFor="sistema_operativo" error={errors.sistema_operativo}>
                                            <Input id="sistema_operativo" name="sistema_operativo" placeholder="Windows 11 Pro" defaultValue={equipo?.sistema_operativo ?? ''} />
                                        </Campo>
                                        <Campo etiqueta="Almacenamiento (GB)" htmlFor="almacenamiento_gb" error={errors.almacenamiento_gb}>
                                            <Input id="almacenamiento_gb" name="almacenamiento_gb" type="number" min={1} defaultValue={equipo?.almacenamiento_gb ?? ''} />
                                        </Campo>
                                        <Campo etiqueta="Tipo de almacenamiento" error={errors.tipo_almacenamiento}>
                                            <Select value={almacenamientoSel} onValueChange={setAlmacenamientoSel}>
                                                <SelectTrigger className="w-full">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value={NINGUNO}>Sin especificar</SelectItem>
                                                    <SelectItem value="SSD">SSD</SelectItem>
                                                    <SelectItem value="HDD">HDD</SelectItem>
                                                    <SelectItem value="eMMC">eMMC</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </Campo>
                                    </Seccion>
                                )}

                                <Seccion titulo="Compra y garantía">
                                    <Campo etiqueta="Fecha de compra" htmlFor="fecha_compra" error={errors.fecha_compra}>
                                        <Input id="fecha_compra" name="fecha_compra" type="date" max={hoyISO()} defaultValue={equipo?.fecha_compra ?? ''} />
                                    </Campo>
                                    <Campo etiqueta="Garantía hasta" htmlFor="garantia_hasta" error={errors.garantia_hasta}>
                                        <Input id="garantia_hasta" name="garantia_hasta" type="date" defaultValue={equipo?.garantia_hasta ?? ''} />
                                    </Campo>
                                    <Campo etiqueta="Proveedor" error={errors.proveedor_id ?? errors.proveedor_nuevo}>
                                        <Select value={proveedorSel} onValueChange={setProveedorSel}>
                                            <SelectTrigger className="w-full">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value={NINGUNO}>Sin especificar</SelectItem>
                                                {catalogos.proveedores.map((p) => (
                                                    <SelectItem key={p.id} value={String(p.id)}>
                                                        {p.nombre}
                                                    </SelectItem>
                                                ))}
                                                <SelectSeparator />
                                                <SelectItem value={NUEVO}>+ Otro proveedor…</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        {proveedorSel === NUEVO && (
                                            <Input name="proveedor_nuevo" placeholder="Nombre del proveedor" autoComplete="off" />
                                        )}
                                    </Campo>
                                    <Campo etiqueta="No. de factura" htmlFor="numero_factura" error={errors.numero_factura}>
                                        <Input id="numero_factura" name="numero_factura" defaultValue={equipo?.numero_factura ?? ''} />
                                    </Campo>
                                    <Campo etiqueta="Costo (MXN, IVA incluido)" htmlFor="costo" error={errors.costo}>
                                        <Input id="costo" name="costo" type="number" min={0} step="0.01" placeholder="0.00" defaultValue={equipo?.costo ?? ''} />
                                    </Campo>
                                </Seccion>

                                <Seccion titulo="Observaciones">
                                    <Campo etiqueta="Notas" htmlFor="observaciones" error={errors.observaciones} className="sm:col-span-2">
                                        <textarea
                                            id="observaciones"
                                            name="observaciones"
                                            maxLength={2000}
                                            className={textareaClass}
                                            placeholder="Estado físico, accesorios incluidos, pendientes…"
                                            defaultValue={equipo?.observaciones ?? ''}
                                        />
                                    </Campo>
                                </Seccion>
                            </>
                        )}
                    </div>

                    <DialogFooter className="border-t p-6">
                        <DialogClose asChild>
                            <Button type="button" variant="outline">
                                Cancelar
                            </Button>
                        </DialogClose>
                        <Button type="submit" disabled={processing || !tipo}>
                            {processing && <Spinner />}
                            {editando ? 'Guardar cambios' : 'Registrar equipo'}
                        </Button>
                    </DialogFooter>
                </>
            )}
        </Form>
    );
}

function IconoTipo({ icono }: { icono: string }) {
    const Icono = iconoEquipo(icono);

    return <Icono className="size-5" />;
}

function Seccion({ titulo, ayuda, children }: { titulo: string; ayuda?: string; children: ReactNode }) {
    return (
        <fieldset className="space-y-4">
            <legend className="text-sm font-semibold">{titulo}</legend>
            {ayuda && <p className="text-xs text-muted-foreground">{ayuda}</p>}
            <div className="grid gap-4 sm:grid-cols-2">{children}</div>
        </fieldset>
    );
}

function Campo({
    etiqueta,
    htmlFor,
    error,
    ayuda,
    className,
    children,
}: {
    etiqueta: string;
    htmlFor?: string;
    error?: string;
    ayuda?: string;
    className?: string;
    children: ReactNode;
}) {
    return (
        <div className={cn('grid content-start gap-2', className)}>
            <Label htmlFor={htmlFor}>{etiqueta}</Label>
            {children}
            {error ? <InputError message={error} /> : ayuda && <p className="text-xs text-muted-foreground">{ayuda}</p>}
        </div>
    );
}
