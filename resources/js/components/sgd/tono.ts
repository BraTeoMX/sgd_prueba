import type { Tono } from '@/components/sgd/status-badge';

/** Clases de color para etiquetas/botones según el campo `color` de un catálogo. */
const CLASES: Record<Tono, string> = {
    neutral: 'bg-muted text-muted-foreground ring-border',
    success: 'bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:text-emerald-400',
    warning: 'bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-400',
    danger: 'bg-red-500/10 text-red-700 ring-red-500/20 dark:text-red-400',
    info: 'bg-sky-500/10 text-sky-700 ring-sky-500/20 dark:text-sky-400',
};

export function claseTono(color: string): string {
    return color in CLASES ? CLASES[color as Tono] : CLASES.neutral;
}
