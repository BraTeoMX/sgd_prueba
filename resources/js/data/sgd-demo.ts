/**
 * Datos de demostración para las vistas maquetadas del SGD.
 * Se reemplazarán por datos reales (props de Inertia) cuando se
 * definan las tablas de la base de datos.
 */

export type EstadoEmpleado = 'activo' | 'vacaciones' | 'incapacidad' | 'baja';

export type Empleado = {
    id: number;
    numero: string;
    nombre: string;
    puesto: string;
    departamento: string;
    sede: string;
    correo: string;
    ingreso: string;
    estado: EstadoEmpleado;
};

export type TipoEquipo =
    | 'laptop'
    | 'escritorio'
    | 'monitor'
    | 'impresora'
    | 'telefono'
    | 'tablet';

export type EstadoEquipo = 'disponible' | 'asignado' | 'mantenimiento' | 'baja';

export type Equipo = {
    id: number;
    etiqueta: string;
    tipo: TipoEquipo;
    marca: string;
    modelo: string;
    serie: string;
    especificaciones: string;
    estado: EstadoEquipo;
    empleadoId: number | null;
    sede: string;
    garantia: string;
    costo: number;
};

export type EstadoAsignacion = 'vigente' | 'pendiente_firma' | 'devuelto';

export type Asignacion = {
    id: number;
    folio: string;
    empleadoId: number;
    equipoId: number;
    fechaEntrega: string;
    fechaDevolucion: string | null;
    estado: EstadoAsignacion;
    accesorios: string[];
};

export type PrioridadRequisicion = 'baja' | 'media' | 'alta' | 'urgente';

export type EstadoRequisicion =
    | 'borrador'
    | 'en_revision'
    | 'aprobada'
    | 'rechazada'
    | 'surtida';

export type Requisicion = {
    id: number;
    folio: string;
    solicitante: string;
    departamento: string;
    categoria: string;
    fecha: string;
    total: number;
    prioridad: PrioridadRequisicion;
    estado: EstadoRequisicion;
};

export const departamentos = [
    'Dirección General',
    'Tecnologías de la Información',
    'Finanzas',
    'Recursos Humanos',
    'Operaciones',
    'Ventas',
] as const;

export const sedes = [
    'CDMX · Corporativo',
    'Guadalajara',
    'Monterrey',
    'Querétaro',
] as const;

