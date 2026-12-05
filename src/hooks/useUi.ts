import { useContext } from 'react';
import { UiContext, type UiContextValue } from './uiContext';

export function useUi(): UiContextValue {
  const value = useContext(UiContext);
  if (!value) throw new Error('useUi doit être utilisé dans <UiProvider>.');
  return value;
}
