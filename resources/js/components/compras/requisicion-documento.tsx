import type { ReactNode } from 'react';
import { fechaLarga } from '@/lib/plantillas-comodato';
import type { PlantillaRequisicion } from '@/lib/plantillas-requisicion';
import { IVA, PRIORIDADES } from '@/types/requisiciones';
import type { PartidaFormato, SnapshotRequisicion } from '@/types/requisiciones';

export type DatosRequisicion = Omit<SnapshotRequisicion, 'plantilla'> & {
    /** Folio REQ-…; null en la vista previa (se asigna al guardar). */
    folio: string | null;
    plantilla: PlantillaRequisicion;
};

// ---------------------------------------------------------------------------
// Paginación: se estima el alto (en mm) de cada bloque para repartir las
// partidas en hojas carta sin que se corten.
// ---------------------------------------------------------------------------

const ALTO_CUERPO = 210;
const ALTO_ENCABEZADO_TABLA = 7;
const ALTO_LINEA = 3.7;

const lineas = (texto: string | null | undefined, porLinea: number) =>
    texto ? texto.split('\n').reduce((n, t) => n + Math.max(1, Math.ceil(t.length / porLinea)), 0) : 0;

function altoPartida(p: PartidaFormato, precios: boolean): number {
    const desc = lineas(p.descripcion, precios ? 44 : 70) + (p.reemplazo ? 1 : 0) + (p.proveedor ? 1 : 0);
    const para = lineas(p.destino, 18);

    return 2.6 + Math.max(desc, para, 1) * ALTO_LINEA;
}

function altoInicio(d: DatosRequisicion): number {
    return 52 + lineas(d.justificacion, 105) * 4;
}

function altoCierre(d: DatosRequisicion): number {
    const renglonesFirmas = Math.ceil(d.firmas.length / 4);

    return (d.mostrarPrecios ? 17 : 0) + (d.observaciones ? 9 + lineas(d.observaciones, 105) * 4 : 0) + renglonesFirmas * 31 + 12;
}

/** Reparte las partidas en hojas. La última hoja lleva totales y firmas. */
export function paginar(d: DatosRequisicion): { partidas: PartidaFormato[]; inicio: boolean; cierre: boolean }[] {
    const hojas: { partidas: PartidaFormato[]; inicio: boolean; cierre: boolean }[] = [{ partidas: [], inicio: true, cierre: false }];
    let libre = ALTO_CUERPO - altoInicio(d) - ALTO_ENCABEZADO_TABLA;

    for (const p of d.partidas) {
        const alto = altoPartida(p, d.mostrarPrecios);

        if (alto > libre && hojas[hojas.length - 1].partidas.length > 0) {
            hojas.push({ partidas: [], inicio: false, cierre: false });
            libre = ALTO_CUERPO - ALTO_ENCABEZADO_TABLA;
        }

        hojas[hojas.length - 1].partidas.push(p);
        libre -= alto;
    }

    if (libre >= altoCierre(d)) {
        hojas[hojas.length - 1].cierre = true;
    } else {
        hojas.push({ partidas: [], inicio: false, cierre: true });
    }

    return hojas;
}

// ---------------------------------------------------------------------------
// Documento
// ---------------------------------------------------------------------------

const moneda = (n: number) => n.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });
const cantidad = (n: number) => (Number.isInteger(n) ? String(n) : n.toLocaleString('es-MX', { maximumFractionDigits: 2 }));

/**
 * Requisición de compra en hojas carta con el encabezado del PRMC-01.
 * Las columnas de precio y los totales aparecen solo si mostrarPrecios.
 */
