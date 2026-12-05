import { ENQUIRY_STAGES, type Enquiry, type EnquiryStage } from '@/features/admissions/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

/** Stages shown as pipeline columns and stepper steps (Lost is a terminal side-exit). */
export const PIPELINE_STAGES = ENQUIRY_STAGES.filter((s) => s !== 'Lost') as Exclude<EnquiryStage, 'Lost'>[];

/** Stages a user may move an enquiry to by hand. "Admitted" is only reached via conversion. */
export const MANUAL_STAGES = ENQUIRY_STAGES.filter((s) => s !== 'Admitted');

export const TERMINAL_STAGES: readonly EnquiryStage[] = ['Admitted', 'Lost'];

export const isTerminal = (stage: EnquiryStage) => TERMINAL_STAGES.includes(stage);

/**
 * The next pipeline stage, or `undefined` when the current stage has no manual successor
 * ("Offer made" moves to "Admitted" through conversion; terminal stages have none).
 */
export function nextStage(stage: EnquiryStage): EnquiryStage | undefined {
  const idx = PIPELINE_STAGES.indexOf(stage as (typeof PIPELINE_STAGES)[number]);
  if (idx < 0) return undefined;
  const next = PIPELINE_STAGES[idx + 1];
  return next && next !== 'Admitted' ? next : undefined;
}

export function stageIndex(stage: EnquiryStage) {
  return PIPELINE_STAGES.indexOf(stage as (typeof PIPELINE_STAGES)[number]);
}

/** Follow-up is due when the date is today or earlier and the enquiry is still open. */
export function isFollowUpDue(e: Pick<Enquiry, 'followUpOn' | 'stage'>, today = DEMO_TODAY_ISO) {
  return !!e.followUpOn && e.followUpOn <= today && !isTerminal(e.stage);
}

export function isFollowUpOverdue(e: Pick<Enquiry, 'followUpOn' | 'stage'>, today = DEMO_TODAY_ISO) {
  return !!e.followUpOn && e.followUpOn < today && !isTerminal(e.stage);
}

export const sourceVariant: Record<Enquiry['source'], 'info' | 'success' | 'warning' | 'secondary'> = {
  'Walk-in': 'secondary',
  Phone: 'info',
  Website: 'success',
  Referral: 'warning',
  'Social media': 'info',
  Hoarding: 'secondary',
};
