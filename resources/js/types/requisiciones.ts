/** Tipos de RequisicionController y del formato FOAL-01. */

export type Prioridad = 'baja' | 'normal' | 'alta' | 'urgente';

export type EstatusRequisicion = 'en_autorizacion' | 'autorizada' | 'surtida' | 'rechazada' | 'cancelada';

export type EmpleadoRequisicion = {
    id: number;
    clave: string;
    nombre: string;
    puesto: string | null;
    area: string | null;
    empresa_id: number | null;
};

export type ModeloCatalogo = {
    id: number;
    marca: string | null;
    nombre: string;
    numero_parte: string | null;
    tipo: string | null;
};

export type EquipoInventario = {
    id: number;
    etiqueta: string;
    descripcion: string;
    numero_serie: string | null;
};

export type Firma = { rol: string; nombre: string; puesto: string };

/** Partida tal como se imprime (y se guarda en la copia de la requisición). */
export type PartidaFormato = {
    orden: number;
    cantidad: number;
    unidad: string;
    descripcion: string;
    modelo_id: number | null;
    equipo_reemplazo_id: number | null;
    reemplazo: string | null;
    destino: string | null;
    proveedor_id: number | null;
    proveedor: string | null;
    proveedor_texto: string | null;
    precio_unitario: number | null;
    enlace: string | null;
};

export type PersonaFormato = {
    id: number;
    clave: string | null;
    nombre: string | null;
    puesto: string | null;
    area: string | null;
};

/** Copia de lo impreso (requisiciones.datos). */
export type SnapshotRequisicion = {
    plantilla: {
        clave: '7M' | 'GO';
        codigo: string;
        revision: string;
        fechaEmision: string;
        fechaRevision: string;
        nombreDocumento: string;
    };
    razonSocial: string;
    rfc: string | null;
    fecha: string;
    fechaRequerida: string | null;
    prioridad: Prioridad;
    elabora: PersonaFormato;
    solicitante: PersonaFormato;
    areaSolicitante: string | null;
    justificacion: string;
    observaciones: string | null;
    mostrarPrecios: boolean;
    firmas: Firma[];
    partidas: PartidaFormato[];
};

export type RequisicionHistorial = {
    id: number;
    folio: string;
    plantilla: '7M' | 'GO';
    codigo_formato: string;
    fecha: string;
    fecha_requerida: string | null;
    prioridad: Prioridad;
    estatus: EstatusRequisicion;
    partidas: number;
    tiene_archivo: boolean;
    fecha_autorizacion: string | null;
    fecha_surtida: string | null;
    motivo: string | null;
    generado_por: string | null;
    actualizado_por: string | null;
    datos: SnapshotRequisicion;
};

export const PRIORIDADES: Record<Prioridad, string> = {
    baja: 'Baja',
    normal: 'Normal',
    alta: 'Alta',
    urgente: 'Urgente',
};

export const ESTATUS_REQUISICION: Record<EstatusRequisicion, { nombre: string; tono: string }> = {
    en_autorizacion: { nombre: 'En autorización', tono: 'warning' },
    autorizada: { nombre: 'Autorizada', tono: 'info' },
    surtida: { nombre: 'Surtida', tono: 'success' },
    rechazada: { nombre: 'Rechazada', tono: 'danger' },
    cancelada: { nombre: 'Cancelada', tono: 'neutral' },
};

export const UNIDADES = ['Pieza', 'Paquete', 'Caja', 'Juego', 'Metro', 'Rollo', 'Litro', 'Kit', 'Licencia', 'Servicio'];

export const IVA = 0.16;
