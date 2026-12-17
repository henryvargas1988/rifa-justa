import { render, screen } from '@testing-library/react';
import App from './App';

describe('App base', () => {
  it('renderiza el título RifaJusta y su subtítulo', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'RifaJusta' })).toBeInTheDocument();
    expect(screen.getByText('Sorteo equilibrado de equipos')).toBeInTheDocument();
  });
});
