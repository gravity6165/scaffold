'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import seedContract from '@contracts/dual-end-contract.json';

export interface OrgNode {
  id: string;
  code: string;
  name: string;
  type: string;
  parentId: string | null;
  managerName: string;
  region: string;
  status: string;
  memberCount: number;
  updatedAt: string;
}

export interface MenuItem {
  id: string;
  code: string;
  name: string;
  group: string;
  path: string;
  terminal: string;
  icon: string;
  sort: number;
  visible: boolean;
  status: string;
}

export interface RoleItem {
  id: string;
  code: string;
  name: string;
  dataScope: string;
  menuIds: string[];
  userCount: number;
  status: string;
  updatedAt: string;
}

export interface UserItem {
  id: string;
  account: string;
  name: string;
  phone: string;
  email: string;
  orgId: string;
  roleId: string;
  title: string;
  status: string;
  lastLogin: string;
}

export interface AuditLogItem {
  id: string;
  time: string;
  actorName: string;
  actorRole: string;
  orgName: string;
  module: string;
  action: string;
  target: string;
  summary: string;
  result: string;
}

export interface KanbanTask {
  id: string;
  title: string;
  stage: string;
  owner: string;
  orgName: string;
  priority: string;
}

export interface DemoState {
  contractSignature?: string;
  organizations: OrgNode[];
  menus: MenuItem[];
  roles: RoleItem[];
  users: UserItem[];
  auditLogs: AuditLogItem[];
  kanban: KanbanTask[];
  activeUserId: string;
}

export const CANONICAL_MENU_GROUPS = [
  '总览与系统',
  '列表与台账',
  '详情与流程',
  '表单与向导',
  '视图与排程',
  '智能协作',
  '结果与异常',
  '基础组件'
] as const;

export const OVERVIEW_MENU_GROUP = '总览与系统';

const STORAGE_KEY = `${seedContract.project.storageNamespace}_state`;
const CHANNEL_NAME = `${seedContract.project.storageNamespace}_sync`;
const CONTRACT_MENU_SIGNATURE = seedContract.menus
  .map((m) => `${m.id}|${m.group}|${m.name}|${m.path}`)
  .join(';');

function buildInitialState(): DemoState {
  return {
    contractSignature: CONTRACT_MENU_SIGNATURE,
    organizations: structuredClone(seedContract.organizations) as OrgNode[],
    menus: structuredClone(seedContract.menus) as MenuItem[],
    roles: structuredClone(seedContract.roles) as RoleItem[],
    users: structuredClone(seedContract.users) as UserItem[],
    auditLogs: structuredClone(seedContract.auditLogs) as AuditLogItem[],
    kanban: structuredClone(seedContract.showcaseTemplates.kanban) as KanbanTask[],
    activeUserId: seedContract.users[0].id
  };
}

