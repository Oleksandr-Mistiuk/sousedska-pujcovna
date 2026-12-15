export type FeedbackTone = 'info' | 'success' | 'warning' | 'danger';

/** Inline message shown to the user after an action. */
export interface Feedback {
  tone: FeedbackTone;
  message: string;
}

/** Outcome of an action started from a form or dialog, which shows a failure inline. */
export type ActionResult = { ok: true } | { ok: false; message: string };
