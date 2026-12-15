/**
 * Plantillas del formato de requisición de compra por empresa.
 *
 * Nomenclatura (PRMC-01): EMPRESA - FO (Formato) AL (Almacén) - consecutivo
 *   7M-FOAL-01 / Go-FOAL-01
 * Si Control Documental asigna otro consecutivo o una nueva revisión,
 * solo hay que actualizar estos valores.
 */
import { PLANTILLAS as PLANTILLAS_EMPRESA } from '@/lib/plantillas-comodato';
import type { ClavePlantilla, PlantillaComodato } from '@/lib/plantillas-comodato';

export type PlantillaRequisicion = PlantillaComodato;

const COMUN = {
    nombreDocumento: 'Requisición de Compra',
    revision: '00',
    fechaEmision: '15-dic-26',
    fechaRevision: '15-dic-26',
};

export const PLANTILLAS_REQUISICION: Record<ClavePlantilla, PlantillaRequisicion> = {
    '7M': { ...PLANTILLAS_EMPRESA['7M'], ...COMUN, codigo: '7M-FOAL-01' },
    GO: { ...PLANTILLAS_EMPRESA.GO, ...COMUN, codigo: 'Go-FOAL-01' },
};

/** Firmas por defecto: se pueden quitar o agregar más en la vista. */
export const ROLES_FIRMA = ['Solicita', 'Elabora', 'Autoriza', 'Recibe'] as const;
