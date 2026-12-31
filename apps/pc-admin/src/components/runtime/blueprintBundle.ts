import type {
  BlueprintEntitySchema,
  BlueprintRecord,
  BlueprintRoleEntry,
  BlueprintStateMachine
} from './blueprintRuntimeStore';

export interface BlueprintPcRouteEntry {
  readonly id: string;
  readonly route: string;
  readonly title: string;
  readonly templateCapability?: string;
  readonly archetypeId?: string;
  readonly createButtonLabel?: string;
  readonly roles?: readonly string[];
  readonly entities?: readonly string[];
  readonly extensionSlot?: string;
  readonly group?: string;
  readonly module?: string;
  readonly icon?: string;
}

export interface BlueprintSurfaceManifestEntry {
  readonly surface: string;
  readonly route: string;
  readonly entityId: string;
  readonly topology?: string;
  readonly temporalMode?: string;
  readonly createButtonLabel?: string;
  readonly subTables?: readonly Record<string, unknown>[];
  readonly attachments?: readonly Record<string, unknown>[];
  readonly when?: unknown;
  readonly lockedShellPath?: string;
}

export interface BlueprintStatusEnumOption {
  readonly id: string;
  readonly label?: string;
  readonly category?: string;
}

export interface BlueprintManifest {
  readonly name?: string;
  readonly title?: string;
  readonly slug?: string;
  readonly id?: string;
  readonly domain?: string;
  readonly description?: string;
  readonly [key: string]: unknown;
}

export interface ActiveBlueprintBundle {
  readonly blueprintId: string;
  readonly manifest: BlueprintManifest;
  readonly roles: readonly BlueprintRoleEntry[];
  readonly statusEnums: Readonly<Record<string, readonly BlueprintStatusEnumOption[]>>;
  readonly entityLabels: Readonly<Record<string, string>>;
  readonly entityFieldLabels?: Readonly<Record<string, Readonly<Record<string, string>>>>;
  readonly entityFieldValueLabels?: Readonly<Record<string, Readonly<Record<string, Readonly<Record<string, string>>>>>>;
  readonly initialSeed: Readonly<Record<string, readonly BlueprintRecord[]>>;
  readonly createInitialSeed: (...args: never[]) => Record<string, BlueprintRecord[]>;
  readonly stateMachines: readonly BlueprintStateMachine[];
  readonly findStateMachine: (entity: string) => BlueprintStateMachine | undefined;
  readonly canTransition: (...args: never[]) => unknown;
  readonly getAllowedActionsForRole: (...args: never[]) => unknown;
  readonly applyTransition: (...args: never[]) => unknown;
  readonly createBlueprintStore: (...args: never[]) => unknown;
  readonly pcRoutes: readonly BlueprintPcRouteEntry[];
  readonly h5Routes: readonly Record<string, unknown>[];
  readonly mobileBottomTabs: readonly Record<string, unknown>[];
  readonly mobileWorkbenchTiles: readonly Record<string, unknown>[];
  readonly getWorkbenchTilesForRole: (...args: never[]) => unknown;
  readonly surfaceManifest: readonly BlueprintSurfaceManifestEntry[];
  readonly permissions: unknown;
  readonly demoScripts: unknown;
  readonly entities?: readonly BlueprintEntitySchema[];
}

export const ACTIVE_BLUEPRINT_BUNDLE: ActiveBlueprintBundle | null = null;