export default function RequisicionDocumento({ datos: d }: { datos: DatosRequisicion }) {
    const hojas = paginar(d);
    const subtotal = d.partidas.reduce((s, p) => s + (p.precio_unitario ?? 0) * p.cantidad, 0);
    const sinPrecio = d.partidas.filter((p) => p.precio_unitario === null).length;
    const columnasFirma = Math.min(4, Math.max(d.firmas.length, 1));

    return (
        <div className="cmd-documento">
            {hojas.map((hoja, i) => (
                <Hoja key={i} datos={d} pagina={i + 1} total={hojas.length}>
                    {hoja.inicio && (
                        <>
                            <h2 className="cmd-titulo">{d.plantilla.nombreDocumento}</h2>
                            <table className="cmd-tabla">
                                <tbody>
                                    <tr>
                                        <th>Folio</th>
                                        <td className="cmd-mono cmd-folio">
                                            {d.folio ?? `REQ-${d.plantilla.clave}-${d.fecha.slice(0, 4)}-____`}
                                        </td>
                                        <th>Fecha</th>
                                        <td>{fechaLarga(d.fecha)}</td>
                                    </tr>
                                    <tr>
                                        <th>Prioridad</th>
                                        <td className={d.prioridad === 'urgente' || d.prioridad === 'alta' ? 'req-destacado' : undefined}>
                                            {PRIORIDADES[d.prioridad]}
                                        </td>
                                        <th>Se requiere para</th>
                                        <td>{d.fechaRequerida ? fechaLarga(d.fechaRequerida) : 'Sin fecha específica'}</td>
                                    </tr>
                                    <tr>
                                        <th>Solicita</th>
                                        <td>
                                            {d.solicitante.nombre}
                                            <span className="req-sub">{[d.solicitante.puesto, d.areaSolicitante ?? d.solicitante.area].filter(Boolean).join(' · ')}</span>
                                        </td>
                                        <th>Elabora</th>
                                        <td>
                                            {d.elabora.nombre}
                                            <span className="req-sub">{[d.elabora.puesto, d.elabora.area].filter(Boolean).join(' · ')}</span>
                                        </td>
                                    </tr>
                                </tbody>
                            </table>

                            <div>
                                <h3 className="cmd-seccion">Justificación</h3>
                                <p className="req-caja">{d.justificacion}</p>
                            </div>

                            <h3 className="cmd-seccion">Partidas</h3>
                        </>
                    )}

                    {hoja.partidas.length > 0 && (
                        <table className="cmd-tabla req-partidas">
                            <thead>
                                <tr>
                                    <th style={{ width: '5%' }}>#</th>
                                    <th style={{ width: '8%' }}>Cant.</th>
                                    <th style={{ width: '10%' }}>Unidad</th>
                                    <th>Descripción</th>
                                    <th style={{ width: '19%' }}>Para</th>
                                    {d.mostrarPrecios && (
                                        <>
                                            <th style={{ width: '11%' }}>P. unitario</th>
                                            <th style={{ width: '12%' }}>Importe</th>
                                        </>
                                    )}
                                </tr>
                            </thead>
                            <tbody>
                                {hoja.partidas.map((p) => (
                                    <tr key={p.orden}>
                                        <td className="req-centro">{p.orden}</td>
                                        <td className="req-centro">{cantidad(p.cantidad)}</td>
                                        <td className="req-centro">{p.unidad}</td>
                                        <td>
                                            <span className="req-descripcion">{p.descripcion}</span>
                                            {p.reemplazo && <span className="req-sub">Reemplaza a {p.reemplazo}</span>}
                                            {p.proveedor && <span className="req-sub">Proveedor sugerido: {p.proveedor}</span>}
                                        </td>
                                        <td>{p.destino || '—'}</td>
                                        {d.mostrarPrecios && (
                                            <>
                                                <td className="req-num">{p.precio_unitario !== null ? moneda(p.precio_unitario) : '—'}</td>
                                                <td className="req-num">{p.precio_unitario !== null ? moneda(p.precio_unitario * p.cantidad) : '—'}</td>
                                            </>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}

                    {!hoja.cierre && <p className="req-continua">Continúa en la siguiente hoja…</p>}

                    {hoja.cierre && (
                        <>
                            {d.mostrarPrecios && (
                                <table className="cmd-tabla req-totales">
                                    <tbody>
                                        <tr>
                                            <th>Subtotal</th>
                                            <td className="req-num">{moneda(subtotal)}</td>
                                        </tr>
                                        <tr>
                                            <th>IVA ({IVA * 100}%)</th>
                                            <td className="req-num">{moneda(subtotal * IVA)}</td>
                                        </tr>
                                        <tr>
                                            <th>Total estimado{sinPrecio > 0 ? ` (${sinPrecio} sin precio)` : ''}</th>
                                            <td className="req-num req-destacado">{moneda(subtotal * (1 + IVA))}</td>
                                        </tr>
                                    </tbody>
                                </table>
                            )}

                            {d.observaciones && (
                                <div>
                                    <h3 className="cmd-seccion">Observaciones</h3>
                                    <p className="req-caja">{d.observaciones}</p>
                                </div>
                            )}

                            <div className="req-firmas" style={{ gridTemplateColumns: `repeat(${columnasFirma}, 1fr)` }}>
                                {d.firmas.map((f, j) => (
                                    <div key={j} className="cmd-firma">
                                        <p className="cmd-firma-rol req-firma-rol">{f.rol}</p>
                                        <div className="cmd-firma-linea" />
                                        <p className="cmd-firma-nombre">{f.nombre || ' '}</p>
                                        <p className="cmd-firma-detalle">{f.puesto || ' '}</p>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </Hoja>
            ))}
        </div>
    );
}

function Hoja({ datos, pagina, total, children }: { datos: DatosRequisicion; pagina: number; total: number; children: ReactNode }) {
    const p = datos.plantilla;
    const dos = (n: number) => String(n).padStart(2, '0');

    return (
        <section className="cmd-hoja">
            <table className="cmd-encabezado">
                <colgroup>
                    <col style={{ width: '27%' }} />
                    <col style={{ width: '11%' }} />
                    <col style={{ width: '6%' }} />
                    <col style={{ width: '20%' }} />
                    <col style={{ width: '14%' }} />
                    <col style={{ width: '22%' }} />
                </colgroup>
                <tbody>
                    <tr>
                        <td rowSpan={3} className="cmd-logo">
                            <img src={p.logo} alt={p.etiqueta} />
                        </td>
                        <td colSpan={5} className="cmd-centro">
                            {datos.razonSocial}
                        </td>
                    </tr>
                    <tr>
                        <td colSpan={4} className="cmd-centro">
                            {p.nombreDocumento}
                        </td>
                        <td className="cmd-codigo">
                            <div>Código</div>
                            <div className="cmd-codigo-valor">{p.codigo}</div>
                        </td>
                    </tr>
                    <tr>
                        <td className="cmd-etq">Revisión:</td>
                        <td className="cmd-centro cmd-rev">{p.revision}</td>
                        <td className="cmd-fechas">
                            <div>Fecha de emisión:</div>
                            <div>Fecha de revisión:</div>
                        </td>
                        <td className="cmd-fechas cmd-centro">
                            <div>{p.fechaEmision}</div>
                            <div>{p.fechaRevision}</div>
                        </td>
                        <td className="cmd-centro">
                            Pág. {dos(pagina)} de {dos(total)}
                        </td>
                    </tr>
                </tbody>
            </table>

            <div className="cmd-cuerpo">{children}</div>

            <footer className="cmd-pie">
                <span>{datos.folio ?? ''}</span>
                <span>
                    {p.codigo} REV {p.revision}
                </span>
            </footer>
        </section>
    );
}
