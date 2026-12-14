/** Tipos de las props y respuestas de EquipoController. */

export type EstadoEquipoInfo = {
    clave: string;
    nombre: string;
    color: string;
    permite_asignar: boolean;
    cuenta_en_inventario: boolean;
};

export type EquipoFila = {
    id: number;
    etiqueta: string;
    tipo: { id: number; nombre: string; icono: string };
    marca: string;
    modelo: string;
    numero_parte: string | null;
    numero_serie: string | null;
    imei_1: string | null;
    numero_linea: string | null;
    especificaciones: string | null;
    empresa: { id: number; nombre: string };
    estado: EstadoEquipoInfo;
    fecha_registro: string;
    garantia_hasta: string | null;
    costo: number | null;
    observaciones: string | null;
    asignado_a: { folio: string; clave: string; nombre: string; desde: string } | null;
};

export type TipoEquipoCatalogo = {
    id: number;
    nombre: string;
    prefijo: string;
    icono: string;
    usa_imei: boolean;
    usa_especificaciones: boolean;
    usa_linea: boolean;
    siguiente_etiqueta: string;
};

export type MarcaCatalogo = {
    id: number;
    nombre: string;
    modelos: { id: number; nombre: string; numero_parte: string | null }[];
};

export type CatalogosEquipos = {
    tipos: TipoEquipoCatalogo[];
    empresas: { id: number; nombre: string }[];
    marcas: MarcaCatalogo[];
    estados: EstadoEquipoInfo[];
    companias: { id: number; nombre: string }[];
    proveedores: { id: number; nombre: string }[];
};

export type MovimientoEstadoEquipo = {
    id: number;
    fecha: string;
    estado_anterior: string | null;
    estado_nuevo: string;
    notas: string | null;
    usuario: string | null;
};

/** Respuesta de GET /activos-ti/equipos/{etiqueta}. */
export type EquipoDetalle = {
    id: number;
    etiqueta: string;
    tipo_equipo_id: number;
    marca_id: number;
    modelo_id: number;
    numero_serie: string | null;
    empresa_id: number;
    fecha_registro: string;
    observaciones: string | null;
    imei_1: string | null;
    imei_2: string | null;
    numero_linea: string | null;
    compania_telefonica_id: number | null;
    procesador: string | null;
    ram_gb: number | null;
    almacenamiento_gb: number | null;
    tipo_almacenamiento: string | null;
    sistema_operativo: string | null;
    fecha_compra: string | null;
    proveedor_id: number | null;
    numero_factura: string | null;
    costo: string | null;
    garantia_hasta: string | null;
    historial: MovimientoEstadoEquipo[];
};
