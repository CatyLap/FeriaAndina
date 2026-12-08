import { configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import { catalogoReducer } from './catalogoSlice';

export const store = configureStore({
  reducer: {
    catalogo: catalogoReducer,
  },
});

export type EstadoApp = ReturnType<typeof store.getState>;
export type DespachoApp = typeof store.dispatch;

// Hooks tipados: usar SIEMPRE estos en los componentes (no useDispatch/useSelector sueltos).
export const useAppDispatch = useDispatch.withTypes<DespachoApp>();
export const useAppSelector = useSelector.withTypes<EstadoApp>();
