export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export const STORAGE_KEYS = {
  AUTH_TOKEN: 'secondchance_auth_token',
  USER_PROFILE: 'secondchance_user_profile',
};

export const API_ENDPOINTS = {
  ITEMS: '/api/secondchance/items',
  SEARCH: '/api/secondchance/search',
  AUTH_REGISTER: '/api/secondchance/auth/register',
  AUTH_LOGIN: '/api/secondchance/auth/login',
  AUTH_UPDATE: '/api/secondchance/auth/update',
  AUTH_ME: '/api/secondchance/auth/me',
};

export const ITEM_CATEGORIES = [
  'Furniture',
  'Kitchen',
  'Electronics',
  'Appliances',
  'Home Decor',
  'Books',
  'Toys',
  'Clothing',
];

export const ITEM_CONDITIONS = ['New', 'Like New', 'Good', 'Older'];

export const CONDITION_BADGE_STYLES = {
  New: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  'Like New': 'bg-teal-100 text-teal-800 border-teal-200',
  Good: 'bg-amber-100 text-amber-800 border-amber-200',
  Older: 'bg-stone-200 text-stone-700 border-stone-300',
};
