import type { LoanReviewState, Review } from '../../types/review.ts';
import { formatDate } from '../../utils/date.ts';
import { MAX_STARS } from '../../utils/ratingPolicy.ts';
import { StarRating } from '../ui/StarRating.tsx';

function ReviewLine({ label, review }: { label: string; review: Review }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2">
      <b>{label}:</b>
      <StarRating stars={review.stars} max={MAX_STARS} />
      {review.comment && <span className="text-muted">{review.comment}</span>}
    </p>
  );
}

/** Blind rating of a finished loan (UC8): what the user may see right now. */
export function ReviewNotice({ review }: { review: LoanReviewState }) {
  const { myReview, counterpartReview, hasCounterpartRated, isOpen, deadline } = review;

  let note: string | null = null;
  if (myReview && !counterpartReview) {
    note = isOpen
      ? `Vaše hodnocení je skryté, dokud neohodnotí i protistrana (nejpozději do ${formatDate(deadline)}).`
      : 'Protistrana v termínu nehodnotila – vaše hodnocení bylo zveřejněno.';
  } else if (!myReview && isOpen) {
    note = hasCounterpartRated
      ? 'Soused vás už ohodnotil. Jeho hodnocení uvidíte, až ohodnotíte i vy.'
      : `Ohodnotit můžete do ${formatDate(deadline)}.`;
  } else if (!myReview) {
    note = 'Lhůta pro hodnocení vypršela.';
  }

  return (
    <div className="mt-2.5 rounded-[10px] bg-surface px-3.5 py-2.5 text-sm">
      {counterpartReview && <ReviewLine label="Hodnocení od souseda" review={counterpartReview} />}
      {myReview && <ReviewLine label="Vaše hodnocení" review={myReview} />}
      {note && <p className="text-muted">{note}</p>}
    </div>
  );
}
