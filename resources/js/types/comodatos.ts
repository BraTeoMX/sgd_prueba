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
};

export type EmpresaComodato = {
    id: number;
    nombre: string;
    razon_social: string | null;
    rfc: string | null;
    prefijo: string;
};
