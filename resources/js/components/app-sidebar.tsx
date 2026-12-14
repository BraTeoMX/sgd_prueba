import { Link } from '@inertiajs/react';
import {
    ArrowLeftRight,
    ClipboardList,
    FileSignature,
    LayoutGrid,
    MonitorSmartphone,
    UserCog,
    Users,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import type { NavGroup } from '@/types';

/**
 * Módulos del SGD. Cada grupo es una sección del menú lateral;
 * para agregar una vista nueva basta con sumarla al grupo que corresponda.
 */
const navGroups: NavGroup[] = [
    {
        label: 'General',
        items: [{ title: 'Panel', href: dashboard(), icon: LayoutGrid }],
    },
    {
        label: 'Capital humano',
        items: [
            {
                title: 'Empleados',
                href: '/capital-humano/empleados',
                icon: Users,
            },
        ],
    },
    {
        label: 'Activos de TI',
        items: [
            {
                title: 'Inventario de equipos',
                href: '/activos-ti/equipos',
                icon: MonitorSmartphone,
            },
            {
                title: 'Asignaciones',
                href: '/activos-ti/asignaciones',
                icon: ArrowLeftRight,
            },
            {
                title: 'Comodatos',
                href: '/activos-ti/comodatos',
                icon: FileSignature,
            },
            {
                title: 'Recursos por colaborador',
                href: '/activos-ti/recursos',
                icon: UserCog,
            },
        ],
    },
    {
        label: 'Compras',
        items: [
            {
                title: 'Requisiciones',
                href: '/compras/requisiciones',
                icon: ClipboardList,
            },
        ],
    },
];

export function AppSidebar() {
    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent className="gap-4">
                {navGroups.map((group) => (
                    <NavMain
                        key={group.label}
                        label={group.label}
                        items={group.items}
                    />
                ))}
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
