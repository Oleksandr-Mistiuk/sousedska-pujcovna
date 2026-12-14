import type { DisputeDetail } from '../../types/dispute.ts';
import { evidenceCaption, PROBLEM_KIND_LABELS } from '../../utils/disputeMessages.ts';
import { Card } from '../ui/Card.tsx';
import { ItemPicture } from '../ui/ItemPicture.tsx';

/** Photos attached to the report and to an appeal. */
export function EvidenceGallery({ detail }: { detail: DisputeDetail }) {
  const { dispute, item } = detail;
  return (
    <Card title="Fotodokumentace" className="mb-3.5">
      {dispute.evidence.length === 0 ? (
        <p className="text-muted">Bez fotografií – typ incidentu: {PROBLEM_KIND_LABELS[dispute.kind]}.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
          {dispute.evidence.map((evidence, index) => {
            const caption = evidenceCaption(evidence, index);
            return (
              <figure key={`${evidence.addedAt}-${String(index)}`}>
                {evidence.imageUrl ? (
                  <a href={evidence.imageUrl} target="_blank" rel="noreferrer">
                    <img src={evidence.imageUrl} alt={caption} className="aspect-4/3 w-full rounded-[10px] object-cover" />
                  </a>
                ) : (
                  <ItemPicture
                    illustration={item.illustration}
                    imageUrl={null}
                    tone={item.category.tone}
                    className="aspect-4/3 w-full rounded-[10px]"
                  />
                )}
                <figcaption className="mt-1 text-sm text-muted">{caption}</figcaption>
              </figure>
            );
          })}
        </div>
      )}
    </Card>
  );
}
