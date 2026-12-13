/** Tipos de las props que envía EmpleadoController@index. */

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

export type CatalogosEmpleados = {
    empresas: EmpresaCatalogo[];
    areas: AreaCatalogo[];
    estatus: { clave: string; nombre: string }[];
    jefes: { id: number; clave: string; nombre: string }[];
};
