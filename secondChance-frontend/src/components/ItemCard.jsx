import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Tag } from 'lucide-react';
import { CONDITION_BADGE_STYLES } from '../constants/appConstants';
import { resolveImageUrl } from '../services/apiClient';

export default function ItemCard({ item }) {
  const conditionStyle =
    CONDITION_BADGE_STYLES[item.condition] || 'bg-stone-100 text-stone-700 border-stone-200';
  const isClaimed = item.status === 'claimed';

  return (
    <Link
      to={`/items/${item.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-stone-100">
        <img
          src={resolveImageUrl(item.image)}
          alt={item.name}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          loading="lazy"
        />
        <span
          className={`absolute right-3 top-3 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${conditionStyle}`}
        >
          {item.condition}
        </span>
        {isClaimed && (
          <span className="absolute left-3 top-3 rounded-full bg-stone-900/85 px-2.5 py-0.5 text-xs font-semibold text-white">
            Claimed
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex items-center gap-3 text-xs font-medium text-stone-500">
          <span className="inline-flex items-center gap-1">
            <Tag className="h-3.5 w-3.5 text-emerald-700" />
            {item.category}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {item.age_years} yr{item.age_years === 1 ? '' : 's'} old
          </span>
        </div>

        <h3 className="text-base font-bold text-stone-900 transition group-hover:text-emerald-800">
          {item.name}
        </h3>
        <p className="mt-1.5 line-clamp-2 flex-1 text-sm text-stone-600">{item.description}</p>

        <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3 text-xs font-semibold text-emerald-800">
          <span>{isClaimed ? 'View status' : 'Free · View details'}</span>
          <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
        </div>
      </div>
    </Link>
  );
}
