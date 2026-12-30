import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock, MessageSquarePlus, Star, Tag, Trash2 } from 'lucide-react';
import { API_ENDPOINTS, CONDITION_BADGE_STYLES } from '../constants/appConstants';
import { apiClient, resolveImageUrl } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';
import SentimentBadge from '../components/SentimentBadge';

export default function DetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  const [item, setItem] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError('');

    apiClient
      .get(`${API_ENDPOINTS.ITEMS}/${id}`)
      .then((data) => {
        if (active) setItem(data);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Item not found.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleClaim = async () => {
    setActionMessage('');
    setActionError('');
    try {
      const updated = await apiClient.post(`${API_ENDPOINTS.ITEMS}/${id}/claim`);
      setItem(updated);
      setActionMessage('Item claimed successfully! Reach out to arrange pickup.');
    } catch (err) {
      setActionError(err.message);
    }
  };

  const handleDelete = async () => {
    setActionMessage('');
    setActionError('');
    try {
      await apiClient.delete(`${API_ENDPOINTS.ITEMS}/${id}`);
      navigate('/items');
    } catch (err) {
      setActionError(err.message);
    }
  };

  const handleReviewSubmit = async (event) => {
    event.preventDefault();
    setActionMessage('');
    setActionError('');
    setIsSubmittingReview(true);

    try {
      const response = await apiClient.post(`${API_ENDPOINTS.ITEMS}/${id}/reviews`, {
        rating: Number(rating),
        comment,
      });
      setItem(response.item);
      setComment('');
      setActionMessage(`Review added with ${response.review.sentiment} sentiment.`);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  if (isLoading) return <LoadingSpinner label="Loading item details..." />;

  if (error || !item) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <p className="text-lg font-bold text-stone-800">{error || 'Item not found.'}</p>
        <Link to="/items" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-emerald-800">
          <ArrowLeft className="h-4 w-4" />
          Back to listings
        </Link>
      </div>
    );
  }

  const isClaimed = item.status === 'claimed';
  const conditionStyle =
    CONDITION_BADGE_STYLES[item.condition] || 'bg-stone-100 text-stone-700 border-stone-200';
  const reviews = Array.isArray(item.reviews) ? item.reviews : [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link to="/items" className="inline-flex items-center gap-2 text-sm font-semibold text-stone-600 hover:text-emerald-800">
        <ArrowLeft className="h-4 w-4" />
        Back to listings
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm">
            <img
              src={resolveImageUrl(item.image)}
              alt={item.name}
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        </div>

        <div className="flex flex-col lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${conditionStyle}`}>
              {item.condition}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-700">
              <Tag className="h-3.5 w-3.5 text-emerald-700" />
              {item.category}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                isClaimed ? 'bg-stone-900 text-white' : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {isClaimed ? 'Claimed' : 'Available Free'}
            </span>
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-forest-950">{item.name}</h1>

          <p className="mt-4 text-base leading-relaxed text-stone-600">{item.description}</p>

          <dl className="mt-6 grid grid-cols-2 gap-4 rounded-2xl border border-stone-200 bg-white p-4 text-sm">
            <div>
              <dt className="flex items-center gap-1 text-xs font-semibold uppercase text-stone-400">
                <Clock className="h-3.5 w-3.5" />
                Age
              </dt>
              <dd className="mt-1 font-semibold text-stone-800">
                {item.age_years} years ({item.age_days} days)
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase text-stone-400">Revision</dt>
              <dd className="mt-1 font-semibold text-stone-800">v{item.version || 1}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs font-semibold uppercase text-stone-400">Shared By</dt>
              <dd className="mt-1 font-semibold text-stone-800">{item.ownerEmail || 'Community Member'}</dd>
            </div>
            {isClaimed && (
              <div className="col-span-2">
                <dt className="text-xs font-semibold uppercase text-stone-400">Claimed By</dt>
                <dd className="mt-1 font-semibold text-emerald-800">{item.claimedBy}</dd>
              </div>
            )}
          </dl>

          {actionMessage && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
              {actionMessage}
            </div>
          )}
          {actionError && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
              {actionError}
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            {isAuthenticated ? (
              <>
                <button
                  type="button"
                  disabled={isClaimed}
                  onClick={handleClaim}
                  className="inline-flex items-center gap-2 rounded-full bg-emerald-800 px-6 py-3 text-sm font-bold text-white transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:bg-stone-300"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {isClaimed ? 'Already Claimed' : 'Claim This Item'}
                </button>
                {user?.email && item.ownerEmail === user.email && (
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="inline-flex items-center gap-2 rounded-full border border-rose-300 bg-white px-5 py-3 text-sm font-semibold text-rose-700 transition hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete Listing
                  </button>
                )}
              </>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-full bg-emerald-800 px-6 py-3 text-sm font-bold text-white transition hover:bg-emerald-900"
              >
                Sign In to Claim or Review
              </Link>
            )}
          </div>
        </div>
      </div>

      <section className="mt-12 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-extrabold text-forest-950">
            Community Reviews ({reviews.length})
          </h2>
          <span className="text-xs font-medium text-stone-500">
            Automatically analyzed with SecondChance NLP sentiment service
          </span>
        </div>

        {isAuthenticated && (
          <form onSubmit={handleReviewSubmit} className="mt-6 grid gap-4 rounded-2xl bg-[#faf8f5] p-5">
            <div className="flex flex-wrap items-center gap-4">
              <label htmlFor="review-rating" className="text-sm font-semibold text-stone-700">
                Rating
              </label>
              <select
                id="review-rating"
                value={rating}
                onChange={(event) => setRating(event.target.value)}
                className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-sm"
              >
                {[5, 4, 3, 2, 1].map((value) => (
                  <option key={value} value={value}>
                    {value} Star{value === 1 ? '' : 's'}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              rows={3}
              required
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="Share feedback on condition, pickup, or quality..."
              className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-100"
            />
            <div>
              <button
                type="submit"
                disabled={isSubmittingReview}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-800 px-5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-900 disabled:opacity-60"
              >
                <MessageSquarePlus className="h-4 w-4" />
                {isSubmittingReview ? 'Submitting...' : 'Post Review'}
              </button>
            </div>
          </form>
        )}

        <div className="mt-6 space-y-4">
          {reviews.length === 0 ? (
            <p className="text-sm text-stone-500">No reviews yet. Be the first to share feedback.</p>
          ) : (
            reviews.map((review) => (
              <article key={review.reviewId} className="rounded-2xl border border-stone-100 bg-[#faf8f5] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-stone-900">{review.author}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-amber-400" />
                      {review.rating}/5
                    </span>
                  </div>
                  <SentimentBadge sentiment={review.sentiment} score={review.sentimentScore} />
                </div>
                <p className="mt-2 text-sm text-stone-700">{review.comment}</p>
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
