import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import App from './App';
import { store } from './store';

// App incluye el Catalogo, que pide productos: se simula fetch para no depender de la API.
beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() =>
      Promise.resolve(
        new Response(JSON.stringify({ pagina: 1, productos: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    ),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

it('muestra el título de la feria', async () => {
  render(
    <Provider store={store}>
      <App />
    </Provider>,
  );
  expect(screen.getByRole('heading', { name: 'Feria Andina' })).toBeInTheDocument();
  // Se espera a que termine la carga para no dejar actualizaciones pendientes.
  expect(
    await screen.findByText('Esta cooperativa todavía no tiene productos.'),
  ).toBeInTheDocument();
});
