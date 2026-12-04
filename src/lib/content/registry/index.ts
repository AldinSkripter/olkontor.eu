import { globalGroups } from './global';
import { homeGroups } from './home';
import { formGroups } from './forms';
import { legalGroups } from './legal';
import { pageGroups } from './pages';
import { p3Groups } from './pages-p3';
import { p1Groups } from './pages-p1';
import { pageGroupsP2 } from './pages-p2';
import type { GroupDef, GroupValues } from '../types';

export const CONTENT = { ...globalGroups, ...homeGroups, ...formGroups, ...legalGroups, ...pageGroups, ...p1Groups, ...pageGroupsP2, ...p3Groups } as const satisfies Record<string, GroupDef>;

export type ContentKey = keyof typeof CONTENT;
export type ContentValues<K extends ContentKey> = GroupValues<(typeof CONTENT)[K]>;

export const CONTENT_KEYS = Object.keys(CONTENT) as ContentKey[];
