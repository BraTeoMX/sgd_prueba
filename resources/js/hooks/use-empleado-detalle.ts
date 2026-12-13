import { useEffect, useState } from 'react';
import type { EmpleadoDetalle } from '@/types/empleados';

type Estado = {
    detalle: EmpleadoDetalle | null;
    cargando: boolean;
    error: string | null;
};

/**
 * Carga el detalle completo de un empleado (incluye datos sensibles e
 * historial) solo cuando se abre un formulario, en lugar de enviarlo en
 * el listado.
 */
export function useEmpleadoDetalle(clave: string | null): Estado {
    const [estado, setEstado] = useState<Estado>({
        detalle: null,
        cargando: false,
        error: null,
    });

    useEffect(() => {
        if (!clave) {
            return;
        }

        const control = new AbortController();
        setEstado({ detalle: null, cargando: true, error: null });

        fetch(`/capital-humano/empleados/${encodeURIComponent(clave)}`, {
            headers: { Accept: 'application/json' },
            credentials: 'same-origin',
            signal: control.signal,
        })
            .then(async (respuesta) => {
                if (!respuesta.ok) {
                    throw new Error(`Error ${respuesta.status}`);
                }

                const detalle = (await respuesta.json()) as EmpleadoDetalle;
                setEstado({ detalle, cargando: false, error: null });
            })
            .catch((error: unknown) => {
                if (control.signal.aborted) {
                    return;
                }

                setEstado({
                    detalle: null,
                    cargando: false,
                    error:
                        error instanceof Error
                            ? `No se pudo cargar el empleado (${error.message}).`
                            : 'No se pudo cargar el empleado.',
                });
            });

        return () => control.abort();
    }, [clave]);

    return estado;
}
