import React, { useState } from 'react';
import { CheckSquare, LayoutGrid, MessageSquare, UserCircle } from 'lucide-react';
import { useH5Store, type AlertItem, type ApprovalItem } from './store/h5Store';
import { AppShell, MobileBottomSheet, MobileButton, MobilePromptBar, MobileToastProvider, type BottomTabItem } from './components/mobile';
import { MobilePushBanner } from './components/mobile/overlays/MobilePushBanner';
import { resolveCatalogNavigation, type CatalogPageId } from './components/mobile/MobileCatalogRail';
import { DevicePreview } from './device';
import { WorkspaceView } from './views/WorkspaceView';
import { InboxView } from './views/InboxView';
import { InsightsView, type InsightAnomaly } from './views/InsightsView';
import { ProfileView } from './views/ProfileView';
import { LoginView } from './views/LoginView';
import { SecondaryViewRouter, type OutboundOrderSummary, type SecondaryRoute } from './views/SecondaryViewRouter';
import { QaReviewHud } from './qa/QaReviewHud';
import { ACTIVE_BLUEPRINT_BUNDLE } from './views/runtime/blueprintBundle';
import { UniversalMobileEngine } from './views/runtime/UniversalMobileEngine';

type PrimaryTab = 'workspace' | 'inbox' | 'insights' | 'profile';

export default function App() {
  if (ACTIVE_BLUEPRINT_BUNDLE !== null) {
    return <UniversalMobileEngine bundle={ACTIVE_BLUEPRINT_BUNDLE} />;
  }
  return <LegacyTemplateApp />;
}

