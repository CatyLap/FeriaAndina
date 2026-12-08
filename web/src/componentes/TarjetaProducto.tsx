import type { Producto } from '../store/catalogoSlice';
import estilos from './TarjetaProducto.module.css';

const formatoPesos = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });

interface PropsTarjetaProducto {
  producto: Producto;
}

/** Tarjeta de un producto del catálogo: nombre, precio en pesos y stock (o «Sin stock»). */
export default function TarjetaProducto({ producto }: PropsTarjetaProducto) {
   const sinStock = producto.stock === 0;

  return (
    <article className={estilos.tarjeta}>
      <h2 className={estilos.nombre}>{producto.nombre}</h2>
      <p className={estilos.precio}>{formatoPesos.format(producto.precio)}</p>
      {sinStock ? (
        <p className={estilos.sinStock}>Sin stock</p>
      ) : (
        <p className={estilos.stock}>Stock: {producto.stock}</p>
      )}
    </article>
  );
}
