import { render, screen, fireEvent } from '@testing-library/react';
import Navbar from '../navbar';

// Mock de la Server Action signOut para evitar que intente conectarse a Supabase
jest.mock('@/actions/auth', () => ({
  signOut: jest.fn(),
}));

describe('Navbar', () => {
  it('renders the Revly brand name', () => {
    render(<Navbar onMenuToggle={jest.fn()} />);
    expect(screen.getByText('Revly')).toBeInTheDocument();
  });

  it('renders the sign out button', () => {
    render(<Navbar onMenuToggle={jest.fn()} />);
    expect(
      screen.getByRole('button', { name: /cerrar sesión/i }),
    ).toBeInTheDocument();
  });

  // ─── Interacciones ──────────────────────────

  it('calls onMenuToggle when hamburger button is clicked', () => {
    // El botón hamburguesa debe disparar el callback onMenuToggle
    const onMenuToggle = jest.fn();
    render(<Navbar onMenuToggle={onMenuToggle} />);
    fireEvent.click(screen.getByLabelText('Abrir menú'));
    expect(onMenuToggle).toHaveBeenCalledTimes(1);
  });

  it('exposes the expanded mobile navigation state', () => {
    render(<Navbar mobileOpen onMenuToggle={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'Cerrar menú' })).toHaveAttribute('aria-expanded', 'true');
  });
});
