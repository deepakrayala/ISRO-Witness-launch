import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
}

export function GlassCard({ children, className, hover = false }: GlassCardProps) {
  return (
    <div
      className={cn(
        'glass-panel rounded-2xl shadow-glass',
        hover && 'glass-panel-hover',
        className
      )}
    >
      {children}
    </div>
  );
}
