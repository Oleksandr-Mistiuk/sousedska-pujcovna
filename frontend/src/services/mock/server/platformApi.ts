import type {
  AccountBlock,
  AccountBlockInput,
  AuditLogRow,
  GlobalCategory,
  GlobalCategoryInput,
  PlatformOverview,
} from '../../../types/platform.ts';
import { normalizeForComparison } from '../../../utils/format.ts';
import { isDepositAmount, MAX_CATEGORY_NAME_LENGTH } from '../../../utils/houseRulesPolicy.ts';
import { isValidBlockValue, MAX_BLOCK_REASON_LENGTH, normalizeBlockValue } from '../../../utils/platformPolicy.ts';
import { currentUser, requireGlobalAdmin } from './access.ts';
import { recordSubjectAudit } from './auditLog.ts';
import {
  buildingNameOf,
  localAdminsOf,
  toBuilding,
  toCandidacyEntry,
  verifiedResidentsOf,
} from './community.ts';
import { nameOf } from './disputes.ts';
import { requireText } from './inputValidation.ts';
import { conflict, forbidden, invalidInput, notFound } from './serverErrors.ts';
import { nextId, nowIso, state } from './serverState.ts';

/* Screens of the global administrator: platform overview, audit log, code lists and account blocks. */

const MAX_AUDIT_ROWS = 200;

export const platformApi = {
  getPlatformOverview(): PlatformOverview {
    requireGlobalAdmin();
    const { disputes, loans, memberships } = state.db;
    return {
      buildings: state.db.buildings.map((building) => ({
        building: toBuilding(building),
        adminNames: localAdminsOf(building.id).map((admin) => admin.fullName),
        residentCount: verifiedResidentsOf(building.id).length,
        pendingMembers: memberships.filter((request) => request.buildingId === building.id && request.status === 'PENDING')
          .length,
        openDisputes: disputes.filter(
          (dispute) => dispute.buildingId === building.id && dispute.status !== 'RESOLVED' && dispute.status !== 'DISMISSED',
        ).length,
      })),
      verifiedResidents: state.db.users.filter((user) => user.role !== 'GLOBAL_ADMIN' && user.status === 'VERIFIED_RESIDENT')
        .length,
      activeLoans: loans.filter((loan) => loan.status === 'ACTIVE' || loan.status === 'OVERDUE').length,
      escalatedDisputes: disputes.filter((dispute) => dispute.status === 'ESCALATED_GLOBAL').length,
      candidacies: state.db.candidacies
        .filter((candidacy) => candidacy.status === 'PENDING')
        .map(toCandidacyEntry)
        .filter((entry) => entry.globalReason !== null),
    };
  },

  /** Immutable record of decisions, newest first; optionally of one building. */
  listAuditLog(buildingId: string | null): AuditLogRow[] {
    requireGlobalAdmin();
    return state.db.auditLog
      .filter((entry) => buildingId === null || entry.buildingId === buildingId)
      .slice(0, MAX_AUDIT_ROWS)
      .map((entry) => ({ entry, buildingName: buildingNameOf(entry.buildingId), actorName: nameOf(entry.actorId) }));
  },

  /** Templates for the categories of every building; local administrators pick from them (UC13). */
  listGlobalCategories(): GlobalCategory[] {
    const user = currentUser();
    if (user.role !== 'GLOBAL_ADMIN' && user.role !== 'LOCAL_ADMIN') throw forbidden('Administrators only');
    return [...state.db.globalCategories].sort((a, b) => a.name.localeCompare(b.name, 'cs'));
  },

  createGlobalCategory(input: GlobalCategoryInput): GlobalCategory {
    const admin = requireGlobalAdmin();
    const name = requireText(input.name, MAX_CATEGORY_NAME_LENGTH, true);
    if (!isDepositAmount(input.recommendedMaxDeposit)) throw invalidInput('Invalid deposit');
    const normalized = normalizeForComparison(name);
    if (state.db.globalCategories.some((category) => normalizeForComparison(category.name) === normalized)) {
      throw conflict('CATEGORY_EXISTS', 'A category with this name exists');
    }
    const category: GlobalCategory = { id: nextId('global-category'), name, recommendedMaxDeposit: input.recommendedMaxDeposit };
    state.db.globalCategories.push(category);
    recordSubjectAudit('GLOBAL_CATEGORY_CREATED', { buildingId: null, subjectId: category.id, subjectLabel: name }, admin.id);
    return category;
  },

  /** Categories of the buildings are copies, so removing a template never touches an offer. */
  deleteGlobalCategory(categoryId: string): void {
    const admin = requireGlobalAdmin();
    const category = state.db.globalCategories.find((candidate) => candidate.id === categoryId);
    if (!category) throw notFound();
    state.db.globalCategories = state.db.globalCategories.filter((candidate) => candidate.id !== categoryId);
    recordSubjectAudit(
      'GLOBAL_CATEGORY_DELETED',
      { buildingId: null, subjectId: category.id, subjectLabel: category.name },
      admin.id,
    );
  },

  listAccountBlocks(): AccountBlock[] {
    requireGlobalAdmin();
    return [...state.db.accountBlocks].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  createAccountBlock(input: AccountBlockInput): AccountBlock {
    const admin = requireGlobalAdmin();
    if (!isValidBlockValue(input.kind, input.value)) {
      throw invalidInput('Invalid e-mail or IP range');
    }
    const reason = requireText(input.reason, MAX_BLOCK_REASON_LENGTH, true);
    const value = normalizeBlockValue(input.kind, input.value);
    if (state.db.accountBlocks.some((block) => block.kind === input.kind && block.value === value)) {
      throw conflict('BLOCK_EXISTS', 'The value is already blocked');
    }
    const block: AccountBlock = { id: nextId('account-block'), kind: input.kind, value, reason, createdAt: nowIso(), createdById: admin.id };
    state.db.accountBlocks.push(block);
    recordSubjectAudit('ACCOUNT_BLOCKED', { buildingId: null, subjectId: block.id, subjectLabel: value }, admin.id);
    return block;
  },

  /** Idempotent: when another administrator removed the block a moment ago, the result is the same. */
  deleteAccountBlock(blockId: string): void {
    const admin = requireGlobalAdmin();
    const block = state.db.accountBlocks.find((candidate) => candidate.id === blockId);
    if (!block) return;
    state.db.accountBlocks = state.db.accountBlocks.filter((candidate) => candidate.id !== blockId);
    recordSubjectAudit('ACCOUNT_UNBLOCKED', { buildingId: null, subjectId: block.id, subjectLabel: block.value }, admin.id);
  },
};
