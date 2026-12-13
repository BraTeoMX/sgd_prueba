import { Link } from '@inertiajs/react';
import {
    ArrowLeftRight,
    BookOpen,
    ClipboardList,
    FolderGit2,
    LayoutGrid,
    MonitorSmartphone,
    Users,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavFooter } from '@/components/nav-footer';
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
import type { NavGroup, NavItem } from '@/types';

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

const footerNavItems: NavItem[] = [
    {
        title: 'Repositorio',
        href: 'https://github.com/laravel/react-starter-kit',
        icon: FolderGit2,
    },
    {
        title: 'Documentación',
        href: 'https://laravel.com/docs/starter-kits#react',
        icon: BookOpen,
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
                <NavFooter items={footerNavItems} className="mt-auto" />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
