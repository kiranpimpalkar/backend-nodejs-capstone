import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UploadCloud } from 'lucide-react';
import { API_ENDPOINTS, ITEM_CATEGORIES, ITEM_CONDITIONS } from '../constants/appConstants';
import { apiClient } from '../services/apiClient';

export default function AddItemPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [category, setCategory] = useState(ITEM_CATEGORIES[0]);
  const [condition, setCondition] = useState(ITEM_CONDITIONS[1]);
  const [ageYears, setAgeYears] = useState('1');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError('');

    const formData = new FormData();
    formData.append('name', name);
    formData.append('category', category);
    formData.append('condition', condition);
    formData.append('age_years', ageYears);
    formData.append('description', description);
    if (file) {
      formData.append('file', file);
    }

    try {
      const created = await apiClient.post(API_ENDPOINTS.ITEMS, formData);
      navigate(`/items/${created.id}`);
    } catch (err) {
      setError(err.message || 'Could not publish item.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold tracking-tight text-forest-950">Give an Item</h1>
      <p className="mt-1.5 text-sm text-stone-600">
        List a household item for free and help a neighbor put it to good use.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="item-name" className="block text-sm font-semibold text-stone-700">
            Item Name
          </label>
          <input
            id="item-name"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Wooden Bookshelf"
            className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-100"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="item-category" className="block text-sm font-semibold text-stone-700">
              Category
            </label>
            <select
              id="item-category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm"
            >
              {ITEM_CATEGORIES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="item-condition" className="block text-sm font-semibold text-stone-700">
              Condition
            </label>
            <select
              id="item-condition"
              value={condition}
              onChange={(event) => setCondition(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm"
            >
              {ITEM_CONDITIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="item-age" className="block text-sm font-semibold text-stone-700">
              Age (years)
            </label>
            <input
              id="item-age"
              type="number"
              min="0"
              step="0.1"
              required
              value={ageYears}
              onChange={(event) => setAgeYears(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label htmlFor="item-description" className="block text-sm font-semibold text-stone-700">
            Description
          </label>
          <textarea
            id="item-description"
            required
            rows={4}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Describe condition, dimensions, and pickup details..."
            className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-100"
          />
        </div>

        <div>
          <label htmlFor="item-file" className="block text-sm font-semibold text-stone-700">
            Photo (optional · JPEG, PNG, or WebP, max 5 MB)
          </label>
          <label
            htmlFor="item-file"
            className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-stone-300 bg-[#faf8f5] px-4 py-6 text-center transition hover:border-emerald-500"
          >
            <UploadCloud className="h-7 w-7 text-emerald-700" />
            <span className="mt-2 text-sm font-medium text-stone-700">
              {file ? file.name : 'Click to upload an item photo'}
            </span>
            <input
              id="item-file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => setFile(event.target.files?.[0] || null)}
              className="sr-only"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-full bg-emerald-800 px-6 py-3 text-sm font-bold text-white transition hover:bg-emerald-900 disabled:opacity-60"
        >
          {isSubmitting ? 'Publishing...' : 'Publish Free Listing'}
        </button>
      </form>
    </div>
  );
}
