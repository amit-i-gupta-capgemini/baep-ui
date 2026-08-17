import './StatCard.css';

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  accentColor: string;
}

export default function StatCard({ icon, label, value, accentColor }: StatCardProps) {
  return (
    <div className="stat-card">
      <div
        className="stat-card__icon"
        style={{ background: `${accentColor}18` }}
      >
        <span style={{ color: accentColor }}>{icon}</span>
      </div>
      <p className="stat-card__label">{label}</p>
      <p className="stat-card__value" style={{ color: accentColor }}>{value}</p>
    </div>
  );
}
