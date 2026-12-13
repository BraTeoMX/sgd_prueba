/** Tipos de las props y respuestas de EmpleadoController. */

export type EmpleadoFila = {
    id: number;
    clave: string;
    numero_empleado: string;
    nombre_completo: string;
    empresa: { id: number; nombre: string };
    puesto: { id: number; nombre: string };
    area: { id: number; nombre: string } | null;
    estatus: {
        clave: string;
        nombre: string;
        color: string;
        cuenta_como_activo: boolean;
    };
    fecha_baja: string | null;
    motivo_baja: string | null;
    jefe_inmediato: string | null;
    fecha_ingreso: string | null;
    requiere_celular: boolean;
    correo_corporativo: string | null;
    telefono: string | null;
};

export type EmpresaCatalogo = {
    id: number;
    nombre: string;
    prefijo: string;
    siguiente_numero: string;
};

export type AreaCatalogo = {
    id: number;
    nombre: string;
    puestos: { id: number; nombre: string }[];
};

export type EstatusCatalogo = {
    clave: string;
    nombre: string;
    cuenta_como_activo: boolean;
};

export type CatalogosEmpleados = {
    empresas: EmpresaCatalogo[];
    areas: AreaCatalogo[];
    estatus: EstatusCatalogo[];
    motivos_baja: { id: number; nombre: string }[];
    jefes: { id: number; clave: string; nombre: string }[];
};

export type MovimientoEstatus = {
    id: number;
    fecha: string;
    estatus_anterior: string | null;
    estatus_nuevo: string;
    motivo_baja: string | null;
    notas: string | null;
    usuario: string | null;
};

/** Respuesta de GET /capital-humano/empleados/{clave}. */
export type EmpleadoDetalle = {
    id: number;
    clave: string;
    empresa_id: number;
    numero_empleado: string;
    nombres: string;
    apellido_paterno: string | null;
    apellido_materno: string | null;
    puesto_id: number;
    jefe_inmediato_id: number | null;
    fecha_ingreso: string | null;
    fecha_baja: string | null;
    requiere_celular: boolean;
    correo_corporativo: string | null;
    correo_personal: string | null;
    telefono: string | null;
    rfc: string | null;
    curp: string | null;
    nss: string | null;
    notas: string | null;
    contacto_emergencia: {
        nombre: string | null;
        parentesco: string | null;
        telefono: string | null;
    };
    historial: MovimientoEstatus[];
};
