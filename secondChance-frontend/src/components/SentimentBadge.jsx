const SENTIMENT_STYLES = {
  positive: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  neutral: 'bg-stone-100 text-stone-700 border-stone-200',
  negative: 'bg-rose-100 text-rose-800 border-rose-200',
};

export default function SentimentBadge({ sentiment = 'neutral', score }) {
  const normalized = SENTIMENT_STYLES[sentiment] ? sentiment : 'neutral';
  const label = normalized.charAt(0).toUpperCase() + normalized.slice(1);

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${SENTIMENT_STYLES[normalized]}`}
    >
      {label}
      {typeof score === 'number' && (
        <span className="font-normal opacity-75">({score > 0 ? `+${score}` : score})</span>
      )}
    </span>
  );
}
