import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import SearchPage from '../pages/SearchPage';

describe('SearchPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  test('queries /api/secondchance/search with selected category and renders matching items', async () => {
    const user = userEvent.setup();
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => [
        {
          id: 'sc-101',
          name: 'Nordic Oak Coffee Table',
          category: 'Furniture',
          condition: 'Like New',
          age_years: 1,
          description: 'Solid oak coffee table.',
          image: '/images/coffee-table.svg',
          status: 'available',
        },
      ],
    });

    render(
      <MemoryRouter>
        <SearchPage />
      </MemoryRouter>
    );

    await user.selectOptions(screen.getByLabelText(/Category/i), 'Furniture');
    await user.click(screen.getByRole('button', { name: /Search Items/i }));

    await waitFor(() => {
      expect(screen.getByText('Nordic Oak Coffee Table')).toBeInTheDocument();
    });
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/secondchance/search?category=Furniture'),
      expect.any(Object)
    );
  });

  test('shows empty state when no items match search criteria', async () => {
    const user = userEvent.setup();
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => [],
    });

    render(
      <MemoryRouter>
        <SearchPage />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/Keyword/i), 'UnicornLamp');
    await user.click(screen.getByRole('button', { name: /Search Items/i }));

    await waitFor(() => {
      expect(screen.getByText(/No items matched your search criteria/i)).toBeInTheDocument();
    });
  });
});
