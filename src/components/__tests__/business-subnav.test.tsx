import { render, screen } from '@testing-library/react';
import { usePathname } from 'next/navigation';
import BusinessSubnav from '@/components/business-subnav';

jest.mock('next/navigation', () => ({ usePathname: jest.fn() }));

it.each([
  ['/business/demo', 'Resumen'],
  ['/business/demo/reputacion', 'Reputación'],
  ['/business/demo/clientes/otro', 'Clientes'],
])('only marks the current section for %s', (pathname, name) => {
  jest.mocked(usePathname).mockReturnValue(pathname);
  render(<BusinessSubnav businessId="demo" />);

  const active = screen.getAllByRole('link', { current: 'page' });
  expect(active).toHaveLength(1);
  expect(active[0]).toHaveAccessibleName(name);
});