export const empleados: Empleado[] = [
    { id: 1, numero: 'EMP-0001', nombre: 'Mariana López Hernández', puesto: 'Directora General', departamento: 'Dirección General', sede: 'CDMX · Corporativo', correo: 'mariana.lopez@empresa.mx', ingreso: '2018-02-12', estado: 'activo' },
    { id: 2, numero: 'EMP-0007', nombre: 'Jorge Ramírez Ortega', puesto: 'Gerente de TI', departamento: 'Tecnologías de la Información', sede: 'CDMX · Corporativo', correo: 'jorge.ramirez@empresa.mx', ingreso: '2019-06-03', estado: 'activo' },
    { id: 3, numero: 'EMP-0012', nombre: 'Daniela Torres Méndez', puesto: 'Analista de soporte', departamento: 'Tecnologías de la Información', sede: 'Guadalajara', correo: 'daniela.torres@empresa.mx', ingreso: '2022-01-17', estado: 'activo' },
    { id: 4, numero: 'EMP-0015', nombre: 'Luis Fernando García Ruiz', puesto: 'Contador Sr.', departamento: 'Finanzas', sede: 'CDMX · Corporativo', correo: 'luis.garcia@empresa.mx', ingreso: '2020-09-28', estado: 'vacaciones' },
    { id: 5, numero: 'EMP-0021', nombre: 'Sofía Martínez Aguilar', puesto: 'Coordinadora de RH', departamento: 'Recursos Humanos', sede: 'Monterrey', correo: 'sofia.martinez@empresa.mx', ingreso: '2021-04-05', estado: 'activo' },
    { id: 6, numero: 'EMP-0024', nombre: 'Ricardo Sánchez Vega', puesto: 'Supervisor de almacén', departamento: 'Operaciones', sede: 'Querétaro', correo: 'ricardo.sanchez@empresa.mx', ingreso: '2017-11-20', estado: 'incapacidad' },
    { id: 7, numero: 'EMP-0030', nombre: 'Valeria Cruz Domínguez', puesto: 'Ejecutiva de ventas', departamento: 'Ventas', sede: 'Guadalajara', correo: 'valeria.cruz@empresa.mx', ingreso: '2023-03-13', estado: 'activo' },
    { id: 8, numero: 'EMP-0033', nombre: 'Andrés Morales Castillo', puesto: 'Desarrollador full stack', departamento: 'Tecnologías de la Información', sede: 'CDMX · Corporativo', correo: 'andres.morales@empresa.mx', ingreso: '2024-07-01', estado: 'activo' },
    { id: 9, numero: 'EMP-0036', nombre: 'Fernanda Reyes Navarro', puesto: 'Analista financiera', departamento: 'Finanzas', sede: 'Monterrey', correo: 'fernanda.reyes@empresa.mx', ingreso: '2025-01-20', estado: 'activo' },
    { id: 10, numero: 'EMP-0039', nombre: 'Héctor Jiménez Salas', puesto: 'Gerente comercial', departamento: 'Ventas', sede: 'Monterrey', correo: 'hector.jimenez@empresa.mx', ingreso: '2016-05-09', estado: 'activo' },
    { id: 11, numero: 'EMP-0042', nombre: 'Paola Gutiérrez Flores', puesto: 'Auxiliar administrativa', departamento: 'Operaciones', sede: 'CDMX · Corporativo', correo: 'paola.gutierrez@empresa.mx', ingreso: '2026-11-03', estado: 'activo' },
    { id: 12, numero: 'EMP-0044', nombre: 'Emilio Vargas Rosales', puesto: 'Reclutador', departamento: 'Recursos Humanos', sede: 'CDMX · Corporativo', correo: 'emilio.vargas@empresa.mx', ingreso: '2026-12-01', estado: 'activo' },
    { id: 13, numero: 'EMP-0009', nombre: 'Gabriela Ponce León', puesto: 'Analista de compras', departamento: 'Operaciones', sede: 'Querétaro', correo: 'gabriela.ponce@empresa.mx', ingreso: '2019-08-19', estado: 'baja' },
];

