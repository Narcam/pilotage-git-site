import { Link } from 'react-router-dom';

/** Écran d'attente propre (P1) : évite toute 404 de navigation avant la livraison de l'écran complet. */
export function ComingSoon({ title, text }: { title: string; text: string }) {
  return (
    <div className="state-box">
      <h2 className="state-title">{title}</h2>
      <p className="banner-sub mb-4">{text}</p>
      <Link to="/" className="btn btn-primary">
        Retour au portefeuille
      </Link>
    </div>
  );
}
