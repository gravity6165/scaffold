import React from 'react';
import { MapSiteFinderView } from './MapSiteFinderView';

export interface MapSiteListViewProps {
  onBack: () => void;
}

export function MapSiteListView({ onBack }: MapSiteListViewProps) {
  return <MapSiteFinderView onBack={onBack} initialViewMode="list" />;
}
