import type { IsoDate, IsoDateTime } from '../../types/common.ts';
import type { AuditEntry } from '../../types/audit.ts';
import type { ReservationLock } from '../../types/availability.ts';
import type { AdminCandidacy, MembershipRequest } from '../../types/community.ts';
import type { Dispute } from '../../types/dispute.ts';
import type { HouseRules } from '../../types/houseRules.ts';
import type { BuildingCategory, Category, Item } from '../../types/item.ts';
import type { Loan } from '../../types/loan.ts';
import type { ChatMessage, SystemEvent } from '../../types/message.ts';
import type { AccountBlock, GlobalCategory } from '../../types/platform.ts';
import type { Review } from '../../types/review.ts';
import type { Building, DemoPersona, User } from '../../types/user.ts';
import { addDays } from '../../utils/date.ts';

/** A category belongs to one building; items keep a copy of its public part (`Category`). */
export interface StoredCategory extends BuildingCategory {
  buildingId: string;
}

/** The registration form offers the flats of a building; residents never see the layout. */
export interface StoredBuilding extends Building {
  floorCount: number;
  flatsPerFloor: number;
}

/** Current invite code of a building (UC14); replacing it invalidates the old one at once. */
export interface BuildingInvite {
  id: string;
  buildingId: string;
  code: string;
  version: number;
}

export interface MockDatabase {
  buildings: StoredBuilding[];
  invites: BuildingInvite[];
  houseRules: HouseRules[];
  users: User[];
  memberships: MembershipRequest[];
  candidacies: AdminCandidacy[];
  globalCategories: GlobalCategory[];
  accountBlocks: AccountBlock[];
  categories: StoredCategory[];
  items: Item[];
  loans: Loan[];
  locks: ReservationLock[];
  messages: ChatMessage[];
  reviews: Review[];
  disputes: Dispute[];
  auditLog: AuditEntry[];
}

/** Accounts offered by the demo user switcher, one per role of the prototype. */
export const DEMO_USERS: readonly { id: string; persona: DemoPersona }[] = [
  { id: 'tomas', persona: 'NEW_NEIGHBOUR' },
  { id: 'jana', persona: 'BORROWER' },
  { id: 'petr', persona: 'OWNER' },
  { id: 'martin', persona: 'LOCAL_ADMIN' },
  { id: 'klara', persona: 'GLOBAL_ADMIN' },
];

/** Signed in when a tab opens for the first time. */
export const DEFAULT_DEMO_USER_ID = 'jana';

const BUILDING_ID = 'korunni-48';
const VINOHRADSKA_ID = 'vinohradska-12';
const SLEZSKA_ID = 'slezska-7';

/**
 * Realistic seed data based on prototype/index.html.
 * All dates are relative to `today`, so the demo stays meaningful on any day.
 */
