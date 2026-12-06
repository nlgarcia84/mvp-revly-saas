import { getReviewUrl } from '@/lib/google-review-url';

describe('getReviewUrl', () => {
  it.each([
    ['https://g.page/r/AbC_123/review?utm_source=qr', 'https://g.page/r/AbC_123/review'],
    ['https://search.google.com/local/writereview?placeid=ChIJ123', 'https://search.google.com/local/writereview?placeid=ChIJ123'],
    ['https://www.google.com/maps/place/?q=place_id:ChIJ123', 'https://search.google.com/local/writereview?placeid=ChIJ123'],
  ])('returns a direct Google review URL from %s', (input, expected) => {
    expect(getReviewUrl(input)).toBe(expected);
  });

  it.each([
    undefined,
    'javascript:alert(1)',
    'https://g.page.example/r/AbC_123/review',
    'https://g.page/user@other-site',
    'https://search.google.com/local/writereview',
    'https://www.google.com/maps/place/?q=cafe',
  ])('leaves the QR unavailable for %s', (input) => {
    expect(getReviewUrl(input)).toBeNull();
  });
});
