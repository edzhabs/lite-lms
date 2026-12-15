'use client';

import { Button } from '@/components/ui/button';

export default function DashboardError({ reset }: { reset: () => void }) {
  return (
    <div className="space-y-4">
      <h1 className="page-title">Unable to load consultations</h1>
      <p className="text-muted">Check your connection and try again.</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
