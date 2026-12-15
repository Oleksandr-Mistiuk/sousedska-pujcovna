import type { RegistrationBuilding, RegistrationInput } from '../../types/community.ts';
import { Select } from '../ui/Select.tsx';
import { TextField } from '../ui/TextField.tsx';

interface HomeStepProps {
  values: RegistrationInput;
  buildings: RegistrationBuilding[];
  errors: Partial<Record<keyof RegistrationInput, string>>;
  onChange: (changes: Partial<RegistrationInput>) => void;
}

/** Step 2 of UC14 – the building, the flat and (optionally) the invite code from the notice board. */
export function HomeStep({ values, buildings, errors, onChange }: HomeStepProps) {
  const flats = buildings.find((building) => building.id === values.buildingId)?.flatNumbers ?? [];

  return (
    <div className="flex flex-col gap-3.5">
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Select
          label="Dům *"
          isLabelVisible
          value={values.buildingId}
          options={[
            { value: '', label: 'Vyberte dům', isDisabled: true },
            ...buildings.map((building) => ({ value: building.id, label: building.name })),
          ]}
          error={errors.buildingId}
          onChange={(buildingId) => {
            // Flats differ between buildings.
            onChange({ buildingId, flatNumber: '' });
          }}
        />
        <Select
          label="Číslo bytu *"
          isLabelVisible
          value={values.flatNumber}
          options={[{ value: '', label: 'Vyberte byt', isDisabled: true }, ...flats.map((flat) => ({ value: flat, label: flat }))]}
          error={errors.flatNumber}
          onChange={(flatNumber) => {
            onChange({ flatNumber });
          }}
        />
      </div>
      <TextField
        label="Domovní zvací kód"
        value={values.inviteCode}
        placeholder="Např. z domovní nástěnky nebo od SVJ"
        autoComplete="off"
        hint="S platným kódem vás aplikace ověří hned. Bez kódu žádost posoudí lokální správce domu."
        error={errors.inviteCode}
        onChange={(inviteCode) => {
          onChange({ inviteCode });
        }}
      />
    </div>
  );
}
