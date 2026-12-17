import { useState } from 'react';
import { initialRegistrationValues } from '../components/registration/registrationFormValues.ts';
import { RegistrationForm } from '../components/registration/RegistrationForm.tsx';
import { RegistrationStatusCard } from '../components/registration/RegistrationStatusCard.tsx';
import { RegistrationWelcome } from '../components/registration/RegistrationWelcome.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { LoadingIndicator } from '../components/ui/LoadingIndicator.tsx';
import { useRegistration } from '../hooks/useRegistration.ts';
import { useSession } from '../hooks/useSession.ts';
import { getErrorMessage } from '../utils/errorMessages.ts';

/**
 * UC14 – registration and verification of a new neighbour. Once the account is verified,
 * the route guard sends it to the catalog.
 */
export function RegistrationPage() {
  const { user } = useSession();
  const { data, submit } = useRegistration();
  const [isFormOpen, setIsFormOpen] = useState(false);

  if (data.error !== undefined && !data.data) return <Alert tone="danger">{getErrorMessage(data.error)}</Alert>;
  if (!data.data) return <LoadingIndicator label="Načítání registrace…" />;
  const { registration, buildings } = data.data;

  if (isFormOpen && user.status !== 'PENDING_APPROVAL') {
    return (
      <RegistrationForm
        initialValues={initialRegistrationValues(user)}
        buildings={buildings}
        onSubmit={async (input) => {
          const result = await submit(input);
          if (result.ok) setIsFormOpen(false);
          return result;
        }}
        onCancel={() => {
          setIsFormOpen(false);
        }}
      />
    );
  }

  const openForm = () => {
    setIsFormOpen(true);
  };
  switch (user.status) {
    case 'PENDING_APPROVAL':
    case 'REJECTED':
    case 'DEACTIVATED':
      return <RegistrationStatusCard status={user.status} registration={registration} onApplyAgain={openForm} />;
    case 'NEW':
    case 'VERIFIED_RESIDENT':
      return <RegistrationWelcome onStart={openForm} />;
  }
}
