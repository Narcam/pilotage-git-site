import { AsyncView } from '../components/features/AsyncView';
import { ComingSoon } from '../components/ui/ComingSoon';
import { PageHeader } from '../components/ui/PageHeader';

export function BacklogPage() {
  return (
    <div>
      <PageHeader title="Backlog" subtitle="Kanban des tickets (À faire, En cours, En validation, Terminé)." />
      <AsyncView>
        {(data) => (
          <ComingSoon
            title="Écran en préparation"
            text={`Le Kanban arrive dans une prochaine phase. ${data.ticketsFile.tickets.length} tickets sont déjà chargés.`}
          />
        )}
      </AsyncView>
    </div>
  );
}
