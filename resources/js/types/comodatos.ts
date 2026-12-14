/** Tipos de las props de ComodatoController. */

export type EquipoComodato = {
    etiqueta: string;
    tipo: { nombre: string; icono: string };
    marca: string | null;
    modelo: string | null;
    numero_serie: string | null;
    empresa_id: number;
    imei_1: string | null;
    imei_2: string | null;
    numero_linea: string | null;
    compania: string | null;
    procesador: string | null;
    ram_gb: number | null;
    almacenamiento_gb: number | null;
    tipo_almacenamiento: string | null;
    sistema_operativo: string | null;
};

export type AsignacionComodato = {
    id: number;
    folio: string;
    fecha_entrega: string;
    observaciones: string | null;
    empresa_uso_id: number;
    accesorios: { nombre: string; cantidad: number }[];
    empleado: {
        id: number;
        clave: string;
        nombre: string;
        puesto: string | null;
        area: string | null;
        empresa: { id: number; nombre: string } | null;
        correo: string | null;
    };
    equipo: EquipoComodato;
    /** Comodato vigente (generado o firmado) que ya incluye esta asignación. */
    comodato?: { folio: string; estatus: EstatusComodato } | null;
};

export type EmpresaComodato = {
    id: number;
    nombre: string;
    razon_social: string | null;
    rfc: string | null;
    prefijo: string;
};

export type EstatusComodato = 'generado' | 'firmado' | 'cancelado';

/** Copia de lo impreso que se guarda en comodatos.datos. */
export type SnapshotComodato = {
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
    lugar: string;
    fecha: string;
    estadoFisico: string;
    entregaNombre: string;
    entregaCargo: string;
    gerenteNombre: string;
    asignaciones: AsignacionComodato[];
};

export type ComodatoHistorial = {
    id: number;
    folio: string;
    plantilla: '7M' | 'GO';
    codigo_formato: string;
    fecha: string;
    estatus: EstatusComodato;
    empleado: { clave: string | null; nombre: string | null };
    equipos: string[];
    asignaciones: string[];
    tiene_archivo: boolean;
    fecha_firma: string | null;
    motivo_cancelacion: string | null;
    cancelado_at: string | null;
    cancelado_por: string | null;
    generado_por: string | null;
    generado_at: string | null;
    datos: SnapshotComodato;
};
