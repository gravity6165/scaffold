export interface ActiveBlueprintBundle {
  readonly blueprintId: string;
  readonly manifest?: Record<string, unknown>;
  readonly roles?: readonly (string | { readonly id: string; readonly name?: string; readonly label?: string })[];
  readonly statusEnums?: Readonly<Record<string, readonly unknown[]>>;
  readonly entityLabels?: Readonly<Record<string, string>>;
  readonly entityFieldLabels?: Readonly<Record<string, Readonly<Record<string, string>>>>;
  readonly entityFieldValueLabels?: Readonly<Record<string, Readonly<Record<string, Readonly<Record<string, string>>>>>>;
  readonly initialSeed?: Readonly<Record<string, readonly Record<string, unknown>[]>>;
  readonly createInitialSeed?: () => Record<string, Record<string, unknown>[]>;
  readonly stateMachines?: readonly Record<string, unknown>[];
  readonly pcRoutes?: readonly Record<string, unknown>[];
  readonly h5Routes?: readonly Record<string, unknown>[];
  readonly mobileBottomTabs?: readonly Record<string, unknown>[];
  readonly mobileWorkbenchTiles?: readonly Record<string, unknown>[];
  readonly getWorkbenchTilesForRole?: (role: string) => readonly Record<string, unknown>[];
  readonly surfaceManifest?: Record<string, unknown>;
  readonly permissions?: Record<string, unknown>;
  readonly demoScripts?: Record<string, unknown>;
}

export const ACTIVE_BLUEPRINT_BUNDLE: ActiveBlueprintBundle | null = null;
