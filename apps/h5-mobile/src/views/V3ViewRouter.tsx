import React from 'react';
import { ApprovalActionView } from './v3/ApprovalActionView';
import { AvMeetingView } from './v3/AvMeetingView';
import { AzDirectoryView } from './v3/AzDirectoryView';
import { BatchScanSplitView } from './v3/BatchScanSplitView';
import { CalendarShiftView } from './v3/CalendarShiftView';
import { CashierCheckoutView } from './v3/CashierCheckoutView';
import { CategoryBrowserView } from './v3/CategoryBrowserView';
import { ChatSettingsView } from './v3/ChatSettingsView';
import { DigitalPassView } from './v3/DigitalPassView';
import { ExceptionRecoveryView } from './v3/ExceptionRecoveryView';
import { FileDriveView } from './v3/FileDriveView';
import { FilePreviewView } from './v3/FilePreviewView';
import { FrozenTableView } from './v3/FrozenTableView';
import { ImListView } from './v3/ImListView';
import { MapSiteFinderView } from './v3/MapSiteFinderView';
import { MapSiteListView } from './v3/MapSiteListView';
import { MasonryFeedView } from './v3/MasonryFeedView';
import { MultiTabSubtableFormView } from './v3/MultiTabSubtableFormView';
import { OpsPortalView } from './v3/OpsPortalView';
import { OrgTreePickerView } from './v3/OrgTreePickerView';
import { OtpVerifyView } from './v3/OtpVerifyView';
import { PlanEntitlementsView } from './v3/PlanEntitlementsView';
import { QuestionnaireFormView } from './v3/QuestionnaireFormView';
import { RichArticleView } from './v3/RichArticleView';
import { SearchGuideView } from './v3/SearchGuideView';
import { SingleScanView } from './v3/SingleScanView';
import { WorkspaceBindView } from './v3/WorkspaceBindView';
import { UniversalMobileEngine, type UniversalEntitySchema } from './runtime';

export type V3Route =
  | 'otp-verify'
  | 'workspace-bind'
  | 'ops-portal'
  | 'im-list'
  | 'approval-action'
  | 'search-guide'
  | 'rich-article'
  | 'exception-recovery'
  | 'chat-settings'
  | 'category-browser'
  | 'az-directory'
  | 'masonry-feed'
  | 'frozen-table'
  | 'org-tree-picker'
  | 'multi-tab-form'
  | 'questionnaire-form'
  | 'calendar-shift'
  | 'file-drive'
  | 'file-preview'
  | 'single-scan'
  | 'batch-scan-split'
  | 'cashier-checkout'
  | 'plan-entitlements'
  | 'digital-pass'
  | 'av-meeting'
  | 'map-site-finder'
  | 'map-site-list'
  | `universal:${string}`;

export function isV3Route(route: string): route is V3Route {
  if (route.startsWith('universal:')) {
    return true;
  }
  return (
    route === 'otp-verify' ||
    route === 'workspace-bind' ||
    route === 'ops-portal' ||
    route === 'im-list' ||
    route === 'approval-action' ||
    route === 'search-guide' ||
    route === 'rich-article' ||
    route === 'exception-recovery' ||
    route === 'chat-settings' ||
    route === 'category-browser' ||
    route === 'az-directory' ||
    route === 'masonry-feed' ||
    route === 'frozen-table' ||
    route === 'org-tree-picker' ||
    route === 'multi-tab-form' ||
    route === 'questionnaire-form' ||
    route === 'calendar-shift' ||
    route === 'file-drive' ||
    route === 'file-preview' ||
    route === 'single-scan' ||
    route === 'batch-scan-split' ||
    route === 'cashier-checkout' ||
    route === 'plan-entitlements' ||
    route === 'digital-pass' ||
    route === 'av-meeting' ||
    route === 'map-site-finder' ||
    route === 'map-site-list'
  );
}

interface V3ViewRouterProps {
  route: V3Route;
  onBack: () => void;
  onOpenRoute: (next: string) => void;
  universalSchemas?: Record<string, UniversalEntitySchema>;
}

export function V3ViewRouter({ route, onBack, onOpenRoute, universalSchemas }: V3ViewRouterProps) {
  if (route === 'otp-verify') {
    return <OtpVerifyView onBack={onBack} onVerified={onBack} />;
  }
  if (route === 'workspace-bind') {
    return <WorkspaceBindView onBack={onBack} onBound={() => onBack()} />;
  }
  if (route === 'ops-portal') {
    return <OpsPortalView onBack={onBack} onQuickAction={onOpenRoute} />;
  }
  if (route === 'im-list') {
    return <ImListView onBack={onBack} onOpenChat={() => onOpenRoute('im-chat')} />;
  }
  if (route === 'approval-action') {
    return <ApprovalActionView onBack={onBack} onDecided={() => onBack()} />;
  }
  if (route === 'search-guide') {
    return <SearchGuideView onBack={onBack} onSelectQuery={() => onOpenRoute('search')} />;
  }
  if (route === 'rich-article') {
    return <RichArticleView onBack={onBack} />;
  }
  if (route === 'exception-recovery') {
    return <ExceptionRecoveryView onBack={onBack} onRetry={onBack} />;
  }
  if (route === 'chat-settings') {
    return <ChatSettingsView onBack={onBack} />;
  }
  if (route === 'category-browser') {
    return <CategoryBrowserView onBack={onBack} />;
  }
  if (route === 'az-directory') {
    return <AzDirectoryView onBack={onBack} />;
  }
  if (route === 'masonry-feed') {
    return <MasonryFeedView onBack={onBack} />;
  }
  if (route === 'frozen-table') {
    return <FrozenTableView onBack={onBack} />;
  }
  if (route === 'org-tree-picker') {
    return <OrgTreePickerView onBack={onBack} />;
  }
  if (route === 'multi-tab-form') {
    return <MultiTabSubtableFormView onBack={onBack} />;
  }
  if (route === 'questionnaire-form') {
    return <QuestionnaireFormView onBack={onBack} />;
  }
  if (route === 'calendar-shift') {
    return <CalendarShiftView onBack={onBack} />;
  }
  if (route === 'file-drive') {
    return <FileDriveView onBack={onBack} />;
  }
  if (route === 'file-preview') {
    return <FilePreviewView onBack={onBack} />;
  }
  if (route === 'single-scan') {
    return <SingleScanView onBack={onBack} />;
  }
  if (route === 'batch-scan-split') {
    return <BatchScanSplitView onBack={onBack} />;
  }
  if (route === 'cashier-checkout') {
    return <CashierCheckoutView onBack={onBack} />;
  }
  if (route === 'plan-entitlements') {
    return <PlanEntitlementsView onBack={onBack} />;
  }
  if (route === 'digital-pass') {
    return <DigitalPassView onBack={onBack} />;
  }
  if (route === 'map-site-finder') {
    return <MapSiteFinderView onBack={onBack} />;
  }
  if (route === 'map-site-list') {
    return <MapSiteListView onBack={onBack} />;
  }
  if (route.startsWith('universal:')) {
    const entityKey = route.slice('universal:'.length);
    const matchedSchema = universalSchemas?.[entityKey];
    if (matchedSchema) {
      return <UniversalMobileEngine schema={matchedSchema} onBack={onBack} />;
    }
    return <ExceptionRecoveryView onBack={onBack} onRetry={onBack} />;
  }
  return <AvMeetingView onBack={onBack} />;
}
