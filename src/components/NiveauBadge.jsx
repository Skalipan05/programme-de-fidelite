// Petit composant affichant le badge coloré correspondant à un niveau
export default function NiveauBadge({ nom }) {
  return <span className={`badge badge-niveau niv-${String(nom).toLowerCase()}`}>{nom}</span>;
}
