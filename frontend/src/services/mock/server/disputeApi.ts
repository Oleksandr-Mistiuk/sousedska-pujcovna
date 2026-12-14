import type {
  AppealInput,
  ArbitrationInput,
  Dispute,
  DisputeSummary,
  DisputeVersionInput,
  ProblemKind,
  ProblemReportInput,
} from '../../../types/dispute.ts';
import {
  arePhotosRequired,
  isValidClaim,
  MAX_DISPUTE_PHOTOS,
  MAX_DISPUTE_TEXT_LENGTH,
} from '../../../utils/disputePolicy.ts';
import { assertVersion, findParticipantLoan, requireSide, touchRecord } from './access.ts';
import { recordAudit } from './auditLog.ts';
import { recordSystemEvent } from './conversationLog.ts';
import {
  appealDeadlineOf,
  closeDispute,
  escalateDispute,
  findPartyDispute,
  routeToArbitration,
  toDisputeSummary,
} from './disputes.ts';
import { requireImageDataUrl, requireText } from './inputValidation.ts';
import { recordReturn } from './loanReturn.ts';
import { participantUserId, requireLoanAction } from './loanViews.ts';
import { conflict, invalidInput } from './serverErrors.ts';
import { nextId, nowIso, state } from './serverState.ts';

/* UC9 – a party reports a problem and the parties try to settle it; UC10 starts with the hand-over to an arbiter. */

const PROBLEM_KINDS: readonly ProblemKind[] = ['DAMAGE', 'MISSING_PART', 'LATE_RETURN'];

/** Common preconditions of a party's action: a party of the dispute, current version. */
function findPartyDisputeAt(disputeId: string, input: DisputeVersionInput) {
  const found = findPartyDispute(disputeId);
  assertVersion(found.dispute, input.expectedVersion);
  return { ...found, userId: participantUserId(found.participant) };
}

function requireOpen(dispute: Dispute): void {
  if (dispute.status !== 'OPEN') throw conflict('INVALID_STATE', 'The dispute is no longer open');
}

export const disputeApi = {
  /**
   * The owner got the item back with a problem and claims a part of the deposit.
   * The deposit stays held (DISPUTED) and the borrower is asked to respond.
   */
  reportProblem(loanId: string, input: ProblemReportInput): DisputeSummary {
    const participant = findParticipantLoan(loanId);
    requireSide(participant, 'OWNER');
    const { loan, item } = participant;
    assertVersion(loan, input.expectedVersion);
    requireLoanAction(participant, 'REPORT_PROBLEM');

    if (!PROBLEM_KINDS.includes(input.kind)) throw invalidInput('Unknown kind of problem');
    const description = requireText(input.description, MAX_DISPUTE_TEXT_LENGTH, true);
    if (!isValidClaim(input.claimAmount, loan.deposit)) throw invalidInput('The claim must be within the deposit');
    if (input.photoUrls.length > MAX_DISPUTE_PHOTOS) throw invalidInput('Too many photos');
    if (arePhotosRequired(input.kind) && input.photoUrls.length === 0) throw invalidInput('Photos are required');
    const photoUrls = input.photoUrls.map(requireImageDataUrl);

    const now = nowIso();
    const { returnedAt } = recordReturn(loan);
    touchRecord(loan, { status: 'DISPUTE', depositStatus: 'DISPUTED', returnedAt });

    const dispute: Dispute = {
      id: nextId('dispute'),
      loanId: loan.id,
      buildingId: item.buildingId,
      ownerId: item.ownerId,
      borrowerId: loan.borrowerId,
      kind: input.kind,
      description,
      claimAmount: input.claimAmount,
      deposit: loan.deposit,
      evidence: photoUrls.map((imageUrl) => ({
        imageUrl,
        caption: '',
        stage: 'REPORT' as const,
        addedById: item.ownerId,
        addedAt: now,
      })),
      borrowerStatement: '',
      status: 'OPEN',
      arbiterId: null,
      assignedAt: null,
      escalation: null,
      resolution: null,
      appealedResolution: null,
      createdAt: now,
      version: 1,
    };
    state.db.disputes.push(dispute);
    recordSystemEvent(loan.id, { type: 'PROBLEM_REPORTED', kind: input.kind, claimAmount: input.claimAmount });
    recordAudit('DISPUTE_OPENED', dispute, item.ownerId);
    return toDisputeSummary(dispute, item.ownerId);
  },

  /** The borrower agrees with the claim – the dispute ends by agreement, without an arbiter. */
  acceptClaim(disputeId: string, input: DisputeVersionInput): DisputeSummary {
    const { dispute, userId } = findPartyDisputeAt(disputeId, input);
    if (userId !== dispute.borrowerId) throw conflict('INVALID_STATE', 'Only the borrower can accept the claim');
    requireOpen(dispute);
    closeDispute(
      dispute,
      {
        ownerAmount: dispute.claimAmount,
        borrowerAmount: dispute.deposit - dispute.claimAmount,
        justification: '',
        level: 'AGREEMENT',
        decidedById: null,
        decidedAt: nowIso(),
      },
      userId,
    );
    return toDisputeSummary(dispute, userId);
  },

  /** Either party hands the dispute to an independent arbiter; the borrower states their view. */
  submitToArbitration(disputeId: string, input: ArbitrationInput): DisputeSummary {
    const { dispute, userId } = findPartyDisputeAt(disputeId, input);
    requireOpen(dispute);
    if (userId === dispute.borrowerId) {
      dispute.borrowerStatement = requireText(input.statement, MAX_DISPUTE_TEXT_LENGTH, true);
    }
    routeToArbitration(dispute, userId);
    return toDisputeSummary(dispute, userId);
  },

  /** A party disagrees with the local decision; the global administrator decides finally (UC17). */
  appealDecision(disputeId: string, input: AppealInput): DisputeSummary {
    const { dispute, userId } = findPartyDisputeAt(disputeId, input);
    const deadline = appealDeadlineOf(dispute);
    if (deadline === null) throw conflict('INVALID_STATE', 'This decision cannot be appealed');
    if (nowIso() >= deadline) throw conflict('APPEAL_WINDOW_CLOSED', 'The appeal window has passed');
    const reason = requireText(input.reason, MAX_DISPUTE_TEXT_LENGTH, true);
    if (input.photoUrl !== null) {
      dispute.evidence.push({
        imageUrl: requireImageDataUrl(input.photoUrl),
        caption: '',
        stage: 'APPEAL',
        addedById: userId,
        addedAt: nowIso(),
      });
    }
    escalateDispute(dispute, 'APPEAL', reason, userId);
    return toDisputeSummary(dispute, userId);
  },
};
