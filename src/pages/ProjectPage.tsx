import { useParams } from 'react-router-dom';
import { AsyncView } from '../components/features/AsyncView';
import { ComingSoon } from '../components/ui/ComingSoon';
import { PageHeader } from '../components/ui/PageHeader';
import { useWorkspace } from '../hooks/useWorkspace';

export function ProjectPage() {
  const { id } = useParams();
  const { data } = useWorkspace();
  const project = data?.projectsFile.projects.find((item) => item.id === id);

  return (
    <div>
      <PageHeader title={project?.name ?? 'Fiche projet'} subtitle="Comparaison des branches, passages et tickets du projet." />
      <AsyncView>
        {() =>
          project ? (
            <ComingSoon
              title="Écran en préparation"
              text={`La fiche détaillée de ${project.name} arrive dans une prochaine phase.`}
            />
          ) : (
            <ComingSoon title="Projet introuvable" text="Aucun projet ne correspond à cet identifiant." />
          )
        }
      </AsyncView>
    </div>
  );
}
