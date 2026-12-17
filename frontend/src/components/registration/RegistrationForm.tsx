import { useState } from 'react';
import type { RegistrationBuilding, RegistrationInput } from '../../types/community.ts';
import type { ActionResult } from '../../types/feedback.ts';
import { REGISTRATION_FIELD_ERRORS } from '../../utils/communityMessages.ts';
import {
  findRegistrationIssues,
  REGISTRATION_FIELD_STEPS,
  type RegistrationStep,
} from '../../utils/registrationPolicy.ts';
import { Alert } from '../ui/Alert.tsx';
import { Button } from '../ui/Button.tsx';
import { Card } from '../ui/Card.tsx';
import { StepIndicator } from '../ui/StepIndicator.tsx';
import { HomeStep } from './HomeStep.tsx';
import { PersonalDetailsStep } from './PersonalDetailsStep.tsx';

/** Errors by field of the input (the invite code is checked on submit only). */
type FieldErrors = Partial<Record<keyof RegistrationInput, string>>;

interface RegistrationFormProps {
  initialValues: RegistrationInput;
  buildings: RegistrationBuilding[];
  onSubmit: (input: RegistrationInput) => Promise<ActionResult>;
  onCancel: () => void;
}

const STEPS: readonly RegistrationStep[] = ['PERSONAL', 'HOME'];
const STEP_LABELS = ['Osobní údaje', 'Dům a byt'] as const;

/** UC14 – two-step registration; each step is validated by the same policy the server applies. */
export function RegistrationForm({ initialValues, buildings, onSubmit, onCancel }: RegistrationFormProps) {
  const [values, setValues] = useState(initialValues);
  const [step, setStep] = useState<RegistrationStep>('PERSONAL');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const flats = buildings.find((building) => building.id === values.buildingId)?.flatNumbers ?? [];

  const change = (changes: Partial<RegistrationInput>) => {
    setValues((current) => ({ ...current, ...changes }));
    // An edited field may already be fine – its old error would only confuse.
    setErrors((current) => Object.fromEntries(Object.entries(current).filter(([field]) => !(field in changes))));
    setServerError(null);
  };

  /** Errors of the given step; `true` when it is complete. */
  const validateStep = (target: RegistrationStep): boolean => {
    const issues = findRegistrationIssues(values, flats).filter((field) => REGISTRATION_FIELD_STEPS[field] === target);
    setErrors(Object.fromEntries(issues.map((field) => [field, REGISTRATION_FIELD_ERRORS[field]])));
    return issues.length === 0;
  };

  const submit = async (withCode: boolean) => {
    if (!validateStep('HOME')) return;
    if (withCode && values.inviteCode.trim() === '') {
      setErrors({ inviteCode: 'Zadejte kód, nebo požádejte o ověření správce.' });
      return;
    }
    setIsSubmitting(true);
    const result = await onSubmit({ ...values, inviteCode: withCode ? values.inviteCode : '' });
    setIsSubmitting(false);
    if (!result.ok) setServerError(result.message);
  };

  return (
    <Card className="max-w-160">
      <StepIndicator steps={STEP_LABELS} current={STEPS.indexOf(step)} />
      <h1 className="mb-4 text-[clamp(24px,3vw,30px)] font-extrabold tracking-tight">
        {step === 'PERSONAL' ? 'Registrace' : 'Váš dům a byt'}
      </h1>
      {serverError && (
        <Alert tone="danger" className="mb-3.5">
          {serverError}
        </Alert>
      )}
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (step === 'PERSONAL') {
            if (validateStep('PERSONAL')) setStep('HOME');
          } else {
            void submit(true);
          }
        }}
      >
        {step === 'PERSONAL' ? (
          <PersonalDetailsStep values={values} errors={errors} onChange={change} />
        ) : (
          <HomeStep values={values} buildings={buildings} errors={errors} onChange={change} />
        )}
        <div className="mt-4.5 flex flex-wrap gap-2">
          {step === 'PERSONAL' ? (
            <>
              <Button type="submit">Pokračovat</Button>
              <Button variant="secondary" onClick={onCancel}>
                Zpět
              </Button>
            </>
          ) : (
            <>
              <Button type="submit" disabled={isSubmitting}>
                Ověřit kódem a vstoupit
              </Button>
              <Button variant="secondary" disabled={isSubmitting} onClick={() => void submit(false)}>
                Nemám kód – požádat správce
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setErrors({});
                  setStep('PERSONAL');
                }}
              >
                Zpět
              </Button>
            </>
          )}
        </div>
      </form>
    </Card>
  );
}