export function createSeedDatabase(today: IsoDate, now: Date): MockDatabase {
  const day = (offset: number): IsoDate => addDays(today, offset);
  /** Local time of a seed event, stored as a UTC ISO timestamp like every server time stamp. */
  const at = (offset: number, time: string): IsoDateTime => new Date(`${day(offset)}T${time}:00`).toISOString();

  const storedCategory = (id: string, name: string, tone: Category['tone'], recommendedMaxDeposit: number): StoredCategory => ({
    id, name, tone, recommendedMaxDeposit, buildingId: BUILDING_ID,
  });
  const categories: StoredCategory[] = [
    storedCategory('tools', 'Nářadí', 'tools', 3000),
    storedCategory('garden', 'Zahrada', 'garden', 2000),
    storedCategory('household', 'Domácnost', 'household', 3000),
    storedCategory('kids', 'Děti', 'kids', 1500),
    storedCategory('outdoor', 'Sport a outdoor', 'outdoor', 3000),
    storedCategory('other', 'Ostatní', 'other', 5000),
  ];
  const category = (id: string): Category => {
    const found = categories.find((candidate) => candidate.id === id);
    if (!found) throw new Error(`Unknown seed category ${id}`);
    return { id: found.id, name: found.name, tone: found.tone };
  };

  const rulesText = [
    '1. Předmět vracejte v dohodnutém termínu. O prodloužení žádejte včas přes aplikaci.',
    '2. Při předání i vrácení společně zkontrolujte stav a případnou vadu vyfoťte.',
    '3. Hodnocení je zaslepené – zobrazí se, až ohodnotí obě strany.',
    '4. Při sporu je rozhodnutí správce domu o rozdělení kauce závazné.',
    '5. Předávání neprobíhá v době nočního klidu (22:00–7:00).',
  ].join('\n');
  const houseRules: HouseRules[] = [
    {
      id: `rules-${BUILDING_ID}`, buildingId: BUILDING_ID, text: rulesText, maxLoanDays: 14, maxDeposit: 5000,
      publishedAt: at(-30, '19:00'), publishedById: 'martin', version: 1,
    },
    {
      id: `rules-${VINOHRADSKA_ID}`, buildingId: VINOHRADSKA_ID, text: rulesText, maxLoanDays: 7, maxDeposit: 3000,
      publishedAt: at(-90, '18:00'), publishedById: 'lucie', version: 1,
    },
    {
      id: `rules-${SLEZSKA_ID}`, buildingId: SLEZSKA_ID, text: rulesText, maxLoanDays: 14, maxDeposit: 5000,
      publishedAt: at(-60, '18:00'), publishedById: 'klara', version: 1,
    },
  ];

  /** A demo address: first name and the building, e.g. jana.novakova@korunni48.cz. */
  const emailOf = (fullName: string, buildingId: string) =>
    `${fullName.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(' ', '.')}@${buildingId.replace('-', '')}.cz`;
  const resident = (
    id: string,
    fullName: string,
    flatNumber: string,
    rating: number,
    completedLoans: number,
    onTimeReturnRate: number,
    buildingId = BUILDING_ID,
  ): User => ({
    id,
    fullName,
    email: emailOf(fullName, buildingId),
    flatNumber,
    buildingId,
    status: 'VERIFIED_RESIDENT',
    role: 'RESIDENT',
    rating,
    // Every completed loan of the seed got one published review.
    reviewCount: completedLoans,
    completedLoans,
    onTimeReturnRate,
  });
  const newcomer = (id: string, fullName: string, email: string, status: User['status'], buildingId: string | null, flatNumber: string): User => ({
    id,
    fullName,
    email,
    flatNumber,
    buildingId,
    status,
    role: 'RESIDENT',
    rating: null,
    reviewCount: 0,
    completedLoans: 0,
    onTimeReturnRate: null,
  });

  const users: User[] = [
    resident('jana', 'Jana Nováková', '3.12', 4.8, 2, 100),
    resident('petr', 'Petr Dvořák', '2.04', 4.9, 7, 100),
    { ...resident('martin', 'Martin Král', '1.01', 4.7, 5, 96), role: 'LOCAL_ADMIN' },
    resident('eva', 'Eva Horáková', '4.07', 4.6, 4, 92),
    resident('hana', 'Hana Malá', '5.02', 5, 3, 100),
    resident('jan', 'Jan Svoboda', '3.05', 4.4, 6, 88),
    resident('ondrej', 'Ondřej Černý', '6.01', 4.1, 9, 78),
    // Moved out recently, no loans – the one the administrator can deactivate in the demo (UC16).
    resident('vera', 'Věra Šťastná', '6.03', 4.5, 1, 100),
    newcomer('tomas', 'Tomáš Bílek', '', 'NEW', null, ''),
    newcomer('lenka', 'Lenka Benešová', 'lenka.benesova@seznam.cz', 'PENDING_APPROVAL', BUILDING_ID, '4.02'),
    newcomer('pavel', 'Pavel Dvořák', 'pavel.dvorak@email.cz', 'PENDING_APPROVAL', BUILDING_ID, '2.04'),
    { ...resident('lucie', 'Lucie Veselá', '1.02', 4.9, 8, 100, VINOHRADSKA_ID), role: 'LOCAL_ADMIN' },
    resident('karel', 'Karel Procházka', '3.01', 4.7, 5, 100, VINOHRADSKA_ID),
    resident('marie', 'Marie Kučerová', '2.03', 4.3, 2, 90, VINOHRADSKA_ID),
    resident('radek', 'Radek Pokorný', '2.01', 4.8, 4, 100, SLEZSKA_ID),
    resident('zuzana', 'Zuzana Marková', '1.02', 4.6, 3, 100, SLEZSKA_ID),
    { ...newcomer('klara', 'Klára Benešová', 'klara.benesova@sousedska-pujcovna.cz', 'VERIFIED_RESIDENT', null, ''), role: 'GLOBAL_ADMIN' },
  ];

  /* Two neighbours wait for the local administrator; the second one shares a flat with Petr (UC16). */
  const membership = (id: string, userId: string, buildingId: string, flatNumber: string, createdAt: IsoDateTime): MembershipRequest => ({
    id, userId, buildingId, flatNumber, method: 'ADMIN_APPROVAL', status: 'PENDING', createdAt,
    decidedAt: null, decidedById: null, rejectionReason: '', version: 1,
  });
  const memberships: MembershipRequest[] = [
    membership('membership-seed-1', 'lenka', BUILDING_ID, '4.02', at(-1, '18:20')),
    membership('membership-seed-2', 'pavel', BUILDING_ID, '2.04', at(0, '07:55')),
  ];

  /*
   * UC15 for the global administrator: Slezská 7 has no local administrator, and the administrator
   * of Vinohradská 12 left an application undecided for longer than the review period.
   */
  const application = (id: string, userId: string, buildingId: string, createdAt: IsoDateTime): AdminCandidacy => ({
    id, userId, buildingId, origin: 'APPLICATION', nominatedById: null, status: 'PENDING', createdAt,
    decidedAt: null, decidedById: null, rejectionReason: '', version: 1,
  });
  const candidacies: AdminCandidacy[] = [
    application('candidacy-seed-1', 'radek', SLEZSKA_ID, at(-2, '20:00')),
    application('candidacy-seed-2', 'karel', VINOHRADSKA_ID, at(-34, '19:30')),
  ];

  const invites: BuildingInvite[] = [
    { id: `invite-${BUILDING_ID}`, buildingId: BUILDING_ID, code: 'KORUNNI-4821', version: 1 },
    { id: `invite-${VINOHRADSKA_ID}`, buildingId: VINOHRADSKA_ID, code: 'VINO-1207', version: 1 },
    { id: `invite-${SLEZSKA_ID}`, buildingId: SLEZSKA_ID, code: 'SLEZ-0731', version: 1 },
  ];

  const globalCategories: GlobalCategory[] = [
    { id: 'global-tools', name: 'Nářadí', recommendedMaxDeposit: 3000 },
    { id: 'global-garden', name: 'Zahrada', recommendedMaxDeposit: 2000 },
    { id: 'global-household', name: 'Domácnost', recommendedMaxDeposit: 3000 },
    { id: 'global-kids', name: 'Děti', recommendedMaxDeposit: 1500 },
    { id: 'global-outdoor', name: 'Sport a outdoor', recommendedMaxDeposit: 3000 },
    { id: 'global-electronics', name: 'Elektronika', recommendedMaxDeposit: 5000 },
    { id: 'global-board-games', name: 'Deskové hry', recommendedMaxDeposit: 500 },
  ];

  const accountBlocks: AccountBlock[] = [
    {
      id: 'block-account-seed-1', kind: 'EMAIL', value: 'nabidky@levne-zbozi.cz',
      reason: 'Hromadné reklamní registrace do více domů', createdAt: at(-12, '09:10'), createdById: 'klara',
    },
    {
      id: 'block-account-seed-2', kind: 'IP_RANGE', value: '185.220.101.0/24',
      reason: 'Automatizované pokusy o registraci', createdAt: at(-5, '14:00'), createdById: 'klara',
    },
  ];

  const baseItem = (): Pick<Item, 'buildingId' | 'imageUrl' | 'status' | 'ownerBlocks' | 'moderation' | 'version'> => ({
    buildingId: BUILDING_ID,
    imageUrl: null,
    status: 'ACTIVE',
    ownerBlocks: [],
    moderation: null,
    version: 1,
  });
  const items: Item[] = [
    {
      ...baseItem(),
      id: 'drill-bosch',
      title: 'Příklepová vrtačka Bosch PSB 750',
      category: category('tools'),
      illustration: 'drill',
      ownerId: 'petr',
      dailyFee: 50,
      deposit: 500,
      maxLoanDays: 7,
      pickupLocation: 'Byt 2.04, 2. patro',
      createdAt: day(-27),
      description:
        'Výkon 750 W, kufr se sadou vrtáků do betonu, dřeva a kovu. Vhodná na poličky, hmoždinky i lehčí bourání.',
    },
    {
      ...baseItem(),
      id: 'ladder-alu',
      title: 'Hliníkový žebřík 3 × 8 příček',
      category: category('tools'),
      illustration: 'ladder',
      ownerId: 'eva',
      dailyFee: 0,
      deposit: 300,
      maxLoanDays: 3,
      pickupLocation: 'Sklepní kóje č. 7',
      createdAt: day(-49),
      description: 'Trojdílný žebřík, pracovní výška až 5,6 m. Při vracení prosím otřít od barvy.',
    },
    {
      ...baseItem(),
      id: 'tent-husky',
      title: 'Stan Husky pro 4 osoby',
      category: category('outdoor'),
      illustration: 'tent',
      ownerId: 'petr',
      dailyFee: 80,
      deposit: 1000,
      maxLoanDays: 14,
      pickupLocation: 'Byt 2.04, 2. patro',
      createdAt: day(-40),
      ownerBlocks: [{ id: 'block-seed-1', from: day(14), to: day(15) }],
      description:
        'Dvouplášťový stan s předsíní, vodní sloupec 5 000 mm. Kolíky, podložka a opravná sada jsou v obalu.',
    },
    {
      ...baseItem(),
      id: 'washer-karcher',
      title: 'Tlaková myčka Kärcher K4',
      category: category('household'),
      illustration: 'washer',
      ownerId: 'martin',
      dailyFee: 100,
      deposit: 1500,
      maxLoanDays: 5,
      pickupLocation: 'Byt 1.01, přízemí',
      createdAt: day(-60),
      description: 'Myčka s nástavcem na terasy a 6m hadicí. Ideální na balkon, kola i dlažbu ve dvoře.',
    },
    {
      ...baseItem(),
      id: 'sewing-singer',
      title: 'Šicí stroj Singer Tradition',
      category: category('household'),
      illustration: 'sewing',
      ownerId: 'eva',
      dailyFee: 40,
      deposit: 800,
      maxLoanDays: 7,
      pickupLocation: 'Byt 4.07, 4. patro',
      createdAt: day(-11),
      description: '23 druhů stehů, automatický navlékač nitě. Součástí je sada jehel a pedál.',
    },
    {
      ...baseItem(),
      id: 'stroller-cybex',
      title: 'Dětský kočárek Cybex Balios',
      category: category('kids'),
      illustration: 'stroller',
      ownerId: 'hana',
      dailyFee: 0,
      deposit: 1000,
      maxLoanDays: 14,
      pickupLocation: 'Kočárkárna v přízemí',
      createdAt: day(-8),
      description: 'Sportovní kočárek s pláštěnkou a nánožníkem. Hodí se na návštěvy s malými dětmi.',
    },
    {
      ...baseItem(),
      id: 'mower-makita',
      title: 'Aku sekačka na trávu Makita',
      category: category('garden'),
      illustration: 'mower',
      ownerId: 'martin',
      dailyFee: 60,
      deposit: 1000,
      maxLoanDays: 2,
      pickupLocation: 'Dvorní kůlna',
      createdAt: day(-168),
      description: 'Záběr 43 cm, dvě baterie 18 V. Na společný dvůr i na chatu.',
    },
    {
      ...baseItem(),
      id: 'projector-epson',
      title: 'Projektor Epson Full HD',
      category: category('other'),
      illustration: 'projector',
      ownerId: 'jan',
      dailyFee: 120,
      deposit: 2000,
      maxLoanDays: 4,
      pickupLocation: 'Byt 3.05, 3. patro',
      createdAt: day(-116),
      description: '3 000 lumenů, HDMI, přenosné plátno 100". Na filmové večery i prezentace.',
    },
    {
      ...baseItem(),
      id: 'saw-makita',
      title: 'Kotoučová pila Makita',
      category: category('tools'),
      illustration: 'saw',
      ownerId: 'petr',
      dailyFee: 70,
      deposit: 1200,
      maxLoanDays: 5,
      pickupLocation: 'Byt 2.04, 2. patro',
      status: 'PAUSED',
      createdAt: day(-142),
      description: 'Pila 1 200 W s vodicí lištou. Momentálně v servisu kvůli výměně kotouče.',
    },
    /* Petr started an offer but has not finished it yet (UC11 – a private draft). */
    {
      ...baseItem(),
      id: 'grinder-draft',
      title: 'Úhlová bruska',
      category: category('tools'),
      illustration: 'box',
      ownerId: 'petr',
      dailyFee: 0,
      deposit: 0,
      maxLoanDays: 7,
      pickupLocation: '',
      status: 'DRAFT',
      createdAt: day(-2),
      description: '',
    },
  ];

  const loan = (
    fields: Pick<Loan, 'id' | 'itemId' | 'borrowerId' | 'status' | 'from' | 'to' | 'totalFee' | 'deposit' | 'depositStatus'> &
      Partial<Pick<Loan, 'note' | 'decidedAt' | 'handedOverAt' | 'returnedAt'>> & { createdAt: IsoDateTime },
  ): Loan => ({ note: '', decidedAt: null, handedOverAt: null, returnedAt: null, extension: null, version: 1, ...fields });

  const loans: Loan[] = [
    loan({
      id: 'loan-101', itemId: 'tent-husky', borrowerId: 'jana', status: 'APPROVED',
      from: day(6), to: day(9), totalFee: 320, deposit: 1000, depositStatus: 'AWAITING',
      note: 'Na prodloužený víkend do Krkonoš.', createdAt: at(-3, '20:14'), decidedAt: at(-2, '07:41'),
    }),
    loan({
      id: 'loan-102', itemId: 'washer-karcher', borrowerId: 'jana', status: 'ACTIVE',
      from: day(-2), to: day(1), totalFee: 400, deposit: 1500, depositStatus: 'HELD',
      createdAt: at(-5, '15:40'), decidedAt: at(-5, '16:02'), handedOverAt: at(-2, '19:06'),
    }),
    loan({
      id: 'loan-103', itemId: 'ladder-alu', borrowerId: 'jana', status: 'RETURNED',
      from: day(-9), to: day(-7), totalFee: 0, deposit: 300, depositStatus: 'RETURNED',
      createdAt: at(-11, '09:12'), decidedAt: at(-11, '10:30'), handedOverAt: at(-9, '17:30'),
      returnedAt: at(-7, '18:05'),
    }),
    loan({
      id: 'loan-104', itemId: 'drill-bosch', borrowerId: 'ondrej', status: 'RETURNED',
      from: day(-15), to: day(-11), totalFee: 250, deposit: 500, depositStatus: 'RETURNED',
      createdAt: at(-17, '18:00'), decidedAt: at(-17, '19:20'), handedOverAt: at(-15, '18:00'),
      returnedAt: at(-11, '20:11'),
    }),
    loan({
      id: 'loan-105', itemId: 'tent-husky', borrowerId: 'ondrej', status: 'PENDING',
      from: day(13), to: day(16), totalFee: 320, deposit: 1000, depositStatus: 'AWAITING',
      note: 'Na víkend na Šumavu, vyzvedl bych v pátek večer.', createdAt: at(-1, '21:30'),
    }),
    loan({
      id: 'loan-106', itemId: 'drill-bosch', borrowerId: 'hana', status: 'PENDING',
      from: day(4), to: day(5), totalFee: 100, deposit: 500, depositStatus: 'AWAITING',
      note: 'Potřebuji pověsit poličky v dětském pokoji.', createdAt: at(0, '08:02'),
    }),
    loan({
      id: 'loan-107', itemId: 'drill-bosch', borrowerId: 'jan', status: 'PENDING',
      from: day(5), to: day(6), totalFee: 100, deposit: 500, depositStatus: 'AWAITING',
      note: 'Montáž kuchyňské linky, vrátím hned v neděli.', createdAt: at(0, '08:05'),
    }),
    loan({
      id: 'loan-108', itemId: 'washer-karcher', borrowerId: 'hana', status: 'APPROVED',
      from: day(3), to: day(4), totalFee: 200, deposit: 1500, depositStatus: 'AWAITING',
      createdAt: at(-4, '11:50'), decidedAt: at(-4, '12:00'),
    }),
    /* The projector came back damaged; Martin arbitrates the dispute (UC9–UC10). */
    loan({
      id: 'loan-109', itemId: 'projector-epson', borrowerId: 'ondrej', status: 'DISPUTE',
      from: day(-24), to: day(-21), totalFee: 480, deposit: 2000, depositStatus: 'DISPUTED',
      createdAt: at(-26, '10:00'), decidedAt: at(-26, '12:00'), handedOverAt: at(-24, '18:00'),
      returnedAt: at(-21, '20:10'),
    }),
    /* Petr has not returned Eva's ladder yet (UC7 – overdue loan). */
    loan({
      id: 'loan-110', itemId: 'ladder-alu', borrowerId: 'petr', status: 'OVERDUE',
      from: day(-4), to: day(-1), totalFee: 0, deposit: 300, depositStatus: 'HELD',
      createdAt: at(-6, '19:00'), decidedAt: at(-6, '19:30'), handedOverAt: at(-4, '17:45'),
    }),
  ];

  /** The local administrator got the projector dispute yesterday – well within the decision deadline. */
  const disputeAssignedAt = new Date(now.getTime() - 20 * 60 * 60 * 1000).toISOString();

  /* Conversations of the loans (UC4), based on the threads of the prototype. */
  let messageSequence = 0;
  const messageId = (): string => {
    messageSequence += 1;
    return `msg-seed-${String(messageSequence)}`;
  };
  const system = (loanId: string, createdAt: IsoDateTime, event: SystemEvent): ChatMessage => ({
    kind: 'SYSTEM', id: messageId(), loanId, createdAt, event,
  });
  const text = (loanId: string, createdAt: IsoDateTime, authorId: string, body: string): ChatMessage => ({
    kind: 'TEXT', id: messageId(), loanId, createdAt, authorId, text: body,
  });
  const requestSent = (target: Loan): ChatMessage =>
    system(target.id, target.createdAt, { type: 'REQUEST_SENT', from: target.from, to: target.to });
  const byId = (id: string): Loan => {
    const found = loans.find((candidate) => candidate.id === id);
    if (!found) throw new Error(`Unknown seed loan ${id}`);
    return found;
  };

  const messages: ChatMessage[] = [
    requestSent(byId('loan-101')),
    text('loan-101', at(-3, '20:15'), 'jana', 'Dobrý den, ráda bych si půjčila stan na prodloužený víkend do Krkonoš.'),
    system('loan-101', at(-2, '07:41'), { type: 'REQUEST_APPROVED' }),
    text(
      'loan-101', at(-2, '07:43'), 'petr',
      'Dobrý den, stan je připravený i s kolíky a podložkou. Hodí se vám předání v předvečer odjezdu?',
    ),
    {
      kind: 'HANDOVER_PROPOSAL', id: messageId(), loanId: 'loan-101', createdAt: at(-2, '07:44'), authorId: 'petr',
      date: day(5), time: '18:30', place: 'Byt 2.04, 2. patro', status: 'PROPOSED',
    },

    system('loan-102', at(-5, '16:02'), { type: 'REQUEST_APPROVED' }),
    {
      kind: 'HANDOVER_PROPOSAL', id: messageId(), loanId: 'loan-102', createdAt: at(-5, '16:10'), authorId: 'jana',
      date: day(-2), time: '19:00', place: 'Byt 1.01, přízemí', status: 'CONFIRMED',
    },
    system('loan-102', at(-5, '16:20'), { type: 'HANDOVER_AGREED', date: day(-2), time: '19:00', place: 'Byt 1.01, přízemí' }),
    system('loan-102', at(-2, '19:06'), { type: 'HANDOVER_CONFIRMED', deposit: 1500, defectNote: '' }),
    text('loan-102', at(-2, '19:10'), 'martin', 'Nezapomeňte prosím vrátit i nástavec na terasu.'),
    text('loan-102', at(-2, '19:12'), 'jana', 'Jasně, při vrácení všechno přinesu.'),

    system('loan-103', at(-9, '17:30'), { type: 'HANDOVER_CONFIRMED', deposit: 300, defectNote: '' }),
    system('loan-103', at(-7, '18:05'), { type: 'ITEM_RETURNED', deposit: 300, daysLate: 0 }),

    system('loan-104', at(-15, '18:00'), { type: 'HANDOVER_CONFIRMED', deposit: 500, defectNote: '' }),
    system('loan-104', at(-11, '20:11'), { type: 'ITEM_RETURNED', deposit: 500, daysLate: 0 }),

    requestSent(byId('loan-105')),
    text('loan-105', at(-1, '21:31'), 'ondrej', 'Na víkend na Šumavu, vyzvedl bych v pátek večer.'),

    requestSent(byId('loan-106')),
    text('loan-106', at(0, '08:02'), 'hana', 'Potřebuji pověsit poličky v dětském pokoji.'),

    requestSent(byId('loan-107')),
    text('loan-107', at(0, '08:05'), 'jan', 'Montáž kuchyňské linky, vrátím hned v neděli.'),

    requestSent(byId('loan-108')),
    system('loan-108', at(-4, '12:00'), { type: 'REQUEST_APPROVED' }),

    system('loan-109', at(-24, '18:00'), { type: 'HANDOVER_CONFIRMED', deposit: 2000, defectNote: '' }),
    text('loan-109', at(-21, '20:10'), 'ondrej', 'Projektor vracím, děkuji.'),
    system('loan-109', at(-21, '20:40'), { type: 'PROBLEM_REPORTED', kind: 'DAMAGE', claimAmount: 800 }),
    text('loan-109', at(-20, '07:15'), 'ondrej', 'S tím nesouhlasím, škrábanec tam byl už při převzetí.'),
    system('loan-109', disputeAssignedAt, { type: 'DISPUTE_ASSIGNED', arbiterName: 'Martin Král' }),

    system('loan-110', at(-4, '17:45'), { type: 'HANDOVER_CONFIRMED', deposit: 300, defectNote: '' }),
    system('loan-110', at(0, '00:00'), { type: 'LOAN_OVERDUE' }),
    text('loan-110', at(0, '08:30'), 'eva', 'Dobrý den, žebřík jste měl vrátit včera. Kdy se vám to hodí?'),
  ];

  /* Eva already rated Jana; Jana's view stays blind until she rates Eva too (UC8). */
  const reviews: Review[] = [
    {
      id: 'review-seed-1', loanId: 'loan-103', authorId: 'eva', subjectId: 'jana', stars: 5,
      comment: 'Jana vrátila žebřík čistý a přesně v domluvený čas. Kdykoli znovu.',
      createdAt: at(-7, '19:00'), publishedAt: null,
    },
    // Published reviews of loans from before the demo period (their loans are archived).
    {
      id: 'review-seed-2', loanId: 'loan-archive-1', authorId: 'eva', subjectId: 'petr', stars: 5,
      comment: 'Vrtačka i s kufříkem bitů, předání bez problémů.',
      createdAt: at(-40, '18:30'), publishedAt: at(-39, '09:00'),
    },
    {
      id: 'review-seed-3', loanId: 'loan-archive-2', authorId: 'jan', subjectId: 'petr', stars: 5,
      comment: 'Stan byl čistý a kompletní, Petr poradil i se stavěním.',
      createdAt: at(-75, '20:10'), publishedAt: at(-74, '08:00'),
    },
    {
      id: 'review-seed-4', loanId: 'loan-archive-3', authorId: 'martin', subjectId: 'jana', stars: 5,
      comment: 'Sekačku vrátila včas a vyčištěnou.',
      createdAt: at(-50, '19:00'), publishedAt: at(-49, '10:00'),
    },
  ];

  const disputes: Dispute[] = [
    {
      id: 'dispute-1', loanId: 'loan-109', buildingId: BUILDING_ID, ownerId: 'jan', borrowerId: 'ondrej',
      kind: 'DAMAGE',
      description:
        'Na krytu objektivu je hluboký škrábanec a nefunguje jeden HDMI port. Při předání byl projektor bez vad.',
      claimAmount: 800, deposit: 2000,
      evidence: [
        { imageUrl: null, caption: 'Škrábanec na krytu objektivu', stage: 'REPORT', addedById: 'jan', addedAt: at(-21, '20:40') },
        { imageUrl: null, caption: 'Nefunkční HDMI port', stage: 'REPORT', addedById: 'jan', addedAt: at(-21, '20:40') },
      ],
      borrowerStatement: 'Škrábanec byl na krytu už při převzetí, jen nebyl vidět na fotce. HDMI fungovalo až do vrácení.',
      status: 'IN_REVIEW_LOCAL', arbiterId: 'martin', assignedAt: disputeAssignedAt,
      escalation: null, resolution: null, appealedResolution: null,
      createdAt: at(-21, '20:40'), version: 1,
    },
  ];

  const auditLog: AuditEntry[] = [
    {
      id: 'audit-seed-1', at: disputeAssignedAt, actorId: 'ondrej', buildingId: BUILDING_ID,
      action: 'DISPUTE_ASSIGNED', disputeId: 'dispute-1',
    },
    {
      id: 'audit-seed-2', at: at(-2, '20:00'), actorId: 'radek', buildingId: SLEZSKA_ID,
      action: 'CANDIDACY_SUBMITTED', subjectId: 'radek', subjectLabel: 'Radek Pokorný',
    },
    {
      id: 'audit-seed-3', at: at(-5, '14:00'), actorId: 'klara', buildingId: null,
      action: 'ACCOUNT_BLOCKED', subjectId: 'block-account-seed-2', subjectLabel: '185.220.101.0/24',
    },
    {
      id: 'audit-seed-4', at: at(-12, '09:10'), actorId: 'klara', buildingId: null,
      action: 'ACCOUNT_BLOCKED', subjectId: 'block-account-seed-1', subjectLabel: 'nabidky@levne-zbozi.cz',
    },
    {
      id: 'audit-seed-5', at: at(-21, '20:40'), actorId: 'jan', buildingId: BUILDING_ID,
      action: 'DISPUTE_OPENED', disputeId: 'dispute-1',
    },
    {
      id: 'audit-seed-6', at: at(-30, '19:00'), actorId: 'martin', buildingId: BUILDING_ID,
      action: 'HOUSE_RULES_PUBLISHED', subjectId: BUILDING_ID, subjectLabel: 'Bytový dům Korunní 48',
    },
    {
      id: 'audit-seed-7', at: at(-34, '19:30'), actorId: 'karel', buildingId: VINOHRADSKA_ID,
      action: 'CANDIDACY_SUBMITTED', subjectId: 'karel', subjectLabel: 'Karel Procházka',
    },
    {
      id: 'audit-seed-8', at: at(-60, '18:15'), actorId: 'martin', buildingId: BUILDING_ID,
      action: 'MEMBERSHIP_APPROVED', subjectId: 'vera', subjectLabel: 'Věra Šťastná',
    },
  ];


  /** Another neighbour is in the middle of reserving the sewing machine (lock expires in 12 minutes). */
  const locks: ReservationLock[] = [
    {
      id: 'lock-seed-1',
      itemId: 'sewing-singer',
      userId: 'hana',
      from: day(4),
      to: day(5),
      expiresAt: new Date(now.getTime() + 12 * 60 * 1000).toISOString(),
    },
  ];

  const building = (
    id: string, street: string, streetNumber: string, registryNumber: string, floorCount: number, flatsPerFloor: number,
  ): StoredBuilding => ({
    id, name: `Bytový dům ${street} ${streetNumber}`, street, streetNumber, registryNumber, district: 'Vinohrady',
    floorCount, flatsPerFloor,
  });
  const buildings: StoredBuilding[] = [
    // Korunní 48 numbers its flats up to 12 per floor (Jana lives in 3.12).
    building(BUILDING_ID, 'Korunní', '48', '1520', 6, 12),
    building(VINOHRADSKA_ID, 'Vinohradská', '12', '2311', 5, 4),
    building(SLEZSKA_ID, 'Slezská', '7', '854', 4, 3),
  ];

  return {
    buildings, invites, houseRules, users, memberships, candidacies, globalCategories, accountBlocks,
    categories, items, loans, locks, messages, reviews, disputes, auditLog,
  };
}
