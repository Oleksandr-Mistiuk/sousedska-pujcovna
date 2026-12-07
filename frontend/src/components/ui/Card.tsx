import type { ReactNode } from 'react';
import { classNames } from '../../utils/classNames.ts';

interface CardProps {
  title?: string;
  children: ReactNode;
  className?: string;
  as?: 'section' | 'article' | 'div';
}

export function Card({ title, children, className, as: Element = 'section' }: CardProps) {
  return (
    <Element className={classNames('rounded-2xl border border-line bg-card p-4.5', className)}>
      {title && <h2 className="mb-3 text-lg/tight font-bold">{title}</h2>}
      {children}
    </Element>
  );
}
