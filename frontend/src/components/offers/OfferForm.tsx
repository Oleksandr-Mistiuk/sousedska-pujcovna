import { useState } from 'react';
import { Link } from 'react-router';
import type { HouseRules } from '../../types/houseRules.ts';
import type { BuildingCategory, OfferInput } from '../../types/item.ts';
import { formatCzk, formatDayCount } from '../../utils/format.ts';
import { describeOfferIssue } from '../../utils/offerMessages.ts';
import {
  findOfferIssues,
  MAX_DAILY_FEE,
  MAX_OFFER_DESCRIPTION_LENGTH,
  MAX_OFFER_TITLE_LENGTH,
  MAX_PICKUP_LOCATION_LENGTH,
  type OfferCompleteness,
  type OfferField,
} from '../../utils/offerPolicy.ts';
import { Alert } from '../ui/Alert.tsx';
import { Button } from '../ui/Button.tsx';
import { buttonClassNames } from '../ui/buttonStyles.ts';
import { Checkbox } from '../ui/Checkbox.tsx';
import { Select } from '../ui/Select.tsx';
import { TextAreaField } from '../ui/TextAreaField.tsx';
import { TextField } from '../ui/TextField.tsx';
import { OfferPhotoField } from './OfferPhotoField.tsx';
import { toOfferInput, type OfferFormValues } from './offerFormValues.ts';

interface OfferFormProps {
  initialValues: OfferFormValues;
  categories: BuildingCategory[];
  rules: HouseRules;
  /** A new offer or a draft can be published or kept as a draft; a published one is only saved. */
  canStayDraft: boolean;
  isSaving: boolean;
  saveError: string | null;
  onSave: (input: OfferInput, publish: boolean) => void;
}

/**
 * Offer form (UC11, UC12). It checks the same policy as the server, so most mistakes are shown
 * at the field before anything is sent; the server still has the last word (e.g. changed limits).
 */
export function OfferForm({ initialValues, categories, rules, canStayDraft, isSaving, saveError, onSave }: OfferFormProps) {
  const [values, setValues] = useState(initialValues);
  /** Set by the first save attempt; from then on the fields show their problems while the owner types. */
  const [attempt, setAttempt] = useState<OfferCompleteness | null>(null);

  const set = <TKey extends keyof OfferFormValues>(key: TKey) => (value: OfferFormValues[TKey]) => {
    setValues((current) => ({ ...current, [key]: value }));
  };

  const input = toOfferInput(values);
  const issues = attempt === null ? [] : findOfferIssues(input, rules, attempt);
  const errorOf = (field: OfferField) => {
    const issue = issues.find((candidate) => candidate.field === field);
    return issue ? describeOfferIssue(issue, rules) : null;
  };

  const category = categories.find((candidate) => candidate.id === values.categoryId);
  const categoryOptions = [
    { value: '', label: 'Vyberte kategorii' },
    ...categories.map((candidate) => ({ value: candidate.id, label: candidate.name })),
  ];

  const submit = (publish: boolean) => {
    const completeness: OfferCompleteness = canStayDraft && !publish ? 'DRAFT' : 'PUBLISHED';
    setAttempt(completeness);
    if (findOfferIssues(input, rules, completeness).length === 0) onSave(input, publish);
  };

  return (
    <form
      noValidate
      className="flex max-w-190 flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        submit(true);
      }}
    >
      <TextField
        label="Název předmětu *"
        placeholder="Např. Příklepová vrtačka Bosch"
        value={values.title}
        maxLength={MAX_OFFER_TITLE_LENGTH}
        error={errorOf('title')}
        onChange={set('title')}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Kategorie *"
          isLabelVisible
          options={categoryOptions}
          value={category ? values.categoryId : ''}
          error={errorOf('categoryId')}
          onChange={set('categoryId')}
        />
        <TextField
          label="Preferované místo předání *"
          placeholder="Např. byt 2.04, sklepní kóje 7"
          value={values.pickupLocation}
          maxLength={MAX_PICKUP_LOCATION_LENGTH}
          error={errorOf('pickupLocation')}
          onChange={set('pickupLocation')}
        />
      </div>
      <TextAreaField
        label="Popis stavu, parametrů a instrukcí *"
        placeholder="Stav, příslušenství, instrukce k použití…"
        rows={4}
        value={values.description}
        maxLength={MAX_OFFER_DESCRIPTION_LENGTH}
        error={errorOf('description')}
        onChange={set('description')}
      />
      <OfferPhotoField
        imageUrl={values.imageUrl}
        illustration={values.illustration}
        tone={category?.tone ?? 'other'}
        onImageChange={set('imageUrl')}
        onIllustrationChange={set('illustration')}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <TextField
            label="Denní poplatek (Kč)"
            type="number"
            min="0"
            max={String(MAX_DAILY_FEE)}
            step="10"
            value={values.isFree ? '0' : values.dailyFee}
            isDisabled={values.isFree}
            error={errorOf('dailyFee')}
            onChange={set('dailyFee')}
          />
          <Checkbox label="Zdarma" isChecked={values.isFree} onChange={set('isFree')} />
        </div>
        <TextField
          label="Vratná kauce (Kč) *"
          type="number"
          min="0"
          step="100"
          value={values.deposit}
          hint={`Limit domu ${formatCzk(rules.maxDeposit)}${
            category ? ` · doporučeno pro kategorii do ${formatCzk(category.recommendedMaxDeposit)}` : ''
          }`}
          error={errorOf('deposit')}
          onChange={set('deposit')}
        />
        <TextField
          label="Max. délka výpůjčky (dní) *"
          type="number"
          min="1"
          max={String(rules.maxLoanDays)}
          value={values.maxLoanDays}
          hint={`Pravidla domu: nejvýše ${formatDayCount(rules.maxLoanDays)}`}
          error={errorOf('maxLoanDays')}
          onChange={set('maxLoanDays')}
        />
      </div>

      {issues.length > 0 && (
        <Alert tone="danger">
          {attempt === 'DRAFT'
            ? 'Koncept musí mít alespoň název a kategorii.'
            : 'Vyplňte prosím všechna povinná pole a opravte zvýrazněné údaje.'}
        </Alert>
      )}
      {saveError && <Alert tone="danger">{saveError}</Alert>}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isSaving}>
          {canStayDraft ? 'Publikovat nabídku' : 'Uložit změny'}
        </Button>
        {canStayDraft && (
          <Button
            variant="secondary"
            disabled={isSaving}
            onClick={() => {
              submit(false);
            }}
          >
            Uložit koncept
          </Button>
        )}
        <Link to="/offers" className={buttonClassNames('secondary')}>
          Zrušit
        </Link>
      </div>
      {canStayDraft && (
        <p className="text-[13px] text-muted">Koncept stačí uložit s názvem a kategorií – sousedé ho neuvidí.</p>
      )}
    </form>
  );
}
