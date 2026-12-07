import type { IsoDate, IsoDateTime } from '../../types/common.ts';
import type { ReservationLock } from '../../types/availability.ts';
import type { Category, Item } from '../../types/item.ts';
import type { Loan } from '../../types/loan.ts';
import type { Building, User } from '../../types/user.ts';
import { addDays } from '../../utils/date.ts';

export interface MockDatabase {
  buildings: Building[];
  users: User[];
  categories: Category[];
  items: Item[];
  loans: Loan[];
  locks: ReservationLock[];
}

/** Users that can be selected in the demo user switcher. */
export const DEMO_USER_IDS = ['jana', 'petr', 'martin'] as const;

const BUILDING_ID = 'korunni-48';

/**
 * Realistic seed data based on prototype/index.html.
 * All dates are relative to `today`, so the demo stays meaningful on any day.
 */
export function createSeedDatabase(today: IsoDate, now: Date): MockDatabase {
  const day = (offset: number): IsoDate => addDays(today, offset);
  const at = (offset: number, time: string): IsoDateTime => `${day(offset)}T${time}:00`;

  const categories: Category[] = [
    { id: 'tools', name: 'Nářadí', tone: 'tools' },
    { id: 'garden', name: 'Zahrada', tone: 'garden' },
    { id: 'household', name: 'Domácnost', tone: 'household' },
    { id: 'kids', name: 'Děti', tone: 'kids' },
    { id: 'outdoor', name: 'Sport a outdoor', tone: 'outdoor' },
    { id: 'other', name: 'Ostatní', tone: 'other' },
  ];
  const category = (id: string): Category => {
    const found = categories.find((candidate) => candidate.id === id);
    if (!found) throw new Error(`Unknown seed category ${id}`);
    return found;
  };

  const resident = (
    id: string,
    fullName: string,
    flatNumber: string,
    rating: number,
    completedLoans: number,
    onTimeReturnRate: number,
  ): User => ({
    id,
    fullName,
    flatNumber,
    buildingId: BUILDING_ID,
    status: 'VERIFIED_RESIDENT',
    rating,
    completedLoans,
    onTimeReturnRate,
  });

  const users: User[] = [
    resident('jana', 'Jana Nováková', '3.12', 4.8, 2, 100),
    resident('petr', 'Petr Dvořák', '2.04', 4.9, 7, 100),
    resident('martin', 'Martin Král', '1.01', 4.7, 5, 96),
    resident('eva', 'Eva Horáková', '4.07', 4.6, 4, 92),
    resident('hana', 'Hana Malá', '5.02', 5, 3, 100),
    resident('jan', 'Jan Svoboda', '3.05', 4.4, 6, 88),
    resident('ondrej', 'Ondřej Černý', '6.01', 4.1, 9, 78),
  ];

  const baseItem = (): Pick<Item, 'buildingId' | 'imageUrl' | 'status' | 'ownerBlocks'> => ({
    buildingId: BUILDING_ID,
    imageUrl: null,
    status: 'ACTIVE',
    ownerBlocks: [],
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
      ownerBlocks: [{ from: day(14), to: day(15) }],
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
  ];

  const loans: Loan[] = [
    {
      id: 'loan-101', itemId: 'tent-husky', borrowerId: 'jana', status: 'APPROVED',
      from: day(6), to: day(9), totalFee: 320, deposit: 1000, depositStatus: 'AWAITING',
      note: 'Na prodloužený víkend do Krkonoš.', createdAt: at(-3, '20:14'), decidedAt: at(-2, '07:41'),
    },
    {
      id: 'loan-102', itemId: 'washer-karcher', borrowerId: 'jana', status: 'ACTIVE',
      from: day(-2), to: day(1), totalFee: 400, deposit: 1500, depositStatus: 'HELD',
      note: '', createdAt: at(-5, '15:40'), decidedAt: at(-5, '16:02'),
    },
    {
      id: 'loan-103', itemId: 'ladder-alu', borrowerId: 'jana', status: 'RETURNED',
      from: day(-9), to: day(-7), totalFee: 0, deposit: 300, depositStatus: 'RETURNED',
      note: '', createdAt: at(-11, '09:12'), decidedAt: at(-11, '10:30'),
    },
    {
      id: 'loan-104', itemId: 'drill-bosch', borrowerId: 'ondrej', status: 'RETURNED',
      from: day(-15), to: day(-11), totalFee: 250, deposit: 500, depositStatus: 'RETURNED',
      note: '', createdAt: at(-17, '18:00'), decidedAt: at(-17, '19:20'),
    },
    {
      id: 'loan-105', itemId: 'tent-husky', borrowerId: 'ondrej', status: 'PENDING',
      from: day(13), to: day(16), totalFee: 320, deposit: 1000, depositStatus: 'AWAITING',
      note: 'Na víkend na Šumavu, vyzvedl bych v pátek večer.', createdAt: at(-1, '21:30'), decidedAt: null,
    },
    {
      id: 'loan-106', itemId: 'drill-bosch', borrowerId: 'hana', status: 'PENDING',
      from: day(4), to: day(5), totalFee: 100, deposit: 500, depositStatus: 'AWAITING',
      note: 'Potřebuji pověsit poličky v dětském pokoji.', createdAt: at(0, '08:02'), decidedAt: null,
    },
    {
      id: 'loan-107', itemId: 'drill-bosch', borrowerId: 'jan', status: 'PENDING',
      from: day(5), to: day(6), totalFee: 100, deposit: 500, depositStatus: 'AWAITING',
      note: 'Montáž kuchyňské linky, vrátím hned v neděli.', createdAt: at(0, '08:05'), decidedAt: null,
    },
    {
      id: 'loan-108', itemId: 'washer-karcher', borrowerId: 'hana', status: 'APPROVED',
      from: day(3), to: day(4), totalFee: 200, deposit: 1500, depositStatus: 'AWAITING',
      note: '', createdAt: at(-4, '11:50'), decidedAt: at(-4, '12:00'),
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

  const buildings: Building[] = [
    {
      id: BUILDING_ID,
      name: 'Bytový dům Korunní 48',
      street: 'Korunní',
      streetNumber: '48',
      registryNumber: '1520',
      district: 'Vinohrady',
    },
  ];

  return { buildings, users, categories, items, loans, locks };
}
