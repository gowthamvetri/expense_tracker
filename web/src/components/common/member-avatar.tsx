import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

interface MemberAvatarProps {
  name: string;
  className?: string;
}

export function MemberAvatar({ name, className }: MemberAvatarProps) {
  const initial = name.trim().charAt(0).toUpperCase() || '?';
  return (
    <Avatar className={cn('h-7 w-7 text-xs', className)}>
      <AvatarFallback className="bg-primary/10 font-medium text-primary">
        {initial}
      </AvatarFallback>
    </Avatar>
  );
}
