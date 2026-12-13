import { useEffect, useState } from 'react';

type Estado<T> = {
    detalle: T | null;
    cargando: boolean;
    error: string | null;
};

/**
 * Carga en JSON el detalle de un registro solo cuando se necesita (al abrir
 * un formulario). Con `url` en null no hace nada.
 */
export function useDetalle<T>(url: string | null): Estado<T> {
    const [estado, setEstado] = useState<Estado<T>>({ detalle: null, cargando: false, error: null });

    useEffect(() => {
        if (!url) {
            return;
        }

        const control = new AbortController();
        setEstado({ detalle: null, cargando: true, error: null });

        fetch(url, {
            headers: { Accept: 'application/json' },
            credentials: 'same-origin',
            signal: control.signal,
        })
            .then(async (respuesta) => {
                if (!respuesta.ok) {
                    throw new Error(`Error ${respuesta.status}`);
                }

                setEstado({ detalle: (await respuesta.json()) as T, cargando: false, error: null });
            })
            .catch((error: unknown) => {
                if (control.signal.aborted) {
                    return;
                }

                setEstado({
                    detalle: null,
                    cargando: false,
                    error: error instanceof Error ? `No se pudo cargar la información (${error.message}).` : 'No se pudo cargar la información.',
                });
            });

        return () => control.abort();
    }, [url]);

    return estado;
}
