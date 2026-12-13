/** Utilidades de formato para es-MX. */

/** Convierte 'AAAA-MM-DD' a fecha local sin desfase por zona horaria. */
export function aFecha(valor: string): Date {
    const [anio, mes, dia] = valor.split('-').map(Number);

    return new Date(anio, mes - 1, dia);
}

export function formatoFecha(valor: string | null | undefined): string {
    if (!valor) {
        return '—';
    }

    return aFecha(valor).toLocaleDateString('es-MX', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

export function iniciales(nombre: string): string {
    return nombre
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((parte) => parte[0])
        .join('')
        .toUpperCase();
}

/** Hoy en formato 'AAAA-MM-DD' (hora local). */
export function hoyISO(): string {
    const hoy = new Date();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');

    return `${hoy.getFullYear()}-${mes}-${dia}`;
}
