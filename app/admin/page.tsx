import type { Metadata } from 'next';
import AdminDashboard from './AdminDashboard';

// Cloudflare Access protects /admin and /api/admin. This page is a static shell that talks to the admin API.
export const metadata: Metadata = {
    title: "Admin | Hao Lin",
    robots: { index: false, follow: false },
};

export default function AdminPage() {
    return <AdminDashboard/>;
}
