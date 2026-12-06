import { AuthProvider } from './app/providers/index.js';

import { UpdateAvailableNotice } from './app/pwa/UpdateAvailableNotice/index.js';
import { AppRouter } from './app/router/AppRouter.jsx';

// TEMPORAL: feedback de los demos (fuera de features/, no va al producto).
import {
  DemoFeedback,
  isDemoFeedbackEnabled,
} from './demo-feedback/index.js';

export default function App() {
  return (
    <AuthProvider>
      <AppRouter />
      <UpdateAvailableNotice />
      {isDemoFeedbackEnabled && <DemoFeedback />}
    </AuthProvider>
  );
}
