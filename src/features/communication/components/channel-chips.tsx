import { Badge } from '@/components/ui/badge';
import type { Channel } from '@/features/communication/types';

const VARIANT: Record<Channel, 'info' | 'success' | 'warning' | 'secondary'> = {
  App: 'info',
  SMS: 'warning',
  WhatsApp: 'success',
  Email: 'secondary',
};

export function ChannelBadge({ channel }: { channel: Channel }) {
  return <Badge variant={VARIANT[channel]}>{channel}</Badge>;
}

export function ChannelChips({ channels }: { channels: Channel[] }) {
  if (!channels.length) return <span className="text-muted-foreground">—</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {channels.map((c) => (
        <ChannelBadge key={c} channel={c} />
      ))}
    </div>
  );
}
