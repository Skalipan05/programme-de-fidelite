export default function StatCard({ icon, valeur, label }) {
  return (
    <div className="stat-card">
      <div className="stat-icon">{icon}</div>
      <div>
        <div className="stat-value">{valeur}</div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  );
}
