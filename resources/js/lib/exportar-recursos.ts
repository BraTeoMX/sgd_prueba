import type { Workbook, Worksheet } from 'exceljs';
import { FORMAS_ACCESO, RESGUARDOS, formatoLinea, lineasDe } from '@/types/recursos';
import type { Acceso, Colaborador, EquipoColaborador, SistemaAcceso } from '@/types/recursos';

/**
 * Reporte de Recursos por colaborador en Excel, con tres hojas:
 *  - Resumen: una fila por colaborador, una columna por tipo de equipo
 *    (marca, modelo y serie) y una por acceso (con el usuario, no un ✓).
 *  - Equipos: una fila por equipo asignado, con todos sus datos.
 *  - Accesos: una fila por acceso (activos y revocados), sin contraseñas.
 */
export async function exportarRecursos(colaboradores: Colaborador[], sistemas: SistemaAcceso[], filtros: string): Promise<void> {
    // exceljs se carga solo al exportar, para no hacer más pesada la página.
    const modulo = await import('exceljs');
    const ExcelJS = ('default' in modulo ? modulo.default : modulo) as typeof modulo;
    const libro = new ExcelJS.Workbook();
    libro.creator = '7mGO';
    libro.created = new Date();

    hojaResumen(libro, colaboradores, sistemas, filtros);
    hojaEquipos(libro, colaboradores);
    hojaAccesos(libro, colaboradores);

    const buffer = await libro.xlsx.writeBuffer();
    descargar(
        new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
        `Recursos por colaborador ${fechaArchivo()}.xlsx`,
    );
}

// ---------------------------------------------------------------------------
// Hojas
// ---------------------------------------------------------------------------

export function hojaResumen(libro: Workbook, colaboradores: Colaborador[], sistemas: SistemaAcceso[], filtros: string): Worksheet {
    const hoja = libro.addWorksheet('Resumen', { properties: { defaultRowHeight: 18 } });

    // Tipos de equipo presentes, en el orden del catálogo.
    const tipos = Array.from(
        new Map(colaboradores.flatMap((c) => c.equipos).map((e) => [e.tipo.nombre, e.tipo.orden ?? 0])).entries(),
    )
        .sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]))
        .map(([nombre]) => nombre);

    const accesos = sistemas.filter((s) => s.tipo === 'sistema');
    const unidades = sistemas.filter((s) => s.tipo === 'unidad');
    // Accesos que ya no están en el catálogo activo pero alguien tiene.
    const extra = Array.from(
        new Map(
            colaboradores
                .flatMap((c) => activos(c))
                .filter((a) => !sistemas.some((s) => s.id === a.sistema.id))
                .map((a) => [a.sistema.id, a.sistema]),
        ).values(),
    );

    const columnas: { titulo: string; ancho: number; valor: (c: Colaborador) => string }[] = [
        { titulo: 'Empresa', ancho: 14, valor: (c) => c.empresa?.nombre ?? '' },
        { titulo: 'Clave', ancho: 11, valor: (c) => c.clave },
        { titulo: 'Colaborador', ancho: 32, valor: (c) => c.nombre },
        { titulo: 'Puesto', ancho: 24, valor: (c) => c.puesto ?? '' },
        { titulo: 'Área', ancho: 18, valor: (c) => c.area ?? '' },
        ...tipos.map((tipo) => ({
            titulo: tipo,
            ancho: 34,
            valor: (c: Colaborador) =>
                c.equipos
                    .filter((e) => e.tipo.nombre === tipo)
                    .map(descripcionEquipo)
                    .join('\n') || '—',
        })),
        {
            titulo: 'Líneas de la empresa',
            ancho: 30,
            valor: (c) =>
                lineasDe(c)
                    .map((l) => `${formatoLinea(l.numero)}${l.compania ? ` (${l.compania})` : ''} · ${l.origen === 'unidad' ? l.detalle : 'Celular'}`)
                    .join('\n') || (c.requiere_celular ? 'Pendiente' : '—'),
        },
        ...[...accesos, ...extra.filter((s) => s.tipo === 'sistema')].map((s) => ({
            titulo: s.nombre,
            ancho: 30,
            valor: (c: Colaborador) =>
                activos(c)
                    .filter((a) => a.sistema.id === s.id)
                    .map(resumenAcceso)
                    .join('\n') || '—',
        })),
        ...[...unidades, ...extra.filter((s) => s.tipo === 'unidad')].map((s) => ({
            titulo: s.nombre,
            ancho: 40,
            valor: (c: Colaborador) =>
                activos(c)
                    .filter((a) => a.sistema.id === s.id)
                    .map(resumenUnidad)
                    .join('\n') || '—',
        })),
    ];

    encabezadoReporte(hoja, 'Recursos por colaborador', `${colaboradores.length} colaboradores activos · ${filtros}`, columnas.length);

    const filaTitulos = hoja.addRow(columnas.map((c) => c.titulo));
    estiloTitulos(filaTitulos);

    colaboradores.forEach((c) => {
        const fila = hoja.addRow(columnas.map((col) => col.valor(c)));
        fila.alignment = { vertical: 'top', wrapText: true };
        fila.eachCell((celda) => {
            if (celda.value === '—' || celda.value === 'Pendiente') {
                celda.font = { color: { argb: celda.value === 'Pendiente' ? 'FFB45309' : 'FF9CA3AF' } };
            }
        });
    });

    columnas.forEach((c, i) => (hoja.getColumn(i + 1).width = c.ancho));
    finalizarTabla(hoja, filaTitulos.number, columnas.length, 3);

    return hoja;
}

