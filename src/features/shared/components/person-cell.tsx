import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { initials } from '@/lib/format';
import { cn } from '@/lib/utils';

interface PersonCellProps {
  name: string;
  sub?: string;
  className?: string;
  size?: 'sm' | 'md';
}

/** Avatar + name + secondary line, for table cells and list rows. */
export function PersonCell({ name, sub, className, size = 'sm' }: PersonCellProps) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <Avatar className={size === 'sm' ? 'size-8' : 'size-10'}>
        <AvatarFallback className={size === 'sm' ? 'text-[11px]' : 'text-sm'}>{initials(name)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <div className="truncate font-medium">{name}</div>
        {sub ? <div className="truncate text-xs text-muted-foreground">{sub}</div> : null}
      </div>
    </div>
  );
}
