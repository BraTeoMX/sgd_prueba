/** Tipos de las props de RecursoController (Recursos por colaborador). */

export type TipoSistema = 'sistema' | 'unidad';

export type SistemaAcceso = { id: number; nombre: string; tipo: TipoSistema };

export type FormaAcceso = 'usuario_contrasena' | 'google' | 'microsoft' | 'app_movil' | 'llave' | 'otro';

export type ResguardoContrasena = 'entregada_usuario' | 'gestor' | 'cambio_primer_inicio' | 'no_aplica';

export type CamaraUnidad = {
    id: number;
    etiqueta: string;
    descripcion: string;
    numero_serie?: string | null;
    imei?: string | null;
    numero_linea: string | null;
    compania: string | null;
};

export type Acceso = {
    id: number;
    sistema: SistemaAcceso;
    forma_acceso: FormaAcceso;
    usuario: string | null;
    rol: string | null;
    resguardo_contrasena: ResguardoContrasena | null;
    equipo: CamaraUnidad | null;
    referencia: string | null;
    estatus: 'activo' | 'revocado';
    fecha_alta: string;
    fecha_revocacion: string | null;
    motivo_revocacion: string | null;
    notas: string | null;
    otorgado_por: string | null;
    revocado_por: string | null;
};

export type EquipoColaborador = {
    asignacion: string;
    fecha_entrega: string;
    etiqueta: string;
    tipo: { nombre: string; icono: string; orden: number };
    descripcion: string;
    marca: string | null;
    modelo: string | null;
    numero_serie: string | null;
    imei: string | null;
    numero_linea: string | null;
    compania: string | null;
    comodato: { folio: string; estatus: 'generado' | 'firmado' | 'cancelado' } | null;
};

export type Colaborador = {
    id: number;
    clave: string;
    nombre: string;
    puesto: string | null;
    area: string | null;
    empresa: { id: number; nombre: string } | null;
    correo_corporativo: string | null;
    requiere_celular: boolean;
    equipos: EquipoColaborador[];
    accesos: Acceso[];
};

/** Línea de la empresa: de un celular asignado o del chip de la cámara de una unidad. */
export type LineaColaborador = {
    numero: string;
    compania: string | null;
    origen: 'celular' | 'unidad';
    etiqueta: string;
    detalle: string;
};

export const FORMAS_ACCESO: Record<FormaAcceso, string> = {
    usuario_contrasena: 'Usuario y contraseña',
    google: 'Inicio de sesión con Google',
    microsoft: 'Inicio de sesión con Microsoft',
    app_movil: 'App móvil',
    llave: 'Llave, token o tarjeta',
    otro: 'Otro',
};

export const RESGUARDOS: Record<ResguardoContrasena, string> = {
    entregada_usuario: 'Entregada al colaborador',
    gestor: 'En gestor de contraseñas',
    cambio_primer_inicio: 'Cambio en primer inicio de sesión',
    no_aplica: 'No aplica',
};

/** Líneas vigentes del colaborador (celulares asignados + cámaras de unidades con acceso activo). */
export function lineasDe(c: Colaborador): LineaColaborador[] {
    const deEquipos: LineaColaborador[] = c.equipos
        .filter((e) => e.numero_linea)
        .map((e) => ({
            numero: e.numero_linea!,
            compania: e.compania,
            origen: 'celular',
            etiqueta: e.etiqueta,
            detalle: e.tipo.nombre,
        }));

    const deUnidades: LineaColaborador[] = c.accesos
        .filter((a) => a.estatus === 'activo' && a.equipo?.numero_linea)
        .map((a) => ({
            numero: a.equipo!.numero_linea!,
            compania: a.equipo!.compania,
            origen: 'unidad',
            etiqueta: a.equipo!.etiqueta,
            detalle: a.referencia ? `Unidad ${a.referencia}` : a.sistema.nombre,
        }));

    return [...deEquipos, ...deUnidades];
}

/** '5512345678' → '55 1234 5678'. */
export function formatoLinea(numero: string): string {
    const d = numero.replace(/\D/g, '');

    return d.length === 10 ? `${d.slice(0, 2)} ${d.slice(2, 6)} ${d.slice(6)}` : numero;
}