function LegacyTemplateApp() {
  const { state, desktopMode, activeOrg, activePersona, isLoggedIn, loginDemo, logoutDemo, setBrand, setTheme, setDesktopMode, resetAllData, rejectItem, acknowledgeAlert } = useH5Store();

  const [activeTab, setActiveTab] = useState<PrimaryTab>('workspace');
  const [inboxAlertsRequested, setInboxAlertsRequested] = useState(false);
  const [secondaryView, setSecondaryView] = useState<SecondaryRoute>('none');
  const [selectedApprovalId, setSelectedApprovalId] = useState<string | null>(null);
  const [outboundSummary, setOutboundSummary] = useState<OutboundOrderSummary | null>(null);
  const [rejectTarget, setRejectTarget] = useState<ApprovalItem | null>(null);
  const [activeAlert, setActiveAlert] = useState<AlertItem | null>(null);
  const [activeAnomaly, setActiveAnomaly] = useState<InsightAnomaly | null>(null);
  const [followUps, setFollowUps] = useState<string[]>([]);

  const pendingApprovals = state.approvals.filter((a) => a.status === '待审批' || a.status === '审批中').length;
  const selectedApproval = state.approvals.find((a) => a.id === selectedApprovalId) || state.approvals[0] || null;
  const isL1Secondary =
    secondaryView === 'ops-portal' ||
    secondaryView === 'calendar-shift' ||
    secondaryView === 'file-drive' ||
    secondaryView === 'im-list';
  const isSecondaryRoute = secondaryView !== 'none' && !isL1Secondary;
  const isImmersiveDarkPage =
    secondaryView === 'single-scan' ||
    secondaryView === 'batch-scan-split' ||
    secondaryView === 'av-meeting';
  const activePageId: CatalogPageId = !isLoggedIn ? 'login' : secondaryView !== 'none' ? (secondaryView as CatalogPageId) : activeTab;

  const handleSelectCatalogPage = (pageId: CatalogPageId) => {
    if (pageId === 'login') {
      logoutDemo();
      return;
    }
    if (!isLoggedIn) loginDemo();
    setInboxAlertsRequested(false);
    const target = resolveCatalogNavigation(pageId);
    if (target.kind === 'tab') {
      setSecondaryView('none');
      setActiveTab(target.tab);
      return;
    }
    if (target.route === 'detail' && !selectedApprovalId && state.approvals[0]) {
      setSelectedApprovalId(state.approvals[0].id);
    }
    setSecondaryView(target.route);
  };

  const b2bTabs: BottomTabItem[] = [
    { id: 'workspace', label: '工作台', icon: <LayoutGrid className="h-5 w-5" /> },
    { id: 'im-list', label: '消息', icon: <MessageSquare className="h-5 w-5" /> },
    { id: 'inbox', label: '待办', icon: <CheckSquare className="h-5 w-5" />, badge: pendingApprovals },
    { id: 'profile', label: '我的', icon: <UserCircle className="h-5 w-5" /> }
  ];

  const activeBottomTab =
    secondaryView === 'im-list'
      ? 'im-list'
      : isL1Secondary
        ? 'workspace'
        : activeTab;

  const handleTabChange = (id: string) => {
    setInboxAlertsRequested(false);
    if (id === 'im-list') {
      setSecondaryView('im-list');
      return;
    }
    setSecondaryView('none');
    setActiveTab(id as PrimaryTab);
  };

  const openDetailById = (approvalId: string) => {
    setSelectedApprovalId(approvalId);
    setSecondaryView('detail');
  };

  const renderContent = () => {
    if (secondaryView !== 'none') {
      return (
        <SecondaryViewRouter
          route={secondaryView}
          selectedApproval={selectedApproval}
          outboundSummary={outboundSummary}
          onNavigate={setSecondaryView}
          onOpenDetailById={openDetailById}
          onOpenInbox={() => handleTabChange('inbox')}
          onOutboundSubmitted={(summary) => { setOutboundSummary(summary); setSecondaryView('result-status'); }}
          onRequestReject={(item) => setRejectTarget(item)}
          onLogout={() => logoutDemo()}
        />
      );
    }
    if (activeTab === 'inbox') {
      return <InboxView onOpenDetail={(item) => openDetailById(item.id)} onRequestReject={(item) => setRejectTarget(item)} onOpenAlertSheet={(alert) => setActiveAlert(alert)} initialSegment={inboxAlertsRequested ? 'alerts' : undefined} />;
    }
    if (activeTab === 'insights') {
      return <InsightsView onOpenAnomaly={(item) => { setFollowUps([]); setActiveAnomaly(item); }} onOpenInbox={(openAlerts) => { setSecondaryView('none'); setInboxAlertsRequested(Boolean(openAlerts)); setActiveTab('inbox'); }} onOpenLedgerList={() => setSecondaryView('frozen-table')} />;
    }
    if (activeTab === 'profile') {
      return <ProfileView onOpenClientPreview={() => setSecondaryView('digital-pass')} onOpenSettingsHelp={() => setSecondaryView('settings-help')} onLogout={() => logoutDemo()} />;
    }
    return (
      <WorkspaceView
        onNavigateTab={(tab) => handleTabChange(tab)}
        onOpenVerify={() => setSecondaryView('single-scan')}
        onOpenCapture={() => setSecondaryView('capture')}
        onOpenEntity={() => setSecondaryView('entity')}
        onOpenCheckin={() => setSecondaryView('checkin')}
        onOpenClient={() => setSecondaryView('digital-pass')}
        onOpenWorkflowForm={() => setSecondaryView('workflow-form')}
        onOpenBizOrder={() => setSecondaryView('outbound-form')}
        onOpenWizardForm={() => setSecondaryView('wizard-form')}
        onOpenLedgerList={() => setSecondaryView('frozen-table')}
        onOpenSearch={() => setSecondaryView('search')}
        onOpenNotifications={() => setSecondaryView('notifications')}
      />
    );
  };

  return (
    <DevicePreview
      theme={state.theme}
      brand={state.brand}
      desktopMode={desktopMode}
      onChangeDesktopMode={setDesktopMode}
      onChangeBrand={setBrand}
      onChangeTheme={setTheme}
      onResetDemoData={resetAllData}
      activePageId={activePageId}
      onSelectPage={handleSelectCatalogPage}
      onOpenLogin={() => logoutDemo()}
      onOpenSettings={() => { if (!isLoggedIn) loginDemo(); setSecondaryView('settings-help'); }}
      floatingOutside={<QaReviewHud />}
    >
      <MobileToastProvider>
        <MobilePushBanner onOpenApproval={(id) => { setSelectedApprovalId(id); setSecondaryView('detail'); }} />
        {!isLoggedIn ? (
          <LoginView onLoginSuccess={() => { setSecondaryView('none'); setActiveTab('workspace'); }} />
        ) : (
          <AppShell
            orgName={activeOrg.name}
            roleName={`${activePersona.name} ${activePersona.roleTitle}`}
            worldClass="world-internal"
            isSecondary={isSecondaryRoute}
            fullBleed={true}
            darkSurface={isImmersiveDarkPage}
            hideNavBar={true}
            showTabs={!isSecondaryRoute}
            tabs={b2bTabs}
            activeTab={activeBottomTab}
            onTabChange={handleTabChange}
          >
            {renderContent()}
          </AppShell>
        )}

        <MobileBottomSheet testId="h5-bottom-sheet" open={Boolean(rejectTarget)} title="填写驳回原因" onOpenChange={(next) => { if (!next) setRejectTarget(null); }} heightMode="content">
          {rejectTarget ? (
            <div className="space-y-3">
              <div className="text-[13px] text-[var(--m-text-secondary)]">{rejectTarget.title}</div>
              <MobilePromptBar placeholder="输入驳回理由并确认提交" submitLabel="确认驳回" onSubmit={(text) => { rejectItem(rejectTarget.id, text); setRejectTarget(null); }} />
            </div>
          ) : null}
        </MobileBottomSheet>

        <MobileBottomSheet
          testId="h5-alert-sheet"
          open={Boolean(activeAlert)}
          title="异常处置建议"
          onOpenChange={(next) => { if (!next) setActiveAlert(null); }}
          heightMode="content"
          footer={
            activeAlert && activeAlert.status === '待处理' ? (
              <MobileButton tone="primary" size="medium" block onClick={() => { acknowledgeAlert(activeAlert.id); setActiveAlert(null); }}>
                确认采纳并转入跟进
              </MobileButton>
            ) : undefined
          }
        >
          {activeAlert ? (
            <div className="space-y-3 text-[13px]">
              <div className="font-semibold text-[var(--m-text-primary)]">{activeAlert.title}</div>
              <div className="text-[var(--m-text-secondary)]">{activeAlert.department} {activeAlert.metricText}</div>
              <div className="rounded-xl bg-[var(--brand-primary-soft)] p-3 leading-relaxed text-[var(--m-text-primary)]">{activeAlert.agentDraft}</div>
            </div>
          ) : null}
        </MobileBottomSheet>

        <MobileBottomSheet open={Boolean(activeAnomaly)} title="异常归因解析" onOpenChange={(next) => { if (!next) setActiveAnomaly(null); }} heightMode="content">
          {activeAnomaly ? (
            <div className="space-y-3 text-[13px]">
              <div className="font-semibold text-[var(--m-text-primary)]">{activeAnomaly.title}</div>
              <div className="leading-relaxed text-[var(--m-text-primary)]">{activeAnomaly.explanation}</div>
              <div className="space-y-1.5 rounded-xl bg-[var(--m-surface-inset)] p-3">
                {activeAnomaly.evidence.map((ev) => (
                  <div key={ev} className="text-[12px] text-[var(--m-text-secondary)]">{ev}</div>
                ))}
              </div>
              {followUps.map((msg, idx) => (
                <div key={idx} className="rounded-xl bg-[var(--brand-primary-soft)] p-2.5 text-[12px] text-[var(--m-text-primary)]">{msg}</div>
              ))}
              <MobilePromptBar placeholder="继续追问该项异常细节" submitLabel="提问" onSubmit={(text) => setFollowUps((prev) => [...prev, text])} />
            </div>
          ) : null}
        </MobileBottomSheet>
      </MobileToastProvider>
    </DevicePreview>
  );
}
