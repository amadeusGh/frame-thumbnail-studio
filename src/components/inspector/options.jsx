import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignStartVertical,
} from 'lucide-react';

export const ALIGN_OPTIONS = [
  { value: 'left', icon: <AlignLeft size={14} />, title: 'Align left' },
  { value: 'center', icon: <AlignCenter size={14} />, title: 'Align center' },
  { value: 'right', icon: <AlignRight size={14} />, title: 'Align right' },
];

export const VERTICAL_ALIGN_OPTIONS = [
  { value: 'top', label: 'Top' },
  { value: 'middle', label: 'Middle' },
  { value: 'bottom', label: 'Bottom' },
];

export const PLACEMENTS = [
  { value: 'left', icon: <AlignStartVertical size={14} />, title: 'Align left' },
  { value: 'hcenter', icon: <AlignCenterVertical size={14} />, title: 'Center horizontally' },
  { value: 'right', icon: <AlignEndVertical size={14} />, title: 'Align right' },
  { value: 'top', icon: <AlignStartHorizontal size={14} />, title: 'Align top' },
  { value: 'vcenter', icon: <AlignCenterHorizontal size={14} />, title: 'Center vertically' },
  { value: 'bottom', icon: <AlignEndHorizontal size={14} />, title: 'Align bottom' },
];
