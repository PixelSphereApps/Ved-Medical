import Link from 'next/link';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  href?: string;
  compact?: boolean;
  className?: string;
}

export function BrandLogo({
  href = '/dashboard',
  compact = false,
  className,
}: BrandLogoProps) {
  const content = (
    <div className={cn('flex items-center gap-2.5', className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/logo-transparent.png"
        alt="Medicine Sphere Logo"
        className="h-9 w-9 shrink-0 rounded-lg object-contain bg-white border border-slate-200 p-0.5 shadow-2xs"
      />
      <div className="min-w-0">
        <div className="truncate text-sm font-bold tracking-tight text-emerald-950">
          Medicine Sphere
        </div>
        {!compact && (
          <div className="truncate text-[11px] font-medium text-teal-700">
            by Pixel Sphere
          </div>
        )}
      </div>
    </div>
  );

  if (!href) return content;
  return <Link href={href}>{content}</Link>;
}
