export type FeedbackTone = 'info' | 'success' | 'warning' | 'danger';

/** Inline message shown to the user after an action. */
export interface Feedback {
  tone: FeedbackTone;
  message: string;
}
