import type { Building } from '../../types/user.ts';
import { classNames } from '../../utils/classNames.ts';

/** Prague house-number plates: red registry number and blue street number. */
export function BuildingPlates({ building }: { building: Building }) {
  const plates = [
    { caption: building.district, value: building.registryNumber, colorClass: 'bg-primary' },
    { caption: building.street, value: building.streetNumber, colorClass: 'bg-accent' },
  ];

  return (
    <div className="mx-1.5 mb-1.5 flex gap-1.5" title="Číslo popisné a orientační">
      {plates.map((plate) => (
        <div
          key={plate.caption}
          className={classNames(
            'min-w-16 rounded-[5px] px-2.5 pt-0.5 pb-1 text-center text-white shadow-[inset_0_0_0_2px_#fff,0_0_0_1px_rgba(0,0,0,.2)]',
            plate.colorClass,
          )}
        >
          <small className="block text-[10.5px] whitespace-nowrap opacity-90">{plate.caption}</small>
          <b className="block text-2xl leading-none font-extrabold">{plate.value}</b>
        </div>
      ))}
    </div>
  );
}
