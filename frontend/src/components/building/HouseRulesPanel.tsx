import { useHouseRulesEditor } from '../../hooks/useBuildingCatalog.ts';
import { getErrorMessage } from '../../utils/errorMessages.ts';
import { Alert } from '../ui/Alert.tsx';
import { LoadingIndicator } from '../ui/LoadingIndicator.tsx';
import { HouseRulesForm } from './HouseRulesForm.tsx';

/** "Pravidla komunity" tab of UC13. */
export function HouseRulesPanel() {
  const { rules, isPublishing, publish } = useHouseRulesEditor();

  if (rules.data) {
    // A new version (published here or in another tab) starts the form over from the current rules.
    return <HouseRulesForm key={rules.data.version} rules={rules.data} isPublishing={isPublishing} onPublish={publish} />;
  }
  if (rules.error !== undefined) return <Alert tone="danger">{getErrorMessage(rules.error)}</Alert>;
  return <LoadingIndicator label="Načítání pravidel…" />;
}
