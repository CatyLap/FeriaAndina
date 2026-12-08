import { render, screen } from '@testing-library/react';
import App from './App';

it('muestra el título de la feria', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: 'Feria Andina' })).toBeInTheDocument();
});
