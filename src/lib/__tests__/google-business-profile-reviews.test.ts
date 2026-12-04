/** @jest-environment node */

import { getBusinessReviews } from '@/lib/google-business-profile';

it('requests reply metadata and distinguishes answered from pending reviews', async () => {
  const request = jest.spyOn(global, 'fetch').mockResolvedValue(Response.json({
    reviews: [
      { name: 'accounts/a/locations/l/reviews/replied', starRating: 'FIVE', reviewReply: { comment: 'Gracias' } },
      { name: 'accounts/a/locations/l/reviews/pending', starRating: 'FIVE' },
    ],
  }));

  try {
    const result = await getBusinessReviews('test-token', 'accounts/a', 'accounts/a/locations/l');
    const url = new URL(String(request.mock.calls[0][0]));
    expect(url.searchParams.get('readMask')?.split(',')).toContain('reviewReply');
    expect(result.reviews.map(({ hasReply }) => hasReply)).toEqual([true, false]);
  } finally {
    request.mockRestore();
  }
});
