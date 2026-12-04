import { render, screen, within } from '@testing-library/react';
import { getCustomerSummary } from '@/actions/customers';
import { getBusinessGoogleReviews, getBusinessProfileStatus } from '@/actions/google-reviews';
import BusinessSummary from '@/components/business-summary';

jest.mock('@/actions/customers', () => ({ getCustomerSummary: jest.fn() }));
jest.mock('@/actions/google-reviews', () => ({
  getBusinessGoogleReviews: jest.fn(),
  getBusinessProfileStatus: jest.fn(),
}));
jest.mock('@/components/business-context', () => ({
  useBusiness: () => ({ id: 'demo', business: { address: 'Calle Mayor', openingHours: {} }, loading: false }),
}));

it('shows three rating rings and marks Places results as a sample', async () => {
  jest.mocked(getCustomerSummary).mockResolvedValue({
    total: 4, pending: 0, invited: 1, completed: 3, redeemedThisMonth: 2,
  });
  jest.mocked(getBusinessProfileStatus).mockResolvedValue({ connected: true });
  jest.mocked(getBusinessGoogleReviews).mockResolvedValue({
    name: 'Café',
    placeId: 'demo',
    rating: 3.5,
    userRatingsTotal: 10,
    source: 'google-places',
    reviews: [5, 5, 3, 1].map((rating) => ({
      rating, authorName: 'Cliente', text: '', time: 1700000000,
      relativeTimeDescription: '', profilePhotoUrl: '',
    })),
  });

  render(<BusinessSummary />);

  const chart = within((await screen.findByText('4 reseñas analizadas · últimas disponibles en Google')).closest('[data-slot="card"]') as HTMLElement);
  expect(chart.getByText('50%')).toBeInTheDocument();
  expect(chart.getAllByText('25%')).toHaveLength(2);
  expect(chart.getAllByRole('img', { hidden: true })).toHaveLength(3);
  expect(chart.getByRole('link', { name: 'Ver reseñas' })).toHaveAttribute('href', '/business/demo/reputacion');
});
