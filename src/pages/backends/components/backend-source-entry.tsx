import SourceConfigEntry from '@/pages/_components/source-config';
import { querySourceProbe } from '@/pages/_components/source-config/probe';
import type { SourceScopeConfig } from '@/pages/_components/source-config/types';
import React from 'react';

// Three URL-only kinds of content, each with its own official source and its
// own configuration: the built-in backend versions, the community backend
// library, and the built-in PD router versions. They sit behind a tab bar —
// configuring one does not overwrite the others. Built-in backend is the tab
// that opens.
export const backendSourceScope: SourceScopeConfig = {
  titleKey: 'backend.source.title',
  probe: querySourceProbe,
  slots: [
    {
      kind: 'built-in-backend',
      titleKey: 'backend.source.builtin.title',
      // What this kind is a list of: the image versions the built-in backends
      // are published at.
      iconType: 'icon-version',
      allowFile: false,
      officialDescriptionKey: 'backend.source.builtin.official'
    },
    {
      kind: 'community-backend',
      titleKey: 'backend.source.community.title',
      // Matches the community marketplace entry in the backend toolbar.
      iconType: 'icon-public',
      allowFile: false,
      officialDescriptionKey: 'backend.source.community.official'
    },
    {
      kind: 'router',
      titleKey: 'backend.source.router.title',
      // Matches the PD routing tab icon in the deployment form.
      iconType: 'icon-alt-route',
      allowFile: false,
      emptyHintKey: 'backend.source.router.empty.hint',
      officialDescriptionKey: 'backend.source.router.official'
    }
  ]
};

const BackendSourceEntry: React.FC<{ onSaved?: () => void }> = ({
  onSaved
}) => <SourceConfigEntry config={backendSourceScope} onSaved={onSaved} />;

export default BackendSourceEntry;
