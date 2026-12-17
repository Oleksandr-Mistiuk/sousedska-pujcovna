import type { RegistrationInput } from '../../types/community.ts';
import { MAX_EMAIL_LENGTH, MAX_NAME_LENGTH, MIN_PASSWORD_LENGTH } from '../../utils/registrationPolicy.ts';
import { Checkbox } from '../ui/Checkbox.tsx';
import { TextField } from '../ui/TextField.tsx';

interface PersonalDetailsStepProps {
  values: RegistrationInput;
  errors: Partial<Record<keyof RegistrationInput, string>>;
  onChange: (changes: Partial<RegistrationInput>) => void;
}

/** Step 1 of UC14 – name, e-mail, password and the consent with the rules of the community. */
export function PersonalDetailsStep({ values, errors, onChange }: PersonalDetailsStepProps) {
  return (
    <div className="flex flex-col gap-3.5">
      <div className="grid gap-3.5 sm:grid-cols-2">
        <TextField
          label="Jméno *"
          value={values.firstName}
          maxLength={MAX_NAME_LENGTH}
          autoComplete="given-name"
          error={errors.firstName}
          onChange={(firstName) => {
            onChange({ firstName });
          }}
        />
        <TextField
          label="Příjmení *"
          value={values.lastName}
          maxLength={MAX_NAME_LENGTH}
          autoComplete="family-name"
          error={errors.lastName}
          onChange={(lastName) => {
            onChange({ lastName });
          }}
        />
      </div>
      <TextField
        label="E-mail *"
        type="email"
        value={values.email}
        placeholder="vas@email.cz"
        maxLength={MAX_EMAIL_LENGTH}
        autoComplete="email"
        hint="Uvidí ho jen správce domu při ověření. Sousedům se nezobrazuje."
        error={errors.email}
        onChange={(email) => {
          onChange({ email });
        }}
      />
      <TextField
        label="Heslo *"
        type="password"
        value={values.password}
        autoComplete="new-password"
        hint={`Alespoň ${String(MIN_PASSWORD_LENGTH)} znaků`}
        error={errors.password}
        onChange={(password) => {
          onChange({ password });
        }}
      />
      <Checkbox
        label="Souhlasím s pravidly komunity a zpracováním osobních údajů *"
        isChecked={values.hasConsented}
        error={errors.hasConsented}
        onChange={(hasConsented) => {
          onChange({ hasConsented });
        }}
      />
    </div>
  );
}
