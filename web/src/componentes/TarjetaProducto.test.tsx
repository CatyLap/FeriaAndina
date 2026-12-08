import { render, screen } from '@testing-library/react';
import type { Producto } from '../store/catalogoSlice';
import TarjetaProducto from './TarjetaProducto';

const dulce: Producto = { id: 21, nombre: 'Dulce de cayote', precio: 3500, stock: 20 };

describe('TarjetaProducto', () => {
  it('muestra el nombre, el precio en pesos argentinos y el stock', () => {
    render(<TarjetaProducto producto={dulce} />);

    expect(screen.getByRole('heading', { name: 'Dulce de cayote' })).toBeInTheDocument();
    // Intl separa «$» del número con un espacio no separable: por eso \s*.
    expect(screen.getByText(/^\$\s*3\.500,00$/)).toBeInTheDocument();
    expect(screen.getByText('Stock: 20')).toBeInTheDocument();
    expect(screen.queryByText('Sin stock')).not.toBeInTheDocument();
  });

  it('muestra «Sin stock» cuando el stock es 0', () => {
    render(<TarjetaProducto producto={{ ...dulce, nombre: 'Papa andina', stock: 0 }} />);

    expect(screen.getByRole('heading', { name: 'Papa andina' })).toBeInTheDocument();
    expect(screen.getByText('Sin stock')).toBeInTheDocument();
    expect(screen.queryByText(/Stock: 0/)).not.toBeInTheDocument();
  });

  it('muestra los centavos del precio', () => {
    render(<TarjetaProducto producto={{ ...dulce, precio: 4200.5 }} />);

    expect(screen.getByText(/^\$\s*4\.200,50$/)).toBeInTheDocument();
  });
});
