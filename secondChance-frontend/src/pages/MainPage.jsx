import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle } from 'lucide-react';
import { API_ENDPOINTS, ITEM_CATEGORIES } from '../constants/appConstants';
import { apiClient } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import ItemCard from '../components/ItemCard';
import LoadingSpinner from '../components/LoadingSpinner';

export default function MainPage() {
  const { isAuthenticated } = useAuth();
  const [items, setItems] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError('');

    apiClient
      .get(API_ENDPOINTS.ITEMS)
      .then((data) => {
        if (active) {
          setItems(Array.isArray(data) ? data : []);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Unable to load items right now.');
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'All') {
      return items;
    }
    return items.filter((item) => item.category === selectedCategory);
  }, [items, selectedCategory]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-forest-950">Community Listings</h1>
          <p className="mt-1.5 text-sm text-stone-600">
            Browse {items.length} free household item{items.length === 1 ? '' : 's'} shared by neighbors.
          </p>
        </div>
        <Link
          to={isAuthenticated ? '/items/new' : '/register'}
          className="inline-flex items-center gap-2 rounded-full bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-900"
        >
          <PlusCircle className="h-4 w-4" />
          {isAuthenticated ? 'Give an Item' : 'Sign Up to Share'}
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {['All', ...ITEM_CATEGORIES].map((category) => {
          const isActive = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                isActive
                  ? 'border-emerald-800 bg-emerald-800 text-white'
                  : 'border-stone-200 bg-white text-stone-700 hover:border-emerald-400 hover:text-emerald-900'
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {isLoading && <LoadingSpinner label="Loading household items..." />}

      {!isLoading && error && (
        <div className="mt-8 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
          {error}
        </div>
      )}

      {!isLoading && !error && filteredItems.length === 0 && (
        <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-10 text-center">
          <p className="text-base font-semibold text-stone-800">No items in this category yet.</p>
          <p className="mt-1 text-sm text-stone-500">Try another filter or be the first to share one.</p>
        </div>
      )}

      {!isLoading && !error && filteredItems.length > 0 && (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredItems.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
