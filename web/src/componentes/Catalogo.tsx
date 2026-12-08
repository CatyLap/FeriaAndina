import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store';
import { cargarProductos } from '../store/catalogoSlice';
import estilos from './Catalogo.module.css';
import TarjetaProducto from './TarjetaProducto';

// Por ahora el catálogo es siempre de la cooperativa 1.
const COOPERATIVA_ID = 1;

/** Catálogo de productos: los pide a la API al montarse y muestra carga, error o la lista. */
export default function Catalogo() {
  const despachar = useAppDispatch();
  const { productos, estado, error } = useAppSelector((estadoApp) => estadoApp.catalogo);

  useEffect(() => {
    const pedido = despachar(cargarProductos({ cooperativaId: COOPERATIVA_ID, pagina: 1 }));
    // Si el componente se desmonta antes de que llegue la respuesta, se cancela el pedido.
    return () => pedido.abort();
  }, [despachar]);

  if (estado === 'inactivo' || estado === 'cargando') {
    return (
      <p role="status" className={estilos.mensaje}>
        Cargando productos…
      </p>
    );
  }

  if (estado === 'error') {
    return (
      <p role="alert" className={estilos.error}>
        {error}
      </p>
    );
  }

  if (productos.length === 0) {
    return <p className={estilos.mensaje}>Esta cooperativa todavía no tiene productos.</p>;
  }

  return (
    <ul className={estilos.grilla} aria-label="Catálogo de productos">
      {productos.map((producto) => (
        <li key={producto.id}>
          <TarjetaProducto producto={producto} />
        </li>
      ))}
    </ul>
  );
}