export const equipos: Equipo[] = [
    { id: 1, etiqueta: 'TI-LAP-0101', tipo: 'laptop', marca: 'Lenovo', modelo: 'ThinkPad T14 Gen 5', serie: 'PF4X9K2A', especificaciones: 'Core Ultra 7 · 32 GB · 1 TB SSD', estado: 'asignado', empleadoId: 2, sede: 'CDMX · Corporativo', garantia: '2028-03-15', costo: 32500 },
    { id: 2, etiqueta: 'TI-LAP-0102', tipo: 'laptop', marca: 'Dell', modelo: 'Latitude 5450', serie: '8HJK2L3', especificaciones: 'Core i5 · 16 GB · 512 GB SSD', estado: 'asignado', empleadoId: 3, sede: 'Guadalajara', garantia: '2027-02-10', costo: 24900 },
    { id: 3, etiqueta: 'TI-LAP-0103', tipo: 'laptop', marca: 'Apple', modelo: 'MacBook Pro 14"', serie: 'C02FK3MD', especificaciones: 'M4 Pro · 24 GB · 1 TB SSD', estado: 'asignado', empleadoId: 8, sede: 'CDMX · Corporativo', garantia: '2027-01-20', costo: 48999 },
    { id: 4, etiqueta: 'TI-LAP-0104', tipo: 'laptop', marca: 'HP', modelo: 'EliteBook 840 G11', serie: '5CG4021X', especificaciones: 'Core Ultra 5 · 16 GB · 512 GB SSD', estado: 'disponible', empleadoId: null, sede: 'CDMX · Corporativo', garantia: '2028-06-30', costo: 27800 },
    { id: 5, etiqueta: 'TI-LAP-0105', tipo: 'laptop', marca: 'Lenovo', modelo: 'ThinkPad E14', serie: 'PF3Z8M1B', especificaciones: 'Ryzen 5 · 16 GB · 512 GB SSD', estado: 'disponible', empleadoId: null, sede: 'Monterrey', garantia: '2027-09-12', costo: 18900 },
    { id: 6, etiqueta: 'TI-DES-0040', tipo: 'escritorio', marca: 'Dell', modelo: 'OptiPlex 7020', serie: '3MNB7Q2', especificaciones: 'Core i7 · 16 GB · 512 GB SSD', estado: 'asignado', empleadoId: 4, sede: 'CDMX · Corporativo', garantia: '2027-01-05', costo: 21500 },
    { id: 7, etiqueta: 'TI-DES-0041', tipo: 'escritorio', marca: 'HP', modelo: 'ProDesk 400 G9', serie: 'MXL32019', especificaciones: 'Core i5 · 8 GB · 256 GB SSD', estado: 'mantenimiento', empleadoId: null, sede: 'Querétaro', garantia: '2026-12-28', costo: 15400 },
    { id: 8, etiqueta: 'TI-MON-0210', tipo: 'monitor', marca: 'LG', modelo: '27UP850 4K', serie: '312NTAB4', especificaciones: '27" · 4K · USB-C', estado: 'asignado', empleadoId: 8, sede: 'CDMX · Corporativo', garantia: '2027-08-01', costo: 8900 },
    { id: 9, etiqueta: 'TI-MON-0211', tipo: 'monitor', marca: 'Dell', modelo: 'P2425H', serie: 'CN0F7K2', especificaciones: '24" · Full HD', estado: 'disponible', empleadoId: null, sede: 'Guadalajara', garantia: '2028-02-14', costo: 4200 },
    { id: 10, etiqueta: 'TI-IMP-0012', tipo: 'impresora', marca: 'Brother', modelo: 'HL-L5210DN', serie: 'E78213K9', especificaciones: 'Láser monocromática · Red', estado: 'asignado', empleadoId: 5, sede: 'Monterrey', garantia: '2027-03-30', costo: 6700 },
    { id: 11, etiqueta: 'TI-TEL-0055', tipo: 'telefono', marca: 'Samsung', modelo: 'Galaxy A55', serie: 'R58W30KX', especificaciones: '128 GB · Línea corporativa', estado: 'asignado', empleadoId: 10, sede: 'Monterrey', garantia: '2027-01-31', costo: 7999 },
    { id: 12, etiqueta: 'TI-TAB-0008', tipo: 'tablet', marca: 'Apple', modelo: 'iPad 10ª gen', serie: 'DMPXK2L9', especificaciones: '64 GB · Wi-Fi', estado: 'disponible', empleadoId: null, sede: 'Querétaro', garantia: '2027-05-18', costo: 8499 },
    { id: 13, etiqueta: 'TI-LAP-0090', tipo: 'laptop', marca: 'Acer', modelo: 'TravelMate P2', serie: 'NXVK3AL0', especificaciones: 'Core i3 · 8 GB · 256 GB SSD', estado: 'baja', empleadoId: null, sede: 'CDMX · Corporativo', garantia: '2024-04-10', costo: 11200 },
    { id: 14, etiqueta: 'TI-LAP-0106', tipo: 'laptop', marca: 'Dell', modelo: 'Latitude 7450', serie: '9KLM3P4', especificaciones: 'Core Ultra 7 · 32 GB · 1 TB SSD', estado: 'asignado', empleadoId: 7, sede: 'Guadalajara', garantia: '2028-01-22', costo: 35200 },
];

