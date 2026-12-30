import { useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { API_ENDPOINTS, ITEM_CATEGORIES, ITEM_CONDITIONS } from '../constants/appConstants';
import { apiClient } from '../services/apiClient';
import ItemCard from '../components/ItemCard';
import LoadingSpinner from '../components/LoadingSpinner';

export default function SearchPage() {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [condition, setCondition] = useState('');
  const [ageYears, setAgeYears] = useState('5');
  const [results, setResults] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSearch = async (event) => {
    event.preventDefault();
    setIsLoading(true);
    setError('');

    const params = new URLSearchParams();
    if (name.trim()) params.set('name', name.trim());
    if (category) params.set('category', category);
    if (condition) params.set('condition', condition);
    if (ageYears) params.set('age_years', ageYears);

    try {
      const data = await apiClient.get(`${API_ENDPOINTS.SEARCH}?${params.toString()}`);
      setResults(Array.isArray(data) ? data : []);
      setHasSearched(true);
    } catch (err) {
      setError(err.message || 'Search request failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setName('');
    setCategory('');
    setCondition('');
    setAgeYears('5');
    setResults([]);
    setHasSearched(false);
    setError('');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-extrabold tracking-tight text-forest-950">Find Items</h1>
        <p className="mt-1.5 text-sm text-stone-600">
          Filter available household goods by keyword, category, condition, and maximum age.
        </p>
      </div>

      <form
        onSubmit={handleSearch}
        className="mt-8 grid gap-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm md:grid-cols-2 lg:grid-cols-4"
      >
        <div>
          <label htmlFor="search-name" className="block text-xs font-semibold uppercase tracking-wide text-stone-500">
            Keyword
          </label>
          <input
            id="search-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Table, Kettle, Lamp"
            className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-100"
          />
        </div>

        <div>
          <label htmlFor="search-category" className="block text-xs font-semibold uppercase tracking-wide text-stone-500">
            Category
          </label>
          <select
            id="search-category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-100"
          >
            <option value="">All Categories</option>
            {ITEM_CATEGORIES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="search-condition" className="block text-xs font-semibold uppercase tracking-wide text-stone-500">
            Condition
          </label>
          <select
            id="search-condition"
            value={condition}
            onChange={(event) => setCondition(event.target.value)}
            className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-100"
          >
            <option value="">Any Condition</option>
            {ITEM_CONDITIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="search-age" className="block text-xs font-semibold uppercase tracking-wide text-stone-500">
            Max Age: {ageYears} yr{ageYears === '1' ? '' : 's'}
          </label>
          <input
            id="search-age"
            type="range"
            min="0.5"
            max="10"
            step="0.5"
            value={ageYears}
            onChange={(event) => setAgeYears(event.target.value)}
            className="mt-3 w-full accent-emerald-800"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 md:col-span-2 lg:col-span-4">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-full bg-emerald-800 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-900"
          >
            <Search className="h-4 w-4" />
            Search Items
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 rounded-full border border-stone-300 px-5 py-2.5 text-sm font-semibold text-stone-700 transition hover:bg-stone-100"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>
        </div>
      </form>

      {isLoading && <LoadingSpinner label="Searching items..." />}

      {!isLoading && error && (
        <div className="mt-8 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
          {error}
        </div>
      )}

      {!isLoading && !error && hasSearched && (
        <div className="mt-8">
          <p className="mb-4 text-sm font-semibold text-stone-600">
            Found {results.length} matching item{results.length === 1 ? '' : 's'}
          </p>
          {results.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
              No items matched your search criteria. Try broadening your filters.
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {results.map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
