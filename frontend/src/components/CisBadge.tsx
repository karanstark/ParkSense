interface Props {
  score: number;
  category?: string;
}

export default function CisBadge({ score, category }: Props) {
  const cat = category || (
    score >= 0.75 ? 'CRITICAL' :
    score >= 0.5 ? 'HIGH' :
    score >= 0.25 ? 'MEDIUM' : 'LOW'
  );

  const cls = {
    LOW: 'badge-low',
    MEDIUM: 'badge-medium',
    HIGH: 'badge-high',
    CRITICAL: 'badge-critical',
  }[cat] ?? 'badge-low';

  return <span className={cls}>{cat} {score.toFixed(2)}</span>;
}
