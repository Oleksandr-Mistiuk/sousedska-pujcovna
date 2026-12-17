import type { RegistrationInput } from '../../types/community.ts';
import type { User } from '../../types/user.ts';

/** Starting values of the registration; a neighbour asking again keeps their name and e-mail. */
export function initialRegistrationValues(user: Pick<User, 'fullName' | 'email' | 'status'>): RegistrationInput {
  const isReturning = user.status === 'REJECTED' || user.status === 'DEACTIVATED';
  const [firstName = '', ...rest] = isReturning ? user.fullName.split(' ') : [];
  return {
    firstName,
    lastName: rest.join(' '),
    email: isReturning ? user.email : '',
    password: '',
    hasConsented: false,
    buildingId: '',
    flatNumber: '',
    inviteCode: '',
  };
}
