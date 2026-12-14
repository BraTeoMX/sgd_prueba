import { Cctv, Laptop, Monitor, MonitorSmartphone, Printer, Router, Server, Smartphone, Tablet } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

/** Ícono para cada valor de tipos_equipo.icono. */
const ICONOS: Record<string, LucideIcon> = {
    computadora: Server,
    laptop: Laptop,
    celular: Smartphone,
    tablet: Tablet,
    monitor: Monitor,
    impresora: Printer,
    red: Router,
    camara: Cctv,
};

export function iconoEquipo(clave: string): LucideIcon {
    return ICONOS[clave] ?? MonitorSmartphone;
}
