jest.mock('@/lib/db', () => ({
  __esModule: true,
  default: {
    business: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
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

jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(() => ({
    storage: {
      from: jest.fn(() => ({
        remove: jest.fn(async () => ({ error: null })),
      })),
    },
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
  getBusinesses,
  getBusinessForDashboard,
  getDashboardBusinessData,
  getBusinessBySlug,
  updateBusiness,
} from '@/actions/business';
import { deleteBusinessPhoto } from '@/actions/store-locator';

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

  it('uses a minimal list contract without JSON fields', async () => {
    prismaMock.business.findMany.mockResolvedValue([
      {
        id: 'business-1',
        name: 'Café Revly',
        slug: 'cafe-revly',
        image: 'https://cdn.example/logo.png',
        googleLink: 'https://example.com/google',
        _count: { customers: 2 },
      },
    ]);

    const result = await getBusinesses();

    expect(result).toEqual([
      expect.objectContaining({ id: 'business-1', name: 'Café Revly', _count: { customers: 2 } }),
    ]);
    expect(JSON.stringify(result)).not.toContain('internalToken');
    expect(JSON.stringify(result)).not.toContain('path');
    expect(prismaMock.business.findMany).toHaveBeenCalledWith({
      where: { userId: 'user-a' },
      select: {
        id: true,
        name: true,
        slug: true,
        image: true,
        googleLink: true,
        _count: { select: { customers: true } },
      },
    });
  });

  it('sanitizes the dashboard DTO for both dashboard actions', async () => {
    const storedBusiness = {
      id: 'business-1',
      name: 'Café Revly',
      slug: 'cafe-revly',
      image: null,
      googleLink: null,
      loyaltyEnabled: true,
      address: 'Calle Mayor 1',
      latitude: 40.1,
      longitude: -3.7,
      openingHours: {
        mode: 'hours',
        days: [{ day: 0, closed: false, slots: [{ open: '09:00', close: '17:00' }], privateField: 'no' }],
        privateField: 'no',
      },
      photos: [{ url: 'https://cdn.example/photo.jpg', path: 'business-1/private.jpg' }],
      reservationConfig: {
        enabled: true,
        slotIntervalMinutes: 30,
        maxPartySize: 8,
        maxAdvanceDays: 30,
        internalToken: 'no',
      },
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      _count: { customers: 3 },
      googleBusinessAccessToken: 'no',
    };
    prismaMock.business.findFirst.mockResolvedValue(storedBusiness);

    const dashboard = await getBusinessForDashboard('business-1');
    expect(dashboard).toMatchObject({
      id: 'business-1',
      openingHours: {
        mode: 'hours',
        days: expect.arrayContaining([
          { day: 0, closed: false, slots: [{ open: '09:00', close: '17:00' }] },
        ]),
      },
      photos: [{ url: 'https://cdn.example/photo.jpg' }],
      reservationConfig: {
        enabled: true,
        slotIntervalMinutes: 30,
        maxPartySize: 8,
        maxAdvanceDays: 30,
      },
    });
    expect(JSON.stringify(dashboard)).not.toContain('privateField');
    expect(JSON.stringify(dashboard)).not.toContain('private.jpg');
    expect(JSON.stringify(dashboard)).not.toContain('internalToken');
    expect(JSON.stringify(dashboard)).not.toContain('googleBusinessAccessToken');

    prismaMock.business.findFirst.mockResolvedValueOnce(storedBusiness);
    prismaMock.business.findFirst.mockResolvedValueOnce(storedBusiness);
    const dashboardData = await getDashboardBusinessData('business-1');
    expect(dashboardData.business).toEqual(dashboard);
    expect(dashboardData.features).toEqual([]);
    expect(prismaMock.business.findFirst).toHaveBeenLastCalledWith({
      where: { id: 'business-1', userId: 'user-a' },
      select: {
        ...{
          id: true,
          name: true,
          slug: true,
          image: true,
          googleLink: true,
          loyaltyEnabled: true,
          address: true,
          latitude: true,
          longitude: true,
          openingHours: true,
          photos: true,
          reservationConfig: true,
          createdAt: true,
        },
        _count: { select: { customers: true } },
      },
    });
  });

  it('keeps ownership checks on dashboard reads', async () => {
    prismaMock.business.findFirst.mockReset();
    prismaMock.business.findFirst.mockResolvedValue(null);

    expect(await getBusinessForDashboard('other-business')).toBeNull();
    expect(prismaMock.business.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'other-business', userId: 'user-a' } }),
    );
  });

  it('resolves storage paths on the server and returns no internal path', async () => {
    prismaMock.business.findFirst.mockResolvedValue({
      photos: [{ url: 'https://cdn.example/owned.jpg', path: 'business-1/owned.jpg' }],
    });
    prismaMock.business.update.mockResolvedValue({});

    const result = await deleteBusinessPhoto('business-1', 'https://cdn.example/owned.jpg');

    expect(result).toEqual({ success: true, photos: [] });
    expect(JSON.stringify(result)).not.toContain('path');
    expect(prismaMock.business.update).toHaveBeenCalledWith({
      where: { id: 'business-1' },
      data: { photos: [] },
    });
    const adminClientMock = jest.requireMock('@supabase/supabase-js').createClient;
    const storageClient = adminClientMock.mock.results.at(-1)?.value;
    const bucket = storageClient.storage.from.mock.results.at(-1)?.value;
    expect(bucket.remove).toHaveBeenCalledWith(['business-1/owned.jpg']);
  });

  it('rejects URL tampering and never deletes an unrelated storage object', async () => {
    prismaMock.business.findFirst.mockResolvedValue({
      photos: [{ url: 'https://cdn.example/owned.jpg', path: 'business-1/owned.jpg' }],
    });

    const result = await deleteBusinessPhoto('business-1', 'https://cdn.example/other.jpg');

    expect(result).toEqual({ success: false, error: 'La foto ya no existe' });
    expect(prismaMock.business.update).not.toHaveBeenCalled();
  });

  it('rejects cross-tenant photo deletion before reading storage paths', async () => {
    prismaMock.business.findFirst.mockResolvedValue(null);

    const result = await deleteBusinessPhoto('business-owned-by-someone-else', 'https://cdn.example/owned.jpg');

    expect(result).toEqual({ success: false, error: 'Negocio no encontrado' });
    expect(prismaMock.business.update).not.toHaveBeenCalled();
  });
});
