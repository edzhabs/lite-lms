import Link from 'next/link';

export default function UnavailableConsultation() {
  return (
    <div className="space-y-4">
      <h1 className="page-title">Consultation unavailable</h1>
      <p className="text-muted">This consultation cannot be rescheduled.</p>
      <Link className="text-link inline-block" href="/dashboard">
        Back to consultations
      </Link>
    </div>
  );
}
