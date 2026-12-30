'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import LangToggle from './LangToggle';

export default function SiteHeader() {
  const p = usePathname();
  if (p.startsWith('/login') || p.startsWith('/admin')) return null;
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/90 shadow-[0_4px_18px_rgba(18,53,91,0.06)] backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3">
        <Link href="/" className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/portrait-sm.jpg" width={36} height={36} alt="" className="h-9 w-9 rounded-full object-cover ring-2 ring-mint" />
          <span className="leading-tight"><span dir="rtl" className="block font-display text-2xl font-bold text-navy">أمين المرابط</span><span className="block text-[11px] font-medium uppercase tracking-widest text-teal">Coach El Morabit</span></span>
        </Link>
        <LangToggle />
      </div>
    </header>
  );
}
