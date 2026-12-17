import { describe, expect, it } from 'vitest';
import { evaluateCandidacy, globalReviewReasonOf, MAX_LOCAL_ADMINS } from './adminPolicy.ts';
import { describeCriterion } from './communityMessages.ts';
import { isValidBlockValue, isValidIpv4Range, normalizeBlockValue } from './platformPolicy.ts';
import { findRegistrationIssues, flatNumbersOf, isValidEmail, normalizeInviteCode } from './registrationPolicy.ts';

describe('registration policy', () => {
  const valid = {
    firstName: 'Tomáš',
    lastName: 'Bílek',
    email: 'tomas@email.cz',
    password: '12345678',
    hasConsented: true,
    buildingId: 'korunni-48',
    flatNumber: '1.01',
    inviteCode: '',
  };

  it('numbers the flats by floor', () => {
    expect(flatNumbersOf(2, 3)).toEqual(['1.01', '1.02', '1.03', '2.01', '2.02', '2.03']);
  });

  it('finds every missing or invalid field', () => {
    expect(findRegistrationIssues(valid, ['1.01'])).toEqual([]);
    expect(
      findRegistrationIssues({ ...valid, firstName: ' ', email: 'x@y', password: '1234567', hasConsented: false, flatNumber: '' }, ['1.01']),
    ).toEqual(['firstName', 'email', 'password', 'hasConsented', 'flatNumber']);
  });

  it('accepts usual e-mails and compares invite codes the way people type them', () => {
    expect(isValidEmail(' Jana.Novakova@Seznam.cz ')).toBe(true);
    expect(isValidEmail('jana@seznam')).toBe(false);
    expect(normalizeInviteCode(' korunní-48 21')).toBe('KORUNNI-4821');
  });
});

describe('administrator policy', () => {
  const facts = { isVerified: true, completedLoans: 3, rating: 4.5, lostDisputes: 0, adminCount: 2 };

  it('evaluates the conditions at their limits', () => {
    expect(evaluateCandidacy(facts).every((criterion) => criterion.isMet)).toBe(true);
    const unmet = evaluateCandidacy({ ...facts, completedLoans: 2, rating: null, lostDisputes: 1, adminCount: MAX_LOCAL_ADMINS });
    expect(unmet.filter((criterion) => !criterion.isMet).map((criterion) => criterion.kind)).toEqual([
      'COMPLETED_LOANS',
      'RATING',
      'NO_LOST_DISPUTES',
      'ADMIN_CAPACITY',
    ]);
  });

  it('sends applications to the global administrator only when nobody local can decide them', () => {
    const application = { origin: 'APPLICATION' as const, createdAt: '2026-11-01T10:00:00.000Z' };
    expect(globalReviewReasonOf(application, 0, '2026-11-02T10:00:00.000Z')).toBe('NO_LOCAL_ADMIN');
    expect(globalReviewReasonOf(application, 1, '2026-11-30T09:59:00.000Z')).toBeNull();
    expect(globalReviewReasonOf(application, 1, '2026-12-01T10:00:00.000Z')).toBe('LOCAL_ADMIN_INACTIVE');
    expect(globalReviewReasonOf({ ...application, origin: 'NOMINATION' }, 0, '2026-12-01T10:00:00.000Z')).toBeNull();
  });
});

describe('platform policy', () => {
  it('validates IPv4 ranges in CIDR notation', () => {
    expect(isValidIpv4Range('185.220.101.0/24')).toBe(true);
    expect(isValidIpv4Range('10.0.0.1/32')).toBe(true);
    expect(isValidIpv4Range('10.0.0.1')).toBe(false);
    expect(isValidIpv4Range('256.0.0.0/8')).toBe(false);
    expect(isValidIpv4Range('10.0.0.01/8')).toBe(false);
    expect(isValidIpv4Range('10.0.0.0/8/1')).toBe(false);
  });

  it('normalises blocked e-mails', () => {
    expect(normalizeBlockValue('EMAIL', ' Spam@Example.CZ ')).toBe('spam@example.cz');
    expect(isValidBlockValue('EMAIL', 'spam@example.cz')).toBe(true);
    expect(isValidBlockValue('IP_RANGE', 'spam@example.cz')).toBe(false);
  });
});

describe('candidacy criteria texts', () => {
  it('says plainly when the neighbour has no rating yet', () => {
    expect(describeCriterion({ kind: 'RATING', isMet: false, actual: null })).toBe(
      'Průměrné hodnocení alespoň 4,5 (zatím nemáte žádné)',
    );
    expect(describeCriterion({ kind: 'RATING', isMet: true, actual: 4.8 })).toBe('Průměrné hodnocení alespoň 4,5 (máte 4,8)');
  });
});
