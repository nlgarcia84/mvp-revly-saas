jest.mock('@/lib/db', () => ({
  __esModule: true,
  default: {
    business: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  },
}));

jest.mock('@/lib/supabase/server', () => ({
  createClient: jest.fn(async () => ({
    auth: { getUser: jest.fn(async () => ({ data: { user: { id: 'user-a' } } })) },
  })),
}));

jest.mock('@/lib/google-places', () => ({
  resolveShortUrl: jest.fn(async (url: string) => url),
}));

jest.mock('@/lib/subscription', () => ({
  canCreateBusiness: jest.fn(async () => ({ allowed: true, limit: 1 })),
  getPlan: jest.fn(async () => ({ features: [], plan: 'free' })),
}));

jest.mock('@/lib/public-customer-access', () => ({
  requestEmailChallenge: jest.fn(),
}));

jest.mock('@/lib/notifications', () => ({
  notifyCustomerRegistered: jest.fn(),
  scheduleReviewRequest: jest.fn(),
}));

import {
  createBusiness,
  getBusinessBySlug,
  updateBusiness,
} from '@/actions/business';

const prismaMock = jest.requireMock('@/lib/db').default;

describe('Business privacy contracts', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns only sanitized public fields for a slug page', async () => {
    prismaMock.business.findUnique.mockResolvedValue({
      name: 'Café Revly',
      slug: 'cafe-revly',
      address: 'Calle Mayor 1',
      latitude: 40.1,
      longitude: -3.7,
      openingHours: {
        mode: 'hours',
        days: [
          {
            day: 0,
            closed: false,
            slots: [{ open: '09:00', close: '17:00' }],
            internalNote: 'must not cross the boundary',
          },
        ],
        privateField: 'must not cross the boundary',
      },
      photos: [
        {
          url: 'https://cdn.example/photo.jpg',
          path: 'business-id/private-path.jpg',
          internalToken: 'must not cross the boundary',
        },
      ],
      reservationConfig: {
        enabled: true,
        slotIntervalMinutes: 30,
        maxPartySize: 8,
        maxAdvanceDays: 30,
        internalToken: 'must not cross the boundary',
      },
      googleBusinessAccessToken: 'must not cross the boundary',
      googleBusinessRefreshToken: 'must not cross the boundary',
      userId: 'must not cross the boundary',
    });

    const result = await getBusinessBySlug('cafe-revly');

    expect(result).toEqual({
      name: 'Café Revly',
      slug: 'cafe-revly',
      address: 'Calle Mayor 1',
      latitude: 40.1,
      longitude: -3.7,
      openingHours: {
        mode: 'hours',
        days: [
          { day: 0, closed: false, slots: [{ open: '09:00', close: '17:00' }] },
          { day: 1, closed: true, slots: [] },
          { day: 2, closed: true, slots: [] },
          { day: 3, closed: true, slots: [] },
          { day: 4, closed: true, slots: [] },
          { day: 5, closed: true, slots: [] },
          { day: 6, closed: true, slots: [] },
        ],
      },
      photos: [{ url: 'https://cdn.example/photo.jpg' }],
      reservationConfig: {
        enabled: true,
        slotIntervalMinutes: 30,
        maxPartySize: 8,
        maxAdvanceDays: 30,
      },
    });

    expect(result).not.toHaveProperty('googleBusinessAccessToken');
    expect(result).not.toHaveProperty('googleBusinessRefreshToken');
    expect(result).not.toHaveProperty('userId');
    expect(result?.photos[0]).not.toHaveProperty('path');
    expect(result?.reservationConfig).not.toHaveProperty('internalToken');

    expect(prismaMock.business.findUnique).toHaveBeenCalledWith({
      where: { slug: 'cafe-revly' },
      select: {
        name: true,
        slug: true,
        address: true,
        latitude: true,
        longitude: true,
        openingHours: true,
        photos: true,
        reservationConfig: true,
      },
    });
  });

  it('returns only the identifier required by the create flow', async () => {
    prismaMock.business.findUnique.mockResolvedValueOnce(null);
    prismaMock.business.create.mockResolvedValue({ id: 'business-1' });

    const result = await createBusiness({ name: 'Café Revly' });

    expect(result).toEqual({ id: 'business-1' });
    expect(prismaMock.business.create).toHaveBeenCalledWith(
      expect.objectContaining({ select: { id: true } }),
    );
  });

  it('does not return the updated Business record to the client', async () => {
    prismaMock.business.findFirst.mockResolvedValue({
      id: 'business-1',
      slug: 'cafe-revly',
    });
    prismaMock.business.update.mockResolvedValue({ id: 'business-1' });

    const result = await updateBusiness('business-1', {
      name: 'Café Revly',
      googleLink: '',
      slug: 'cafe-revly',
      emailTemplate: '',
    });

    expect(result).toEqual({ id: 'business-1' });
    expect(prismaMock.business.update).toHaveBeenCalledWith(
      expect.objectContaining({ select: { id: true } }),
    );
    expect(prismaMock.business.findFirst).toHaveBeenCalledWith({
      where: { id: 'business-1', userId: 'user-a' },
    });
  });
});
