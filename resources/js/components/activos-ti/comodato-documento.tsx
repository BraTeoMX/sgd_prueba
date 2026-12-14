import type { ReactNode } from 'react';
import { fechaLarga } from '@/lib/plantillas-comodato';
import type { PlantillaComodato } from '@/lib/plantillas-comodato';
import type { AsignacionComodato, EquipoComodato } from '@/types/comodatos';

export type DatosComodato = {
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

const TOTAL_PAGINAS = 2;

/**
 * Formato de comodato en dos hojas tamaño carta, con el encabezado
 * establecido en el procedimiento de Control Documental (PRMC-01).
 */
export default function ComodatoDocumento({ datos }: { datos: DatosComodato }) {
    const empleado = datos.asignaciones[0]?.empleado;

    if (!empleado) {
        return null;
    }

    const folios = datos.asignaciones.map((a) => a.folio).join(', ');
    const observaciones = datos.asignaciones
        .filter((a) => a.observaciones)
        .map((a) => `${a.equipo.etiqueta}: ${a.observaciones}`)
        .join(' · ');

    return (
        <div className="cmd-documento">
            {/* ---------- Hoja 1 ---------- */}
            <Hoja datos={datos} pagina={1}>
                <h2 className="cmd-titulo">Contrato de comodato de equipo de cómputo y comunicación</h2>

                <table className="cmd-tabla cmd-meta">
                    <tbody>
                        <tr>
                            <th>Lugar y fecha</th>
                            <td>
                                {datos.lugar || '________________'}, a {fechaLarga(datos.fecha)}
                            </td>
                            <th>No. de control</th>
                            <td className="cmd-mono">{folios}</td>
                        </tr>
                    </tbody>
                </table>

                <p className="cmd-parrafo">
                    Contrato de comodato que celebran, por una parte, <b>{datos.razonSocial}</b>
                    {datos.rfc ? `, con RFC ${datos.rfc},` : ''} en lo sucesivo «EL COMODANTE», representada en este acto
                    por <b>{datos.entregaNombre || '________________'}</b>
                    {datos.entregaCargo ? `, ${datos.entregaCargo}` : ''}; y por la otra, <b>{empleado.nombre}</b>, en lo
                    sucesivo «EL COMODATARIO», al tenor de las siguientes declaraciones y cláusulas.
                </p>

                <h3 className="cmd-seccion">I. Datos del comodatario</h3>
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

                <h3 className="cmd-seccion">II. Equipo entregado en comodato</h3>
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

                <h3 className="cmd-seccion">III. Declaraciones</h3>
                <ol className="cmd-lista cmd-romanos">
                    <li>
                        Declara EL COMODANTE que es legítimo propietario del equipo descrito en este documento y que es su voluntad
                        concederlo en uso gratuito a EL COMODATARIO como herramienta de trabajo.
                    </li>
                    <li>
                        Declara EL COMODATARIO que recibe el equipo y sus accesorios en el estado descrito, a su entera satisfacción,
                        y que conoce su funcionamiento básico.
                    </li>
                </ol>
            </Hoja>

            {/* ---------- Hoja 2 ---------- */}
            <Hoja datos={datos} pagina={2}>
                <h3 className="cmd-seccion">IV. Cláusulas</h3>
                <ol className="cmd-lista cmd-clausulas">
                    <li>
                        <b>PRIMERA. Objeto.</b> EL COMODANTE entrega en comodato, es decir, en préstamo de uso gratuito, el equipo
                        descrito en el presente contrato, sin transmitir su propiedad. El equipo y la información que contenga son
                        propiedad de EL COMODANTE.
                    </li>
                    <li>
                        <b>SEGUNDA. Uso.</b> EL COMODATARIO usará el equipo únicamente para desempeñar las funciones de su puesto. No
                        podrá prestarlo, rentarlo, venderlo, empeñarlo ni cederlo a terceros, ni destinarlo a fines personales o
                        ilícitos.
                    </li>
                    <li>
                        <b>TERCERA. Cuidado y conservación.</b> EL COMODATARIO se obliga a cuidar el equipo con la diligencia
                        necesaria, a mantenerlo limpio y protegido, y a no abrirlo, repararlo ni modificar sus componentes por cuenta
                        propia. Responderá por los daños causados por mal uso, negligencia o descuido; el desgaste natural derivado
                        del uso normal no le será imputable.
                    </li>
                    <li>
                        <b>CUARTA. Software e información.</b> EL COMODATARIO no instalará programas sin licencia o no autorizados por
                        el área de Sistemas, no desactivará las medidas de seguridad ni modificará la configuración del equipo, y
                        observará las políticas de seguridad de la información de EL COMODANTE.
                    </li>
                    <li>
                        <b>QUINTA. Fallas, robo o extravío.</b> Cualquier falla se reportará al área de Sistemas. En caso de robo o
                        extravío, EL COMODATARIO dará aviso a más tardar dentro de las 24 horas siguientes y, si se trata de robo,
                        presentará la denuncia ante la autoridad competente y entregará copia de ella a EL COMODANTE.
                    </li>
                    <li>
                        <b>SEXTA. Revisión.</b> EL COMODANTE podrá revisar, actualizar o dar mantenimiento al equipo en cualquier
                        momento, y EL COMODATARIO lo pondrá a su disposición cuando se le solicite.
                    </li>
                    <li>
                        <b>SÉPTIMA. Vigencia y devolución.</b> El presente comodato estará vigente mientras subsista la relación
                        laboral o hasta que EL COMODANTE requiera el equipo. Al terminar la relación laboral, por cambio de puesto o
                        a solicitud de EL COMODANTE, EL COMODATARIO devolverá el equipo y sus accesorios en el estado en que los
                        recibió, salvo el desgaste natural, y se dejará constancia de la devolución.
                    </li>
                    <li>
                        <b>OCTAVA. Legislación aplicable.</b> Para la interpretación y cumplimiento de este contrato se aplicarán las
                        disposiciones relativas al comodato del Código Civil Federal y la demás legislación aplicable.
                    </li>
                </ol>

                <p className="cmd-parrafo">
                    Leído el presente contrato y enteradas las partes de su contenido y alcance, lo firman por duplicado en{' '}
                    {datos.lugar || '________________'}, a {fechaLarga(datos.fecha)}.
                </p>

                <div className="cmd-firmas">
                    <Firma rol="El comodante (entrega)" nombre={datos.entregaNombre} detalle={[datos.entregaCargo, datos.razonSocial]} />
                    <Firma rol="El comodatario (recibe)" nombre={empleado.nombre} detalle={[empleado.puesto, empleado.clave]} />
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
                {p.codigo} REV {p.revision}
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
