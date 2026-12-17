import { getHouseRules } from '../services/buildingService.ts';
import { useAsyncData } from './useAsyncData.ts';

/** Rules of the resident's building (UC13), shown to owners next to their offers. */
export function useHouseRules() {
  return useAsyncData(getHouseRules);
}
