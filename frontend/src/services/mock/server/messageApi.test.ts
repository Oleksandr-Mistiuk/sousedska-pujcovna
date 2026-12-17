import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { HandoverProposalInput } from '../../../types/message.ts';
import { MAX_MESSAGE_LENGTH } from '../../../utils/conversationPolicy.ts';
import { MAX_IMAGE_DATA_URL_LENGTH } from '../../../utils/uploadPolicy.ts';
import { asUser, day, errorCodeOf, startServer, stopServer } from './serverTestHarness.ts';

const PROPOSAL: HandoverProposalInput = { date: day(5), time: '19:00', place: 'Vchod do domu' };
const SMALL_IMAGE = 'data:image/jpeg;base64,AAAA';

describe('UC4 – conversation of a loan', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('lists the conversations of the user, the most recently active first', () => {
    const conversations = asUser('jana', (server) => server.listConversations());
    expect(conversations.map((conversation) => conversation.overview.loan.id)).toEqual(['loan-102', 'loan-101', 'loan-103']);
  });

  it('is private to the borrower and the owner', () => {
    expect(asUser('petr', (server) => server.getConversation('loan-101')).participants.map((user) => user.id)).toEqual([
      'jana',
      'petr',
    ]);
    expect(errorCodeOf(() => asUser('martin', (server) => server.getConversation('loan-101')))).toBe('NOT_FOUND');
    expect(errorCodeOf(() => asUser('tomas', (server) => server.getConversation('loan-101')))).toBe('ACCOUNT_NOT_VERIFIED');
  });

  it('stores trimmed text messages and validates them', () => {
    const message = asUser('jana', (server) => server.sendTextMessage('loan-101', '  Dobrý den  '));
    expect(message).toMatchObject({ kind: 'TEXT', authorId: 'jana', text: 'Dobrý den' });

    expect(errorCodeOf(() => asUser('jana', (server) => server.sendTextMessage('loan-101', '   ')))).toBe('VALIDATION_FAILED');
    const tooLong = 'x'.repeat(MAX_MESSAGE_LENGTH + 1);
    expect(errorCodeOf(() => asUser('jana', (server) => server.sendTextMessage('loan-101', tooLong)))).toBe('VALIDATION_FAILED');
  });

  it('closes the conversation of a rejected request', () => {
    asUser('petr', (server) => server.rejectLoanRequest('loan-106', { expectedVersion: 1 }));
    expect(errorCodeOf(() => asUser('hana', (server) => server.sendTextMessage('loan-106', 'Škoda')))).toBe(
      'CONVERSATION_CLOSED',
    );
    expect(asUser('hana', (server) => server.getConversation('loan-106')).overview.actions).toEqual([]);
  });

  it('accepts a small photo and refuses invalid or oversized ones', () => {
    const photo = asUser('jana', (server) => server.sendPhotoMessage('loan-101', { imageUrl: SMALL_IMAGE, caption: '' }));
    expect(photo).toMatchObject({ kind: 'PHOTO', purpose: 'CHAT' });

    const send = (imageUrl: string) =>
      errorCodeOf(() => asUser('jana', (server) => server.sendPhotoMessage('loan-101', { imageUrl, caption: '' })));
    expect(send('https://example.com/photo.jpg')).toBe('INVALID_IMAGE');
    expect(send(`data:image/jpeg;base64,${'A'.repeat(MAX_IMAGE_DATA_URL_LENGTH)}`)).toBe('IMAGE_TOO_LARGE');
  });
});

describe('UC4 – agreeing on the handover', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  const propose = (userId: string, input: HandoverProposalInput, loanId = 'loan-101') =>
    errorCodeOf(() => asUser(userId, (server) => server.proposeHandover(loanId, input)));

  it('enforces the night quiet hours of the house rules', () => {
    expect(propose('jana', { ...PROPOSAL, time: '22:00' })).toBe('QUIET_HOURS');
    expect(propose('jana', { ...PROPOSAL, time: '06:59' })).toBe('QUIET_HOURS');
    expect(propose('jana', { ...PROPOSAL, time: '07:00' })).toBeNull();
    expect(propose('jana', { ...PROPOSAL, time: '21:59' })).toBeNull();
  });

  it('validates the day, the time and the place', () => {
    expect(propose('jana', { ...PROPOSAL, date: day(-1) })).toBe('VALIDATION_FAILED');
    expect(propose('jana', { ...PROPOSAL, time: '25:00' })).toBe('VALIDATION_FAILED');
    expect(propose('jana', { ...PROPOSAL, place: '  ' })).toBe('VALIDATION_FAILED');
  });

  it('allows proposals only while a handover is ahead', () => {
    expect(propose('ondrej', PROPOSAL, 'loan-105')).toBe('INVALID_STATE');
  });

  it('lets only the other party confirm a proposal', () => {
    const [seedProposal] = asUser('jana', (server) => server.getConversation('loan-101')).messages.filter(
      (message) => message.kind === 'HANDOVER_PROPOSAL',
    );
    expect(asUser('jana', (server) => server.getConversation('loan-101')).confirmableProposalId).toBe(seedProposal?.id);
    expect(asUser('petr', (server) => server.getConversation('loan-101')).confirmableProposalId).toBeNull();
    expect(errorCodeOf(() => asUser('petr', (server) => server.confirmHandoverProposal('loan-101', seedProposal?.id ?? '')))).toBe(
      'FORBIDDEN',
    );
  });

  it('records the agreement in the conversation and in the loan overview', () => {
    const proposal = asUser('jana', (server) => server.proposeHandover('loan-101', PROPOSAL));
    const confirmed = asUser('petr', (server) => server.confirmHandoverProposal('loan-101', proposal.id));
    expect(confirmed.status).toBe('CONFIRMED');

    const conversation = asUser('jana', (server) => server.getConversation('loan-101'));
    expect(conversation.messages.at(-1)).toMatchObject({ kind: 'SYSTEM', event: { type: 'HANDOVER_AGREED', time: '19:00' } });
    expect(conversation.overview.agreedHandover?.id).toBe(proposal.id);
  });

  it('never confirms a proposal that a newer one replaced in the meantime', () => {
    // Jana sees Petr's open proposal …
    const conversation = asUser('jana', (server) => server.getConversation('loan-101'));
    const seen = conversation.confirmableProposalId ?? '';
    // … while Petr sends a different time from another tab.
    asUser('petr', (server) => server.proposeHandover('loan-101', PROPOSAL));

    expect(errorCodeOf(() => asUser('jana', (server) => server.confirmHandoverProposal('loan-101', seen)))).toBe(
      'PROPOSAL_OUTDATED',
    );
    const statuses = asUser('jana', (server) => server.getConversation('loan-101'))
      .messages.filter((message) => message.kind === 'HANDOVER_PROPOSAL')
      .map((message) => message.status);
    expect(statuses).toEqual(['SUPERSEDED', 'PROPOSED']);
  });
});
