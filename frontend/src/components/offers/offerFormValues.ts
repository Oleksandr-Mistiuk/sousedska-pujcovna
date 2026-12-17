import type { HouseRules } from '../../types/houseRules.ts';
import type { Item, ItemIllustration, OfferInput } from '../../types/item.ts';
import { DEFAULT_MAX_LOAN_DAYS, parseWholeNumber } from '../../utils/offerPolicy.ts';

/** State of the offer form: numbers stay text while the owner types them. */
export interface OfferFormValues {
  title: string;
  categoryId: string;
  description: string;
  pickupLocation: string;
  illustration: ItemIllustration;
  imageUrl: string | null;
  isFree: boolean;
  dailyFee: string;
  deposit: string;
  maxLoanDays: string;
}

export function initialOfferFormValues(item: Item | null, rules: Pick<HouseRules, 'maxLoanDays'>): OfferFormValues {
  if (item === null) {
    return {
      title: '',
      categoryId: '',
      description: '',
      pickupLocation: '',
      illustration: 'box',
      imageUrl: null,
      isFree: true,
      dailyFee: '',
      deposit: '0',
      maxLoanDays: String(Math.min(DEFAULT_MAX_LOAN_DAYS, rules.maxLoanDays)),
    };
  }
  return {
    title: item.title,
    categoryId: item.category.id,
    description: item.description,
    pickupLocation: item.pickupLocation,
    illustration: item.illustration,
    imageUrl: item.imageUrl,
    isFree: item.dailyFee === 0,
    dailyFee: item.dailyFee === 0 ? '' : String(item.dailyFee),
    deposit: String(item.deposit),
    maxLoanDays: String(item.maxLoanDays),
  };
}

export function toOfferInput(values: OfferFormValues): OfferInput {
  return {
    title: values.title,
    categoryId: values.categoryId,
    description: values.description,
    pickupLocation: values.pickupLocation,
    illustration: values.illustration,
    imageUrl: values.imageUrl,
    dailyFee: values.isFree ? 0 : parseWholeNumber(values.dailyFee),
    deposit: parseWholeNumber(values.deposit),
    maxLoanDays: parseWholeNumber(values.maxLoanDays),
  };
}
