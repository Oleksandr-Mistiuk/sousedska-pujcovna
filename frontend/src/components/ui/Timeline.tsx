export interface TimelineItem {
  key: string;
  title: string;
  description: string;
}

/** Vertical chronology with a dot per event. */
export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <ol className="relative ml-1.5 border-l-2 border-line">
      {items.map((item) => (
        <li key={item.key} className="relative mb-3.5 pl-5 last:mb-0">
          <span aria-hidden="true" className="absolute top-1.5 -left-[7px] size-3 rounded-full border-2 border-card bg-primary" />
          <b className="block">{item.title}</b>
          <span className="text-muted">{item.description}</span>
        </li>
      ))}
    </ol>
  );
}
