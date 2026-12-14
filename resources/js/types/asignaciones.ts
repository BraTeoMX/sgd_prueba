/** Tipos de las props y respuestas de AsignacionController. */

type Ref = { id: number; nombre: string };
type TipoRef = { id: number; nombre: string; icono: string };

export type EstatusAsignacionInfo = {
    clave: string;
    nombre: string;
    color: string;
    es_vigente: boolean;
};

export type AsignacionFila = {
    id: number;
    folio: string;
    empleado: { id: number; clave: string; nombre: string; activo: boolean };
    equipo: {
        id: number;
        etiqueta: string;
        tipo: TipoRef;
        descripcion: string;
        numero_serie: string | null;
        empresa: Ref;
    };
    empresa_uso: Ref;
    uso_cruzado: boolean;
    estatus: EstatusAsignacionInfo;
    fecha_entrega: string;
    fecha_entrega_por_confirmar: boolean;
    fecha_firma_responsiva: string | null;
    fecha_fin: string | null;
    motivo_fin: string | null;
    accesorios: string[];
    observaciones: string | null;
    /** Comodato vigente (generado o firmado) que incluye esta asignación. */
    comodato: { folio: string; estatus: 'generado' | 'firmado' | 'cancelado' } | null;
};

export type EmpleadoAsignable = {
    id: number;
    clave: string;
    nombre: string;
    puesto: string;
    empresa: Ref;
    fecha_ingreso: string | null;
    requiere_celular: boolean;
    equipos: { etiqueta: string; tipo: { nombre: string; icono: string } }[];
};

export type EquipoDisponible = {
    id: number;
    etiqueta: string;
    tipo: TipoRef;
    descripcion: string;
    empresa: Ref;
    fecha_compra: string | null;
};

export type CatalogosAsignaciones = {
    empleados: EmpleadoAsignable[];
    equipos_disponibles: EquipoDisponible[];
    estatus: (EstatusAsignacionInfo & { estado_equipo_resultante: string | null })[];
    accesorios: Ref[];
    empresas: Ref[];
    tipos: TipoRef[];
};

/** Respuesta de GET /activos-ti/asignaciones/{folio}. */
export type AsignacionDetalle = {
    id: number;
    folio: string;
    fecha_entrega: string;
    fecha_entrega_por_confirmar: boolean;
    fecha_firma_responsiva: string | null;
    fecha_fin: string | null;
    observaciones: string | null;
    accesorios: number[];
};
