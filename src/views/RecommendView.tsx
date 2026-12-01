import RecoPanel from '../components/RecoPanel';
import { Button, Panel } from '../ui/hud';
import { useActiveConfig } from '../state/ActiveConfig';
import type { Game } from '../../shared/types';

interface RecommendViewProps {
  game: Game | null;
  onChooseGame: () => void;
  onAddConfig: () => void;
}

export default function RecommendView({ game, onChooseGame, onAddConfig }: RecommendViewProps) {
  const { active } = useActiveConfig();

  if (!active) {
    return (
      <Panel kicker="Système" title="Aucune config active" className="mx-auto mt-10 max-w-lg">
        <p className="mb-4 text-dim">Détecte ton PC ou saisis une config pour lancer une analyse.</p>
        <Button variant="primary" onClick={onAddConfig}>
          Créer une config
        </Button>
      </Panel>
    );
  }
  if (!game) {
    return (
      <Panel kicker="Analyse" title="Aucun jeu sélectionné" className="mx-auto mt-10 max-w-lg">
        <p className="mb-4 text-dim">Choisis un jeu dans la bibliothèque pour obtenir les réglages recommandés.</p>
        <Button variant="primary" onClick={onChooseGame}>
          Ouvrir la bibliothèque
        </Button>
      </Panel>
    );
  }
  return (
    <section className="card mx-auto max-w-5xl">
      <RecoPanel game={game} config={active} wide />
    </section>
  );
}
