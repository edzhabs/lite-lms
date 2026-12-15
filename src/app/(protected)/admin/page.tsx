import { ShieldCheck } from 'lucide-react';
import { ConsultationPanel } from '@/features/consultations/components/consultation-panel';
import { requireRole } from '@/lib/auth/session';

export const metadata = { title: 'Admin dashboard' };

export default async function AdminDashboard() {
  const user = await requireRole('admin');

  return (
    <div className="space-y-7">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="page-title">All consultations</h1>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e5f3eb] px-3 py-1.5 text-sm font-semibold text-primary">
            <ShieldCheck className="size-4" aria-hidden />
            Admin
          </span>
        </div>
        <p className="mt-2 text-sm wrap-anywhere text-muted">Signed in as {user.email}</p>
      </div>
      <ConsultationPanel role="admin" userId={user.id} />
    </div>
  );
}
