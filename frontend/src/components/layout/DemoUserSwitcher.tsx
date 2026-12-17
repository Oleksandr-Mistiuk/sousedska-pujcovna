import { useSession } from '../../hooks/useSession.ts';
import { resetDemoData } from '../../services/sessionService.ts';
import { classNames } from '../../utils/classNames.ts';
import { DEMO_PERSONA_LABELS, describeDemoUser } from '../../utils/userLabels.ts';

/**
 * Demo-only replacement for authentication, styled like the doorbell panel from the prototype.
 * Offers one account per role of the prototype: newcomer, borrower, owner, local and global administrator.
 * Each browser tab can be signed in as a different user to demonstrate competing reservations.
 */
export function DemoUserSwitcher() {
  const { user, demoUsers, switchUser, isSwitchingUser } = useSession();

  return (
    <header className="sticky top-0 z-30 bg-chrome text-white">
      <div className="mx-auto flex max-w-350 flex-wrap items-center gap-x-3.5 gap-y-2 px-[max(2vw,12px)] py-2.5">
        <div className="max-md:flex-1">
          <strong className="block leading-tight">Sousedská půjčovna</strong>
          <small className="text-[13px] text-chrome-muted">Ukázkový režim · přihlásit jako</small>
        </div>
        <div role="group" aria-label="Přepnout uživatele" className="flex gap-1.5 max-md:order-last max-md:w-full max-md:overflow-x-auto md:flex-1 md:flex-wrap">
          {demoUsers.map((demoUser) => {
            const isActive = demoUser.id === user.id;
            return (
              <button
                key={demoUser.id}
                type="button"
                aria-pressed={isActive}
                disabled={isSwitchingUser}
                onClick={() => {
                  if (!isActive) void switchUser(demoUser.id);
                }}
                className={classNames(
                  'flex min-h-11.5 flex-none items-center gap-2.5 rounded-[10px] border py-1.5 pr-3 pl-2 text-left',
                  isActive ? 'border-white bg-white text-chrome' : 'border-chrome-line bg-chrome-raised text-white',
                )}
              >
                <i
                  aria-hidden="true"
                  className={classNames(
                    'size-4.5 flex-none rounded-full border-2',
                    isActive
                      ? 'border-highlight-ring bg-highlight shadow-[0_0_12px_var(--color-highlight)]'
                      : 'border-chrome-ring bg-chrome-deep',
                  )}
                />
                <span>
                  <b className="block text-sm leading-tight">{DEMO_PERSONA_LABELS[demoUser.persona]}</b>
                  <small className={classNames('block text-xs', isActive ? 'text-chrome-subtle' : 'text-chrome-muted')}>
                    {describeDemoUser(demoUser)}
                  </small>
                </span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => {
            void resetDemoData().then(() => {
              window.location.reload();
            });
          }}
          className="min-h-10.5 rounded-[9px] border border-chrome-line px-3 text-sm font-semibold text-white hover:bg-chrome-raised"
        >
          Obnovit data
        </button>
      </div>
    </header>
  );
}
