import { useState } from 'react';
import type { ActionResult } from '../../types/feedback.ts';
import type { CategoryInput } from '../../types/item.ts';
import type { GlobalCategory } from '../../types/platform.ts';
import { normalizeForComparison } from '../../utils/format.ts';
import { DEFAULT_RECOMMENDED_DEPOSIT, isDepositAmount, MAX_CATEGORY_NAME_LENGTH } from '../../utils/houseRulesPolicy.ts';
import { parseWholeNumber } from '../../utils/offerPolicy.ts';
import { Alert } from '../ui/Alert.tsx';
import { Button } from '../ui/Button.tsx';
import { Card } from '../ui/Card.tsx';
import { TextField } from '../ui/TextField.tsx';

interface CategoryFormProps {
  title: string;
  isSaving: boolean;
  /** Platform templates offered while typing; picking one fills in its recommended deposit. */
  templates?: readonly GlobalCategory[] | undefined;
  onCreate: (input: CategoryInput) => Promise<ActionResult>;
}

/**
 * Adds a category: of the building (UC13, offered in the owners' form at once) or a platform
 * template of the global administrator – both have a name and a recommended deposit.
 */
export function CategoryForm({ title, isSaving, templates = [], onCreate }: CategoryFormProps) {
  const [name, setName] = useState('');
  const [deposit, setDeposit] = useState(String(DEFAULT_RECOMMENDED_DEPOSIT));
  const [error, setError] = useState<string | null>(null);

  /** An edited value may already be fine – the old error would only confuse. */
  const edit = (setter: (value: string) => void) => (value: string) => {
    setter(value);
    setError(null);
  };

  const changeName = (value: string) => {
    edit(setName)(value);
    const template = templates.find((candidate) => normalizeForComparison(candidate.name) === normalizeForComparison(value));
    if (template) setDeposit(String(template.recommendedMaxDeposit));
  };

  const submit = async () => {
    const recommendedMaxDeposit = parseWholeNumber(deposit);
    if (name.trim() === '') {
      setError('Zadejte název kategorie.');
      return;
    }
    if (!isDepositAmount(recommendedMaxDeposit)) {
      setError('Doporučenou kauci zadejte jako celé číslo v Kč.');
      return;
    }
    const result = await onCreate({ name, recommendedMaxDeposit });
    if (result.ok) {
      setName('');
      setError(null);
    } else {
      setError(result.message);
    }
  };

  return (
    <Card title={title}>
      <form
        noValidate
        className="grid items-start gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <TextField
          label="Název"
          placeholder="Např. Elektronika"
          value={name}
          maxLength={MAX_CATEGORY_NAME_LENGTH}
          suggestions={templates.map((template) => template.name)}
          onChange={changeName}
        />
        <TextField label="Doporučená max. kauce (Kč)" type="number" min="0" step="100" value={deposit} onChange={edit(setDeposit)} />
        <Button type="submit" disabled={isSaving} className="sm:mt-7.5">
          Uložit kategorii
        </Button>
      </form>
      {error && (
        <Alert tone="danger" className="mt-3">
          {error}
        </Alert>
      )}
    </Card>
  );
}
