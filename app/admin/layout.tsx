import Link from 'next/link';
import { redirect } from 'next/navigation';
import { serverClient } from '@/lib/supabase-server';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { data } = await (await serverClient()).rpc('is_admin');
  if (!data) redirect('/');
  return (
    <div data-wide>
      <nav className="mb-8 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-white p-3 text-sm shadow-[0_8px_24px_rgba(18,53,91,0.05)] [&>a]:rounded-full [&>a]:px-3 [&>a]:py-1.5 [&>a]:transition [&>a:hover]:bg-mint">
        <Link href="/admin" className="font-medium">Rendez-vous</Link>
        <Link href="/admin/clients">Clients</Link>
        <Link href="/admin/library">Bibliothèque</Link>
        <Link href="/admin/availability">Disponibilités</Link>
        <Link href="/admin/settings">Paramètres</Link>
        <Link href="/" className="ml-auto text-stone-500">← Espace client</Link>
      </nav>
      {children}
    </div>
  );
}
