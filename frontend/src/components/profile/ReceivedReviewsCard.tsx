import type { ReceivedReview } from '../../types/community.ts';
import { dateOfTimestamp, formatDate } from '../../utils/date.ts';
import { RATING_WINDOW_DAYS } from '../../utils/ratingPolicy.ts';
import { Card } from '../ui/Card.tsx';
import { StarRating } from '../ui/StarRating.tsx';

const MAX_STARS = 5;

/** Published reviews from neighbours (UC8 keeps a review blind until both parties rated). */
export function ReceivedReviewsCard({ reviews }: { reviews: ReceivedReview[] }) {
  return (
    <Card title="Hodnocení od sousedů" className="mb-3.5">
      {reviews.length === 0 ? (
        <p className="text-muted">Zatím žádná zveřejněná hodnocení.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {reviews.map(({ review, authorName }) => (
            <li key={review.id} className="border-b border-line pb-3 last:border-b-0 last:pb-0">
              <div className="flex flex-wrap items-center gap-2">
                <b>{authorName}</b>
                <StarRating stars={review.stars} max={MAX_STARS} />
                <span className="text-[13px] text-muted">{formatDate(dateOfTimestamp(review.createdAt))}</span>
              </div>
              {review.comment && <p className="mt-1">{review.comment}</p>}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-[13px] text-muted">
        Hodnocení se zveřejní až poté, co ohodnotí obě strany, nebo po {RATING_WINDOW_DAYS} dnech.
      </p>
    </Card>
  );
}
