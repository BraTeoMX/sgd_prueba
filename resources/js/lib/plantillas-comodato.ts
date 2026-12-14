/**
 * Plantillas del formato de comodato por empresa.
 *
 * Nomenclatura según el procedimiento de Control Documental (PRMC-01):
 *   EMPRESA - TIPO(FO = Formato) ÁREA(SI = Sistemas) - CONSECUTIVO
 *   7M-FOSI-01 / Go-FOSI-01
 *
 * Si Control Documental asigna otro consecutivo o se emite una nueva
 * revisión, solo hay que actualizar estos valores.
 */

export type ClavePlantilla = '7M' | 'GO';

export type PlantillaComodato = {
    clave: ClavePlantilla;
    /** Nombre corto para el selector. */
    etiqueta: string;
    /** Razón social por defecto (se usa la de la tabla empresas si existe). */
    razonSocial: string;
    logo: string;
    codigo: string;
    nombreDocumento: string;
    revision: string;
    fechaEmision: string;
    fechaRevision: string;
};

const COMUN = {
    nombreDocumento: 'Comodato de Equipo de Cómputo y Comunicación',
    revision: '00',
    fechaEmision: '14-dic-26',
    fechaRevision: '14-dic-26',
};

export const PLANTILLAS: Record<ClavePlantilla, PlantillaComodato> = {
    '7M': {
        ...COMUN,
        clave: '7M',
        etiqueta: '7m Telecom',
        razonSocial: '7m Telecom S.A. de C.V.',
        logo: '/img/logos/7m-telecom.png',
        codigo: '7M-FOSI-01',
    },
    GO: {
        ...COMUN,
        clave: 'GO',
        etiqueta: 'Go Telecom',
        razonSocial: 'Go Telecom S.A. de C.V.',
        logo: '/img/logos/go-telecom.png',
        codigo: 'Go-FOSI-01',
    },
};

/** Plantilla que corresponde a una empresa del catálogo (por prefijo o nombre). */
export function plantillaDeEmpresa(empresa: { prefijo?: string | null; nombre: string } | undefined): ClavePlantilla | null {
    if (!empresa) {
        return null;
    }

    const texto = `${empresa.prefijo ?? ''} ${empresa.nombre}`.toUpperCase();

    if (/\b7M\b|7M TELECOM|7 M/.test(texto) || texto.trim().startsWith('7M')) {
        return '7M';
    }

    if (/\bGO\b|GO TELECOM/.test(texto) || texto.trim().startsWith('GO')) {
        return 'GO';
    }

    return null;
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MESES_LARGOS = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

/** 'AAAA-MM-DD' → 'dd-mmm-aa' (formato del encabezado PRMC-01). */
export function fechaCorta(iso: string): string {
    const [a, m, d] = iso.split('-').map(Number);

    return `${String(d).padStart(2, '0')}-${MESES[m - 1]}-${String(a).slice(-2)}`;
}

/** 'AAAA-MM-DD' → '14 de diciembre de 2026'. */
export function fechaLarga(iso: string): string {
    const [a, m, d] = iso.split('-').map(Number);

    return `${d} de ${MESES_LARGOS[m - 1]} de ${a}`;
}
