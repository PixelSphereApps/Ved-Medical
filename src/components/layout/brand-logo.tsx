import Link from 'next/link';
import { ShieldPlus } from 'lucide-react';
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
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-900 text-white shadow-xs">
        <ShieldPlus className="h-5 w-5 text-teal-300" />
      </div>
      <div className="min-w-0">
        <div className="truncate text-sm font-bold tracking-tight text-emerald-950">
          Ved Medical Agency
        </div>
        {!compact && (
          <div className="truncate text-[11px] font-medium text-teal-700">
            Bhadohi, UP – 221409
          </div>
        )}
      </div>
    </div>
  );

  if (!href) return content;
  return <Link href={href}>{content}</Link>;
}
