import { AsyncView } from '../components/features/AsyncView';
import { ComingSoon } from '../components/ui/ComingSoon';
import { PageHeader } from '../components/ui/PageHeader';

export function JournalPage() {
  return (
    <div>
      <PageHeader title="Journal des passages" subtitle="Historique des portes dev → validation → master." />
      <AsyncView>
        {(data) => (
          <ComingSoon
            title="Écran en préparation"
            text={`La timeline des passages arrive dans une prochaine phase. ${data.gatesFile.gates.length} passages sont déjà chargés.`}
          />
        )}
      </AsyncView>
    </div>
  );
}