export function hojaEquipos(libro: Workbook, colaboradores: Colaborador[]): Worksheet {
    const hoja = libro.addWorksheet('Equipos');
    const titulos = [
        ['Empresa', 14],
        ['Clave', 11],
        ['Colaborador', 32],
        ['Tipo de equipo', 16],
        ['Marca', 14],
        ['Modelo', 22],
        ['No. de serie', 18],
        ['IMEI', 18],
        ['Línea', 15],
        ['Compañía', 12],
        ['Etiqueta', 10],
        ['Folio de asignación', 12],
        ['Fecha de entrega', 13],
        ['Comodato', 18],
        ['Estatus del comodato', 18],
    ] as const;

    encabezadoReporte(hoja, 'Equipos asignados', `${colaboradores.reduce((n, c) => n + c.equipos.length, 0)} equipos`, titulos.length);
    const filaTitulos = hoja.addRow(titulos.map(([t]) => t));
    estiloTitulos(filaTitulos);

    colaboradores.forEach((c) =>
        c.equipos.forEach((e) => {
            hoja.addRow([
                c.empresa?.nombre ?? '',
                c.clave,
                c.nombre,
                e.tipo.nombre,
                e.marca ?? '',
                e.modelo ?? '',
                e.numero_serie ?? '',
                e.imei ?? '',
                e.numero_linea ? formatoLinea(e.numero_linea) : '',
                e.compania ?? '',
                e.etiqueta,
                e.asignacion,
                fecha(e.fecha_entrega),
                e.comodato?.folio ?? 'Sin comodato',
                e.comodato ? (e.comodato.estatus === 'firmado' ? 'Firmado' : 'Pendiente de firma') : '',
            ]).alignment = { vertical: 'top' };
        }),
    );

    titulos.forEach(([, ancho], i) => (hoja.getColumn(i + 1).width = ancho));
    hoja.getColumn(13).numFmt = 'dd/mm/yyyy';
    finalizarTabla(hoja, filaTitulos.number, titulos.length, 3);

    return hoja;
}

export function hojaAccesos(libro: Workbook, colaboradores: Colaborador[]): Worksheet {
    const hoja = libro.addWorksheet('Accesos');
    const titulos = [
        ['Empresa', 14],
        ['Clave', 11],
        ['Colaborador', 32],
        ['Acceso', 26],
        ['Estatus', 10],
        ['Forma de acceso', 24],
        ['Usuario / identificador', 30],
        ['Rol o permiso', 18],
        ['Contraseña', 26],
        ['Unidad', 14],
        ['Cámara (marca y modelo)', 24],
        ['Línea de la cámara', 18],
        ['Fecha de alta', 13],
        ['Otorgado por', 18],
        ['Fecha de revocación', 13],
        ['Motivo de revocación', 28],
        ['Notas', 34],
    ] as const;

    const filas = colaboradores.flatMap((c) =>
        [...c.accesos].sort((a, b) => Number(a.estatus === 'revocado') - Number(b.estatus === 'revocado')).map((a) => ({ c, a })),
    );

    encabezadoReporte(
        hoja,
        'Accesos por colaborador',
        `${filas.filter((f) => f.a.estatus === 'activo').length} activos · ${filas.filter((f) => f.a.estatus === 'revocado').length} revocados · no incluye contraseñas`,
        titulos.length,
    );
    const filaTitulos = hoja.addRow(titulos.map(([t]) => t));
    estiloTitulos(filaTitulos);

    filas.forEach(({ c, a }) => {
        const unidad = a.sistema.tipo === 'unidad';
        const fila = hoja.addRow([
            c.empresa?.nombre ?? '',
            c.clave,
            c.nombre,
            a.sistema.nombre,
            a.estatus === 'activo' ? 'Activo' : 'Revocado',
            unidad ? 'Acceso a unidad' : FORMAS_ACCESO[a.forma_acceso],
            unidad ? '' : (a.usuario ?? ''),
            a.rol ?? '',
            unidad || !a.resguardo_contrasena ? '' : RESGUARDOS[a.resguardo_contrasena],
            a.referencia ?? '',
            a.equipo ? [a.equipo.descripcion, a.equipo.numero_serie ? `S/N ${a.equipo.numero_serie}` : ''].filter(Boolean).join(' · ') : '',
            a.equipo?.numero_linea ? `${formatoLinea(a.equipo.numero_linea)}${a.equipo.compania ? ` (${a.equipo.compania})` : ''}` : '',
            fecha(a.fecha_alta),
            a.otorgado_por ?? '',
            a.fecha_revocacion ? fecha(a.fecha_revocacion) : '',
            a.motivo_revocacion ?? '',
            a.notas ?? '',
        ]);
        fila.alignment = { vertical: 'top', wrapText: true };

        if (a.estatus === 'revocado') {
            fila.font = { color: { argb: 'FF9CA3AF' } };
        }
    });

    titulos.forEach(([, ancho], i) => (hoja.getColumn(i + 1).width = ancho));
    [13, 15].forEach((n) => (hoja.getColumn(n).numFmt = 'dd/mm/yyyy'));
    finalizarTabla(hoja, filaTitulos.number, titulos.length, 3);

    return hoja;
}

