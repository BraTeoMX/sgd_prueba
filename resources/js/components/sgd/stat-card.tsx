import type { LucideIcon } from 'lucide-react';
import type { Tono } from '@/components/sgd/status-badge';
import { cn } from '@/lib/utils';

const iconos: Record<Tono, string> = {
    neutral: 'bg-muted text-foreground',
    success: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    warning: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    danger: 'bg-red-500/10 text-red-600 dark:text-red-400',
    info: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
};

export default function StatCard({
    title,
    value,
    hint,
    icon: Icon,
    tone = 'neutral',
}: {
    title: string;
    value: string | number;
    hint?: string;
    icon: LucideIcon;
    tone?: Tono;
}) {
    return (
        <div className="flex items-start justify-between gap-4 rounded-xl border border-sidebar-border/70 bg-card p-5 dark:border-sidebar-border">
            <div className="space-y-1">
                <p className="text-sm text-muted-foreground">{title}</p>
                <p className="text-2xl font-semibold tracking-tight tabular-nums">
                    {value}
                </p>
                {hint && (
                    <p className="text-xs text-muted-foreground">{hint}</p>
                )}
            </div>
            <div
                className={cn(
                    'flex size-10 shrink-0 items-center justify-center rounded-lg',
                    iconos[tone],
                )}
            >
                <Icon className="size-5" />
            </div>
        </div>
    );
}
