export type DesktopDeviceMode = 'device-slab' | 'device-fold';

export interface DeviceSideButton {
  side: 'left' | 'right';
  top: number;
  height: number;
  thickness: number;
}

export interface DevicePreset {
  id: DesktopDeviceMode;
  label: string;
  dimensionLabel: string;
  screenWidth: number;
  screenHeight: number;
  bezelWidth: number;
  outerRadius: number;
  innerRadius: number;
  showDynamicIsland: boolean;
  showCrease: boolean;
  showHingeCaps: boolean;
  sideButtons: readonly DeviceSideButton[];
}

export const DEVICE_PRESETS: Record<DesktopDeviceMode, DevicePreset> = {
  'device-slab': {
    id: 'device-slab',
    label: '直板屏',
    dimensionLabel: '390 x 844',
    screenWidth: 390,
    screenHeight: 844,
    bezelWidth: 10,
    outerRadius: 52,
    innerRadius: 42,
    showDynamicIsland: true,
    showCrease: false,
    showHingeCaps: false,
    sideButtons: [
      { side: 'left', top: 132, height: 28, thickness: 3 },
      { side: 'left', top: 184, height: 52, thickness: 3 },
      { side: 'left', top: 248, height: 52, thickness: 3 },
      { side: 'right', top: 204, height: 76, thickness: 3 }
    ]
  },
  'device-fold': {
    id: 'device-fold',
    label: '折叠屏',
    dimensionLabel: '740 x 844',
    screenWidth: 740,
    screenHeight: 844,
    bezelWidth: 10,
    outerRadius: 38,
    innerRadius: 28,
    showDynamicIsland: false,
    showCrease: true,
    showHingeCaps: true,
    sideButtons: [
      { side: 'right', top: 156, height: 74, thickness: 3 },
      { side: 'right', top: 252, height: 48, thickness: 3 }
    ]
  }
};