// ---------------------------------------------------------------------------
// Textos
// ---------------------------------------------------------------------------

const activos = (c: Colaborador) => c.accesos.filter((a) => a.estatus === 'activo');

/** "Lenovo ThinkPad E14 Gen 5 · S/N PF4KX9Z2" (o IMEI si es celular). */
export function descripcionEquipo(e: EquipoColaborador): string {
    const nombre = [e.marca, e.modelo].filter(Boolean).join(' ') || e.tipo.nombre;
    const id = e.imei ? `IMEI ${e.imei}` : e.numero_serie ? `S/N ${e.numero_serie}` : '';

    return [nombre, id].filter(Boolean).join(' · ');
}

/** "usuario1@wisphub (Administrador)"; sin usuario, la forma de acceso. */
export function resumenAcceso(a: Acceso): string {
    const base = a.usuario || FORMAS_ACCESO[a.forma_acceso];

    return a.rol ? `${base} (${a.rol})` : base;
}

/** "Unidad 045 · Cámara Hikvision AE-DC5013 · 55 1234 5678 (Telcel)". */
export function resumenUnidad(a: Acceso): string {
    return [
        a.referencia ? `Unidad ${a.referencia}` : '',
        a.equipo?.descripcion ? `Cámara ${a.equipo.descripcion}` : '',
        a.equipo?.numero_linea ? `${formatoLinea(a.equipo.numero_linea)}${a.equipo.compania ? ` (${a.equipo.compania})` : ''}` : '',
    ]
        .filter(Boolean)
        .join(' · ');
}

// ---------------------------------------------------------------------------
// Formato
// ---------------------------------------------------------------------------

const AZUL = 'FF1F3A5F';

function encabezadoReporte(hoja: Worksheet, titulo: string, detalle: string, columnas: number) {
    hoja.addRow([`7mGO · ${titulo}`]).font = { bold: true, size: 14 };
    hoja.addRow([`Generado el ${new Date().toLocaleString('es-MX')} · ${detalle}`]).font = { size: 9, color: { argb: 'FF6B7280' } };
    hoja.mergeCells(1, 1, 1, Math.max(columnas, 1));
    hoja.mergeCells(2, 1, 2, Math.max(columnas, 1));
}

function estiloTitulos(fila: ReturnType<Worksheet['addRow']>) {
    fila.height = 32;
    fila.eachCell((celda) => {
        celda.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        celda.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL } };
        celda.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
        celda.border = { bottom: { style: 'thin', color: { argb: 'FF000000' } } };
    });
}

/** Filtros, encabezado y primeras columnas fijos, bordes finos. */
function finalizarTabla(hoja: Worksheet, filaTitulos: number, columnas: number, columnasFijas: number) {
    hoja.autoFilter = { from: { row: filaTitulos, column: 1 }, to: { row: Math.max(hoja.rowCount, filaTitulos), column: columnas } };
    hoja.views = [{ state: 'frozen', xSplit: columnasFijas, ySplit: filaTitulos }];

    for (let r = filaTitulos + 1; r <= hoja.rowCount; r++) {
        const fila = hoja.getRow(r);

        for (let col = 1; col <= columnas; col++) {
            fila.getCell(col).border = { bottom: { style: 'hair', color: { argb: 'FFD1D5DB' } } };
        }

        if ((r - filaTitulos) % 2 === 0) {
            for (let col = 1; col <= columnas; col++) {
                fila.getCell(col).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F7FA' } };
            }
        }
    }
}

/** 'AAAA-MM-DD' → fecha de Excel (sin desfase de zona horaria). */
function fecha(iso: string): Date {
    const [a, m, d] = iso.split('-').map(Number);

    return new Date(Date.UTC(a, m - 1, d));
}

function fechaArchivo(): string {
    const hoy = new Date();

    return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
}

function descargar(blob: Blob, nombre: string) {
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
