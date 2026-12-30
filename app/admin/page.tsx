import { serverClient } from '@/lib/supabase-server';
import { fmtDate, fmtTime, localDay } from '@/lib/format';
import { setStatus, createBooking, retryEmails } from './actions';

const ST: Record<string, string> = { confirmed: 'Confirmé', cancelled: 'Annulé', completed: 'Réalisée' };
const BADGE: Record<string, string> = {
  confirmed: 'bg-[#E3F4F2] text-[#085F69]',
  completed: 'bg-emerald-50 text-emerald-700',
  cancelled: 'bg-rose-50 text-rose-700',
};

type Booking = {
  id: string; ref: string; starts_at: string; ends_at: string; status: string;
  client: { full_name: string | null; email: string | null } | null;
};

function Actions({ b }: { b: Booking }) {
  if (b.status !== 'confirmed') return null;
  return (
    <span className="flex items-center gap-2">
      {['completed', 'cancelled'].map((st) => (
        <form key={st} action={setStatus}>
          <input type="hidden" name="id" value={b.id} /><input type="hidden" name="status" value={st} />
          <button className="btn2">{st === 'completed' ? 'Réalisée' : 'Annuler'}</button>
        </form>
      ))}
    </span>
  );
}

function BookingRows({ rows, empty }: { rows: Booking[]; empty: string }) {
  if (!rows.length) return <p className="card mt-3 text-sm text-stone-500">{empty}</p>;
  return (
    <ul className="card mt-3 divide-y divide-stone-200 p-0">
      {rows.map((b) => (
        <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
          <span><b>{b.client?.full_name || b.client?.email}</b><br />
            <span className="capitalize">{fmtDate(b.starts_at)}</span> · {fmtTime(b.starts_at)}–{fmtTime(b.ends_at)} · {b.ref}</span>
          <span className="flex items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${BADGE[b.status] ?? BADGE.confirmed}`}>{ST[b.status] ?? b.status}</span>
            <Actions b={b} />
          </span>
        </li>
      ))}
    </ul>
  );
}

export default async function Admin({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const { q = '', status = '' } = await searchParams;
  const sb = await serverClient();
  const { data } = await sb.from('bookings').select('id,ref,starts_at,ends_at,status,client:profiles(full_name,email)').order('starts_at', { ascending: false }).limit(300);
  const rows = (data ?? []) as unknown as Booking[];
  const { data: clients } = await sb.from('profiles').select('id,full_name,email').eq('role', 'client').eq('active', true).order('full_name');
  const { count } = await sb.from('email_outbox').select('*', { count: 'exact', head: true }).eq('status', 'failed');

  const todayKey = localDay(new Date());
  const today = rows
    .filter((b) => localDay(new Date(b.starts_at)) === todayKey && b.status !== 'cancelled')
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const done = rows.filter((b) => b.status === 'completed');
  const cancelled = rows.filter((b) => b.status === 'cancelled');
  const needle = q.trim().toLowerCase();
  const filtered = rows.filter((b) =>
    (!status || b.status === status) &&
    (!needle || [b.client?.full_name, b.client?.email, b.ref].some((v) => v?.toLowerCase().includes(needle))));

  return (
    <>
      <h1 className="text-2xl font-semibold text-navy">Rendez-vous</h1>
      {!!count && (
        <form action={retryEmails} className="mt-4 rounded-xl bg-amber-50 p-3 text-sm">
          {count} e-mail(s) non envoyé(s). <button className="underline">Réessayer l'envoi</button>
        </form>
      )}

      <section className="mt-6">
        <h2 className="text-lg font-semibold text-navy">Aujourd'hui <span className="text-sm font-medium text-muted">({today.length})</span></h2>
        {today.length === 0 ? <p className="card mt-3 text-sm text-stone-500">Aucune séance aujourd'hui.</p> : (
          <div className="card mt-3 overflow-x-auto p-0">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b border-line bg-mint/60 text-navy">
                <th className="px-4 py-3 font-semibold">Heure</th>
                <th className="px-4 py-3 font-semibold">Client</th>
                <th className="px-4 py-3 font-semibold">Référence</th>
                <th className="px-4 py-3 font-semibold">Statut</th>
                <th className="px-4 py-3 font-semibold">Actions</th>
              </tr></thead>
              <tbody className="divide-y divide-stone-200">
                {today.map((b) => (
                  <tr key={b.id}>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-navy">{fmtTime(b.starts_at)}–{fmtTime(b.ends_at)}</td>
                    <td className="px-4 py-3"><b>{b.client?.full_name || b.client?.email}</b></td>
                    <td className="px-4 py-3 text-muted">{b.ref}</td>
                    <td className="px-4 py-3"><span className={`rounded-full px-3 py-1 text-xs font-semibold ${BADGE[b.status] ?? BADGE.confirmed}`}>{ST[b.status] ?? b.status}</span></td>
                    <td className="px-4 py-3"><Actions b={b} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <form action={createBooking} className="card mt-6 grid gap-3 sm:grid-cols-3">
        <select name="client" required className="inp"><option value="">Client…</option>{clients?.map((c) => <option key={c.id} value={c.id}>{c.full_name || c.email}</option>)}</select>
        <input name="when" type="datetime-local" step={3600} required className="inp" />
        <button className="btn">Créer le rendez-vous</button>
      </form>

      <form method="get" className="card mt-6 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
        <input name="q" defaultValue={q} placeholder="Rechercher un client, un e-mail, une référence…" className="inp" />
        <select name="status" defaultValue={status} className="inp">
          <option value="">Tous les statuts</option>
          <option value="confirmed">Confirmé</option>
          <option value="completed">Réalisée</option>
          <option value="cancelled">Annulé</option>
        </select>
        <button className="btn">Filtrer</button>
      </form>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-navy">Tous les rendez-vous <span className="text-sm font-medium text-muted">({filtered.length})</span></h2>
        <BookingRows rows={filtered} empty="Aucun rendez-vous ne correspond." />
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-navy">Séances réalisées <span className="text-sm font-medium text-muted">({done.length})</span></h2>
        <BookingRows rows={done} empty="Aucune séance réalisée pour le moment." />
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-navy">Séances annulées <span className="text-sm font-medium text-muted">({cancelled.length})</span></h2>
        <BookingRows rows={cancelled} empty="Aucune séance annulée." />
      </section>
    </>
  );
}
