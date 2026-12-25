import React from 'react';
import { MobileSteps, type MobileStepItem } from './ui';

export interface TimelineEntry {
  id: string;
  title: string;
  actor: string;
  time?: string;
  note?: string;
  state: 'done' | 'current' | 'warning' | 'pending';
}

interface StatusTimelineProps {
  steps: TimelineEntry[];
}

export function StatusTimeline({ steps }: StatusTimelineProps) {
  const mapped: MobileStepItem[] = steps.map((step) => ({
    id: step.id,
    title: step.title,
    description: step.actor,
    meta: step.time,
    note: step.note,
    state: step.state
  }));

  return <MobileSteps steps={mapped} direction="vertical" />;
}
