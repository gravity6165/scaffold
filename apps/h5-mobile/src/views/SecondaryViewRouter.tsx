import React from 'react';
import type { ApprovalItem } from '../store/h5Store';
import { CaptureView } from './CaptureView';
import { CheckinView } from './CheckinView';
import { DetailView } from './DetailView';
import { EntityCardView } from './EntityCardView';
import { EntityPickerView } from './EntityPickerView';
import { ImChatView } from './ImChatView';
import { NotificationsView } from './NotificationsView';
import { OutboundOrderFormView } from './OutboundOrderFormView';
import { PhotoPickerView } from './PhotoPickerView';
import { ResultStatusView } from './ResultStatusView';
import { SearchView } from './SearchView';
import { SettingsHelpView } from './SettingsHelpView';
import { V3ViewRouter, isV3Route, type V3Route } from './V3ViewRouter';
import { WizardFormView } from './WizardFormView';
import { WorkflowFormView } from './WorkflowFormView';

export interface OutboundOrderSummary {
  code: string;
  itemCount: number;
  totalQty: number;
  totalAmount: number;
}

export type SecondaryRoute =
  | 'none'
  | 'detail'
  | 'capture'
  | 'photo-picker'
  | 'entity'
  | 'checkin'
  | 'workflow-form'
  | 'wizard-form'
  | 'settings-help'
  | 'im-chat'
  | 'notifications'
  | 'search'
  | 'entity-picker'
  | 'outbound-form'
  | 'result-status'
  | V3Route;

interface SecondaryViewRouterProps {
  route: SecondaryRoute;
  selectedApproval: ApprovalItem | null;
  outboundSummary: OutboundOrderSummary | null;
  onNavigate: (next: SecondaryRoute) => void;
  onOpenDetailById: (approvalId: string) => void;
  onOpenInbox: () => void;
  onOutboundSubmitted: (summary: OutboundOrderSummary) => void;
  onRequestReject: (item: ApprovalItem) => void;
  onLogout?: () => void;
}

export function SecondaryViewRouter({
  route,
  selectedApproval,
  outboundSummary,
  onNavigate,
  onOpenDetailById,
  onOpenInbox,
  onOutboundSubmitted,
  onRequestReject,
  onLogout
}: SecondaryViewRouterProps) {
  if (isV3Route(route)) {
    return (
      <V3ViewRouter
        route={route}
        onBack={() => onNavigate('none')}
        onOpenRoute={(next) => onNavigate(next as SecondaryRoute)}
      />
    );
  }
  if (route === 'settings-help') {
    return <SettingsHelpView onBack={() => onNavigate('none')} onLogout={onLogout} />;
  }
  if (route === 'im-chat') {
    return (
      <ImChatView
        onBack={() => onNavigate('none')}
        onOpenDetail={onOpenDetailById}
      />
    );
  }
  if (route === 'notifications') {
    return (
      <NotificationsView
        onBack={() => onNavigate('none')}
        onOpenDetail={onOpenDetailById}
        onOpenInbox={onOpenInbox}
        onOpenLedger={() => onNavigate('frozen-table')}
      />
    );
  }
  if (route === 'search') {
    return (
      <SearchView
        onBack={() => onNavigate('none')}
        onOpenDetail={onOpenDetailById}
        onOpenEntity={() => onNavigate('entity')}
        onOpenChat={() => onNavigate('im-chat')}
      />
    );
  }
  if (route === 'entity-picker') {
    return <EntityPickerView onBack={() => onNavigate('none')} />;
  }
  if (route === 'outbound-form') {
    return (
      <OutboundOrderFormView
        onBack={() => onNavigate('none')}
        onSubmitted={onOutboundSubmitted}
      />
    );
  }
  if (route === 'result-status') {
    return (
      <ResultStatusView
        summary={outboundSummary}
        onBack={() => onNavigate('none')}
        onOpenLedger={() => onNavigate('frozen-table')}
      />
    );
  }
  if (route === 'capture') {
    return <CaptureView onBack={() => onNavigate('none')} />;
  }
  if (route === 'photo-picker') {
    return <PhotoPickerView onBack={() => onNavigate('none')} />;
  }
  if (route === 'entity') {
    return <EntityCardView onBack={() => onNavigate('none')} />;
  }
  if (route === 'checkin') {
    return <CheckinView onBack={() => onNavigate('none')} />;
  }
  if (route === 'workflow-form') {
    return (
      <WorkflowFormView
        onBack={() => onNavigate('none')}
        onOpenLedger={() => onNavigate('frozen-table')}
      />
    );
  }
  if (route === 'wizard-form') {
    return (
      <WizardFormView
        onBack={() => onNavigate('none')}
        onOpenLedger={() => onNavigate('frozen-table')}
      />
    );
  }
  if (route === 'detail' && selectedApproval) {
    return (
      <DetailView
        item={selectedApproval}
        onBack={() => onNavigate('none')}
        onRequestReject={onRequestReject}
      />
    );
  }
  return null;
}
