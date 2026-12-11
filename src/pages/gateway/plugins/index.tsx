import React from 'react';
import ComingSoon from '../coming-soon';

// Plugins — the gateway plugins' global enablement; a plugin with its own
// UI (e.g. ai-data-masking) renders a dedicated sub-page once enabled.
const Plugins: React.FC = () => <ComingSoon nameId="menu.gateway.plugins" />;

export default Plugins;