export const asignaciones: Asignacion[] = [
    { id: 1, folio: 'ASG-2026-0031', empleadoId: 8, equipoId: 3, fechaEntrega: '2026-11-28', fechaDevolucion: null, estado: 'vigente', accesorios: ['Cargador', 'Mochila', 'Base / docking'] },
    { id: 2, folio: 'ASG-2026-0032', empleadoId: 8, equipoId: 8, fechaEntrega: '2026-11-28', fechaDevolucion: null, estado: 'vigente', accesorios: ['Cable USB-C'] },
    { id: 3, folio: 'ASG-2026-0033', empleadoId: 7, equipoId: 14, fechaEntrega: '2026-12-02', fechaDevolucion: null, estado: 'pendiente_firma', accesorios: ['Cargador', 'Mouse'] },
    { id: 4, folio: 'ASG-2026-0028', empleadoId: 2, equipoId: 1, fechaEntrega: '2026-10-14', fechaDevolucion: null, estado: 'vigente', accesorios: ['Cargador', 'Mouse', 'Teclado'] },
    { id: 5, folio: 'ASG-2026-0025', empleadoId: 3, equipoId: 2, fechaEntrega: '2026-09-01', fechaDevolucion: null, estado: 'vigente', accesorios: ['Cargador', 'Audífonos'] },
    { id: 6, folio: 'ASG-2026-0019', empleadoId: 13, equipoId: 4, fechaEntrega: '2026-03-10', fechaDevolucion: '2026-11-30', estado: 'devuelto', accesorios: ['Cargador'] },
    { id: 7, folio: 'ASG-2026-0034', empleadoId: 10, equipoId: 11, fechaEntrega: '2026-12-09', fechaDevolucion: null, estado: 'pendiente_firma', accesorios: ['Cargador', 'Funda'] },
];

export const requisiciones: Requisicion[] = [
    { id: 1, folio: 'REQ-2026-0148', solicitante: 'Jorge Ramírez Ortega', departamento: 'Tecnologías de la Información', categoria: 'Equipo de cómputo', fecha: '2026-12-11', total: 96280, prioridad: 'alta', estado: 'en_revision' },
    { id: 2, folio: 'REQ-2026-0147', solicitante: 'Sofía Martínez Aguilar', departamento: 'Recursos Humanos', categoria: 'Mobiliario', fecha: '2026-12-09', total: 18560, prioridad: 'media', estado: 'aprobada' },
    { id: 3, folio: 'REQ-2026-0145', solicitante: 'Andrés Morales Castillo', departamento: 'Tecnologías de la Información', categoria: 'Software y licencias', fecha: '2026-12-05', total: 41760, prioridad: 'urgente', estado: 'surtida' },
    { id: 4, folio: 'REQ-2026-0142', solicitante: 'Ricardo Sánchez Vega', departamento: 'Operaciones', categoria: 'Papelería y consumibles', fecha: '2026-11-29', total: 3248, prioridad: 'baja', estado: 'rechazada' },
    { id: 5, folio: 'REQ-2026-0149', solicitante: 'Valeria Cruz Domínguez', departamento: 'Ventas', categoria: 'Equipo de cómputo', fecha: '2026-12-12', total: 27840, prioridad: 'media', estado: 'borrador' },
];

export const categoriasRequisicion = [
    'Equipo de cómputo',
    'Software y licencias',
    'Mobiliario',
    'Papelería y consumibles',
    'Servicios',
    'Mantenimiento',
] as const;

/* ------------------------------------------------------------------ */
/* Utilidades de formato (es-MX)                                       */
/* ------------------------------------------------------------------ */

const moneda = new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
});

export function formatoMoneda(valor: number): string {
    return moneda.format(valor);
}

/** Convierte 'AAAA-MM-DD' a fecha local sin desfase por zona horaria. */
export function aFecha(valor: string): Date {
    const [anio, mes, dia] = valor.split('-').map(Number);

    return new Date(anio, mes - 1, dia);
}

export function formatoFecha(valor: string): string {
    return aFecha(valor).toLocaleDateString('es-MX', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

export function iniciales(nombre: string): string {
    return nombre
        .split(' ')
        .slice(0, 2)
        .map((parte) => parte[0])
        .join('')
        .toUpperCase();
}

export function buscarEmpleado(id: number | null): Empleado | undefined {
    return empleados.find((empleado) => empleado.id === id);
}

export function buscarEquipo(id: number | null): Equipo | undefined {
    return equipos.find((equipo) => equipo.id === id);
}
