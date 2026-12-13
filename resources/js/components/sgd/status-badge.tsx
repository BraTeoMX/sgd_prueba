import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type Tono = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

const tonos: Record<Tono, string> = {
    neutral: 'bg-muted text-muted-foreground ring-border',
    success:
        'bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:text-emerald-400',
    warning:
        'bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-400',
    danger: 'bg-red-500/10 text-red-700 ring-red-500/20 dark:text-red-400',
    info: 'bg-sky-500/10 text-sky-700 ring-sky-500/20 dark:text-sky-400',
};

const puntos: Record<Tono, string> = {
    neutral: 'bg-muted-foreground/60',
    success: 'bg-emerald-500',
    warning: 'bg-amber-500',
    danger: 'bg-red-500',
    info: 'bg-sky-500',
};

export default function StatusBadge({
    tone = 'neutral',
    children,
    className,
}: {
    tone?: Tono;
    children: ReactNode;
    className?: string;
}) {
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset',
                tonos[tone],
                className,
            )}
        >
            <span className={cn('size-1.5 rounded-full', puntos[tone])} />
            {children}
        </span>
    );
}
