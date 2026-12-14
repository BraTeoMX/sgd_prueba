import type { ReactNode } from 'react';
import { fechaLarga } from '@/lib/plantillas-comodato';
import type { PlantillaComodato } from '@/lib/plantillas-comodato';
import type { AsignacionComodato, EquipoComodato } from '@/types/comodatos';

export type DatosComodato = {
    /** Folio CMD-…; null mientras es vista previa (se asigna al guardar). */
    folio: string | null;
    plantilla: PlantillaComodato;
    razonSocial: string;
    rfc: string | null;
    lugar: string;
    fecha: string;
    estadoFisico: string;
    entregaNombre: string;
    entregaCargo: string;
    gerenteNombre: string;
    asignaciones: AsignacionComodato[];
};

const TOTAL_PAGINAS = 1;

/**
 * Formato de comodato en una hoja tamaño carta, con el encabezado
 * establecido en el procedimiento de Control Documental (PRMC-01).
 */
export default function ComodatoDocumento({ datos }: { datos: DatosComodato }) {
    const empleado = datos.asignaciones[0]?.empleado;

    if (!empleado) {
        return null;
    }

    const folios = datos.asignaciones.map((a) => a.folio).join(', ');
    const folio = datos.folio ?? `CMD-${datos.plantilla.clave}-${datos.fecha.slice(0, 4)}-____`;
    const observaciones = datos.asignaciones
        .filter((a) => a.observaciones)
        .map((a) => `${a.equipo.etiqueta}: ${a.observaciones}`)
        .join(' · ');

    return (
        <div className="cmd-documento">
            <Hoja datos={datos} pagina={1}>
                <h2 className="cmd-titulo">Comodato de equipo de cómputo y comunicación</h2>

                <table className="cmd-tabla cmd-meta">
                    <tbody>
                        <tr>
                            <th>Folio</th>
                            <td className="cmd-mono cmd-folio">{folio}</td>
                            <th>Asignación</th>
                            <td className="cmd-mono">{folios}</td>
                        </tr>
                        <tr>
                            <th>Lugar y fecha</th>
                            <td colSpan={3}>
                                {datos.lugar || '________________'}, a {fechaLarga(datos.fecha)}
                            </td>
                        </tr>
                    </tbody>
                </table>


                <h3 className="cmd-seccion">I. Datos del colaborador</h3>
                <table className="cmd-tabla">
                    <tbody>
                        <tr>
                            <th>Nombre</th>
                            <td colSpan={3}>{empleado.nombre}</td>
                        </tr>
                        <tr>
                            <th>Clave</th>
                            <td className="cmd-mono">{empleado.clave}</td>
                            <th>Empresa</th>
                            <td>{empleado.empresa?.nombre ?? '—'}</td>
                        </tr>
                        <tr>
                            <th>Puesto</th>
                            <td>{empleado.puesto ?? '—'}</td>
                            <th>Área</th>
                            <td>{empleado.area ?? '—'}</td>
                        </tr>
                        <tr>
                            <th>Correo</th>
                            <td colSpan={3}>{empleado.correo ?? '—'}</td>
                        </tr>
                    </tbody>
                </table>

                <h3 className="cmd-seccion">II. Equipo entregado</h3>
                <table className="cmd-tabla cmd-equipos">
                    <thead>
                        <tr>
                            <th>Etiqueta</th>
                            <th>Tipo</th>
                            <th>Marca y modelo</th>
                            <th>No. de serie</th>
                            <th>Características</th>
                            <th>Accesorios</th>
                        </tr>
                    </thead>
                    <tbody>
                        {datos.asignaciones.map((a) => (
                            <tr key={a.id}>
                                <td className="cmd-mono">{a.equipo.etiqueta}</td>
                                <td>{a.equipo.tipo.nombre}</td>
                                <td>{[a.equipo.marca, a.equipo.modelo].filter(Boolean).join(' ') || '—'}</td>
                                <td className="cmd-mono">{a.equipo.numero_serie ?? '—'}</td>
                                <td>{caracteristicas(a.equipo) || '—'}</td>
                                <td>
                                    {a.accesorios.length > 0
                                        ? a.accesorios.map((x) => (x.cantidad > 1 ? `${x.cantidad} ${x.nombre}` : x.nombre)).join(', ')
                                        : 'Ninguno'}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <table className="cmd-tabla">
                    <tbody>
                        <tr>
                            <th>Estado físico al entregar</th>
                            <td>{datos.estadoFisico || '—'}</td>
                        </tr>
                        <tr>
                            <th>Observaciones</th>
                            <td>{observaciones || 'Sin observaciones.'}</td>
                        </tr>
                    </tbody>
                </table>

                <h3 className="cmd-seccion">III. Comentarios</h3>
                <div className="cmd-comentarios" />

                <p className="cmd-parrafo cmd-recepcion">
                    Recibo el equipo y los accesorios descritos, en el estado indicado, en préstamo para el desempeño de mis funciones,
                    conforme a lo establecido en mi contrato de confidencialidad.
                </p>

                <div className="cmd-firmas">
                    <Firma rol="Entrega" nombre={datos.entregaNombre} detalle={[datos.entregaCargo, datos.razonSocial]} />
                    <Firma rol="Recibe" nombre={empleado.nombre} detalle={[empleado.puesto, empleado.clave]} />
                    <Firma rol="Gerente General" nombre={datos.gerenteNombre} detalle={[datos.razonSocial]} />
                </div>

                <p className="cmd-distribucion">Original: expediente del colaborador · Copia: área de Sistemas</p>
            </Hoja>
        </div>
    );
}

function Hoja({ datos, pagina, children }: { datos: DatosComodato; pagina: number; children: ReactNode }) {
    const p = datos.plantilla;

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
                            Pág. {String(pagina).padStart(2, '0')} de {String(TOTAL_PAGINAS).padStart(2, '0')}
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

function Firma({ rol, nombre, detalle }: { rol: string; nombre: string; detalle: (string | null | undefined)[] }) {
    return (
        <div className="cmd-firma">
            <div className="cmd-firma-linea" />
            <p className="cmd-firma-nombre">{nombre || ' '}</p>
            <p className="cmd-firma-detalle">{detalle.filter(Boolean).join(' · ') || ' '}</p>
            <p className="cmd-firma-rol">{rol}</p>
        </div>
    );
}

/** Resumen de especificaciones según los datos que tenga el equipo. */
export function caracteristicas(e: EquipoComodato): string {
    const almacenamiento = e.almacenamiento_gb
        ? `${e.almacenamiento_gb >= 1024 && e.almacenamiento_gb % 1024 === 0 ? `${e.almacenamiento_gb / 1024} TB` : `${e.almacenamiento_gb} GB`}${e.tipo_almacenamiento ? ` ${e.tipo_almacenamiento}` : ''}`
        : null;

    return [
        e.procesador,
        e.ram_gb ? `${e.ram_gb} GB RAM` : null,
        almacenamiento,
        e.sistema_operativo,
        e.imei_1 ? `IMEI: ${e.imei_1}` : null,
        e.imei_2 ? `IMEI 2: ${e.imei_2}` : null,
        e.numero_linea ? `Línea: ${e.numero_linea}${e.compania ? ` (${e.compania})` : ''}` : null,
    ]
        .filter(Boolean)
        .join(' · ');
}