function formatNow(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface DemoContextValue {
  state: DemoState;
  activeUser: UserItem;
  activeRole: RoleItem;
  activeOrg: OrgNode;
  setActiveUserId: (id: string) => void;
  addOrg: (input: Omit<OrgNode, 'id' | 'updatedAt'>) => void;
  updateOrg: (id: string, patch: Partial<OrgNode>) => void;
  toggleOrgStatus: (id: string) => void;
  addMenu: (input: Omit<MenuItem, 'id'>) => void;
  toggleMenuVisible: (id: string) => void;
  addRole: (input: Omit<RoleItem, 'id' | 'updatedAt' | 'userCount'>) => void;
  updateRoleMenus: (id: string, menuIds: string[]) => void;
  addUser: (input: Omit<UserItem, 'id' | 'lastLogin'>) => void;
  toggleUserStatus: (id: string) => void;
  updateProfile: (patch: Partial<Pick<UserItem, 'name' | 'phone' | 'email' | 'title'>>) => void;
  simulatePasswordChange: () => void;
  moveKanbanTask: (id: string, stage: string) => void;
  resetData: () => void;
}

const DemoContext = createContext<DemoContextValue | null>(null);

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DemoState>(buildInitialState);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DemoState;
        if (parsed && Array.isArray(parsed.organizations) && Array.isArray(parsed.users)) {
          if (parsed.contractSignature !== CONTRACT_MENU_SIGNATURE) {
            const seed = buildInitialState();
            const validMenuIds = new Set(seed.menus.map((m) => m.id));
            const allSeedMenuIds = seed.menus.map((m) => m.id);
            const nextRoles =
              Array.isArray(parsed.roles) && parsed.roles.length > 0
                ? parsed.roles.map((r) => {
                    if (r.id === 'role-super') {
                      return { ...r, menuIds: [...allSeedMenuIds] };
                    }
                    const kept = Array.isArray(r.menuIds)
                      ? r.menuIds.filter((id) => validMenuIds.has(id))
                      : [];
                    if (kept.length === 0) {
                      const seedRole = seed.roles.find((sr) => sr.id === r.id);
                      return { ...r, menuIds: seedRole ? [...seedRole.menuIds] : [] };
                    }
                    return { ...r, menuIds: kept };
                  })
                : seed.roles;
            const migrated: DemoState = {
              ...seed,
              ...parsed,
              menus: seed.menus,
              roles: nextRoles,
              contractSignature: CONTRACT_MENU_SIGNATURE
            };
            setState(migrated);
            try {
              window.localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
            } catch {
              setHydrated(true);
              return;
            }
          } else {
            setState(parsed);
          }
        }
      }
    } catch {
      setState(buildInitialState());
    }
    setHydrated(true);
  }, []);

  const persist = useCallback((next: DemoState) => {
    setState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      if (typeof BroadcastChannel !== 'undefined') {
        const bus = new BroadcastChannel(CHANNEL_NAME);
        bus.postMessage({ type: 'SYNC', payload: next });
        bus.close();
      }
    } catch {
      return;
    }
  }, []);

  useEffect(() => {
    if (!hydrated || typeof BroadcastChannel === 'undefined') {
      return;
    }
    const bus = new BroadcastChannel(CHANNEL_NAME);
    bus.onmessage = (event) => {
      if (event.data?.type === 'SYNC' && event.data.payload) {
        setState(event.data.payload as DemoState);
      }
    };
    return () => bus.close();
  }, [hydrated]);

  const activeUser = state.users.find((u) => u.id === state.activeUserId) || state.users[0];
  const activeRole = state.roles.find((r) => r.id === activeUser.roleId) || state.roles[0];
  const activeOrg = state.organizations.find((o) => o.id === activeUser.orgId) || state.organizations[0];

  const appendAudit = useCallback(
    (base: DemoState, module: string, action: string, target: string, summary: string): DemoState => {
      const actor = base.users.find((u) => u.id === base.activeUserId) || base.users[0];
      const role = base.roles.find((r) => r.id === actor.roleId) || base.roles[0];
      const org = base.organizations.find((o) => o.id === actor.orgId) || base.organizations[0];
      const entry: AuditLogItem = {
        id: `aud-${Date.now()}`,
        time: formatNow(),
        actorName: actor.name,
        actorRole: role.name,
        orgName: org.name,
        module,
        action,
        target,
        summary,
        result: '成功'
      };
      return {
        ...base,
        auditLogs: [entry, ...base.auditLogs]
      };
    },
    []
  );

  const setActiveUserId = useCallback(
    (id: string) => {
      persist({ ...state, activeUserId: id });
    },
    [state, persist]
  );

  const addOrg = useCallback(
    (input: Omit<OrgNode, 'id' | 'updatedAt'>) => {
      const item: OrgNode = {
        ...input,
        id: `org-${Date.now()}`,
        updatedAt: formatNow()
      };
      const next = appendAudit(
        { ...state, organizations: [...state.organizations, item] },
        '组织机构',
        '新增节点',
        item.name,
        `新增${item.type}节点并归属${item.region}`
      );
      persist(next);
    },
    [state, appendAudit, persist]
  );

  const updateOrg = useCallback(
    (id: string, patch: Partial<OrgNode>) => {
      const target = state.organizations.find((o) => o.id === id);
      if (!target) {
        return;
      }
      const nextOrgs = state.organizations.map((o) =>
        o.id === id ? { ...o, ...patch, updatedAt: formatNow() } : o
      );
      const next = appendAudit(
        { ...state, organizations: nextOrgs },
        '组织机构',
        '编辑节点',
        patch.name || target.name,
        `更新负责人或基础属性`
      );
      persist(next);
    },
    [state, appendAudit, persist]
  );

  const toggleOrgStatus = useCallback(
    (id: string) => {
      const target = state.organizations.find((o) => o.id === id);
      if (!target) {
        return;
      }
      const nextStatus = target.status === '启用' ? '停用' : '启用';
      const nextOrgs = state.organizations.map((o) =>
        o.id === id ? { ...o, status: nextStatus, updatedAt: formatNow() } : o
      );
      const next = appendAudit(
        { ...state, organizations: nextOrgs },
        '组织机构',
        '状态变更',
        target.name,
        `将节点状态切换为${nextStatus}`
      );
      persist(next);
    },
    [state, appendAudit, persist]
  );

  const addMenu = useCallback(
    (input: Omit<MenuItem, 'id'>) => {
      const item: MenuItem = { ...input, id: `menu-${Date.now()}` };
      const next = appendAudit(
        { ...state, menus: [...state.menus, item] },
        '菜单管理',
        '新增菜单',
        item.name,
        `注册路由 ${item.path}`
      );
      persist(next);
    },
    [state, appendAudit, persist]
  );

  const toggleMenuVisible = useCallback(
    (id: string) => {
      const target = state.menus.find((m) => m.id === id);
      if (!target) {
        return;
      }
      const nextVisible = !target.visible;
      const nextMenus = state.menus.map((m) =>
        m.id === id ? { ...m, visible: nextVisible } : m
      );
      const next = appendAudit(
        { ...state, menus: nextMenus },
        '菜单管理',
        '切换显隐',
        target.name,
        nextVisible ? '设置为导航可见' : '从导航栏隐藏'
      );
      persist(next);
    },
    [state, appendAudit, persist]
  );

  const addRole = useCallback(
    (input: Omit<RoleItem, 'id' | 'updatedAt' | 'userCount'>) => {
      const item: RoleItem = {
        ...input,
        id: `role-${Date.now()}`,
        userCount: 0,
        updatedAt: formatNow()
      };
      const next = appendAudit(
        { ...state, roles: [...state.roles, item] },
        '角色管理',
        '新增角色',
        item.name,
        `数据范围为${item.dataScope}`
      );
      persist(next);
    },
    [state, appendAudit, persist]
  );

  const updateRoleMenus = useCallback(
    (id: string, menuIds: string[]) => {
      const target = state.roles.find((r) => r.id === id);
      if (!target) {
        return;
      }
      const nextRoles = state.roles.map((r) =>
        r.id === id ? { ...r, menuIds, updatedAt: formatNow() } : r
      );
      const next = appendAudit(
        { ...state, roles: nextRoles },
        '角色管理',
        '修改权限',
        target.name,
        `已绑定${menuIds.length}项菜单权限`
      );
      persist(next);
    },
    [state, appendAudit, persist]
  );

  const addUser = useCallback(
    (input: Omit<UserItem, 'id' | 'lastLogin'>) => {
      const item: UserItem = {
        ...input,
        id: `user-${Date.now()}`,
        lastLogin: formatNow()
      };
      const next = appendAudit(
        { ...state, users: [...state.users, item] },
        '用户管理',
        '新增账号',
        item.name,
        `创建账号 ${item.account}`
      );
      persist(next);
    },
    [state, appendAudit, persist]
  );

  const toggleUserStatus = useCallback(
    (id: string) => {
      const target = state.users.find((u) => u.id === id);
      if (!target) {
        return;
      }
      const nextStatus = target.status === '启用' ? '停用' : '启用';
      const nextUsers = state.users.map((u) =>
        u.id === id ? { ...u, status: nextStatus } : u
      );
      const next = appendAudit(
        { ...state, users: nextUsers },
        '用户管理',
        '状态变更',
        target.name,
        `账号状态变更为${nextStatus}`
      );
      persist(next);
    },
    [state, appendAudit, persist]
  );

  const updateProfile = useCallback(
    (patch: Partial<Pick<UserItem, 'name' | 'phone' | 'email' | 'title'>>) => {
      const nextUsers = state.users.map((u) =>
        u.id === activeUser.id ? { ...u, ...patch } : u
      );
      const next = appendAudit(
        { ...state, users: nextUsers },
        '个人信息',
        '更新资料',
        patch.name || activeUser.name,
        '更新个人基础资料并同步双端'
      );
      persist(next);
    },
    [state, activeUser, appendAudit, persist]
  );

  const simulatePasswordChange = useCallback(() => {
    const next = appendAudit(
      state,
      '个人信息',
      '重置密码',
      activeUser.name,
      '完成登录密码安全校验与更新'
    );
    persist(next);
  }, [state, activeUser, appendAudit, persist]);

  const moveKanbanTask = useCallback(
    (id: string, stage: string) => {
      const target = state.kanban.find((k) => k.id === id);
      if (!target) {
        return;
      }
      const nextKanban = state.kanban.map((k) =>
        k.id === id ? { ...k, stage } : k
      );
      const next = appendAudit(
        { ...state, kanban: nextKanban },
        '看板样板',
        '流转阶段',
        target.title,
        `移动至${stage}`
      );
      persist(next);
    },
    [state, appendAudit, persist]
  );

  const resetData = useCallback(() => {
    const fresh = buildInitialState();
    persist(fresh);
  }, [persist]);

  return (
    <DemoContext.Provider
      value={{
        state,
        activeUser,
        activeRole,
        activeOrg,
        setActiveUserId,
        addOrg,
        updateOrg,
        toggleOrgStatus,
        addMenu,
        toggleMenuVisible,
        addRole,
        updateRoleMenus,
        addUser,
        toggleUserStatus,
        updateProfile,
        simulatePasswordChange,
        moveKanbanTask,
        resetData
      }}
    >
      {children}
    </DemoContext.Provider>
  );
}

export function useDemoStore() {
  const ctx = useContext(DemoContext);
  if (!ctx) {
    throw new Error('useDemoStore must be used within DemoProvider');
  }
  return ctx;
}
