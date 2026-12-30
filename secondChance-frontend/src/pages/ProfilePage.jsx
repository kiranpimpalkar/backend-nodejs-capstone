import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user, updateProfile, logout } = useAuth();
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async (event) => {
    event.preventDefault();
    setStatusMessage('');
    setError('');
    setIsSaving(true);

    try {
      await updateProfile({
        email: user.email,
        firstName,
        lastName,
      });
      setStatusMessage('Profile updated and session refreshed.');
    } catch (err) {
      setError(err.message || 'Unable to update profile.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <div className="rounded-3xl border border-stone-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-extrabold text-forest-950">Your Profile</h1>
        <p className="mt-1 text-sm text-stone-500">{user?.email}</p>

        <form onSubmit={handleSave} className="mt-6 space-y-4">
          {statusMessage && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
              {statusMessage}
            </div>
          )}
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="profile-first" className="block text-sm font-semibold text-stone-700">
              First Name
            </label>
            <input
              id="profile-first"
              required
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="profile-last" className="block text-sm font-semibold text-stone-700">
              Last Name
            </label>
            <input
              id="profile-last"
              required
              value={lastName}
              onChange={(event) => setLastName(event.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-full bg-emerald-800 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-900 disabled:opacity-60"
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
            <button
              type="button"
              onClick={logout}
              className="rounded-full border border-stone-300 px-5 py-2.5 text-sm font-semibold text-stone-700 transition hover:bg-stone-100"
            >
              Sign Out
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
