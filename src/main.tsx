import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ChakraProvider } from '@chakra-ui/react';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-700.css';
import App from './App.tsx';
import { startObservability } from './lib/observability.ts';
import { takeLink } from './lib/link.ts';
import { system } from './theme.ts';

takeLink(); // antes da medição de visitas, para as escolhidas não irem no endereço
startObservability();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ChakraProvider value={system}>
      <App />
    </ChakraProvider>
  </StrictMode>,
);
