import { CoAdminNominator } from '@/components/admin/CoAdminNominator';

export default function CoAdminPage({ params }: { params: { classId: string } }) {
  return (
    <main>
      <h1 className="text-2xl font-semibold">Co-admin de classe</h1>
      <p className="mt-2 text-sm text-muted-foreground">Nomme un co-admin pour cette classe.</p>
      <div className="mt-6 max-w-xl">
        <CoAdminNominator scope="CLASS" classId={params.classId} />
      </div>
    </main>
  );
}
