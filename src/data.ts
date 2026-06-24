import docsSidebars from '../data/docs.js'
import guidesSidebars from '../data/guides.js'
import { toTreeNodes } from './transform'
import type { RawSidebarItem, SidebarName, TreeNode } from './types'

type SidebarConfig = Partial<Record<SidebarName, RawSidebarItem[]>>

const docsConfig = docsSidebars as SidebarConfig
const guidesConfig = guidesSidebars as SidebarConfig

export const SIDEBAR_LABELS: Record<SidebarName, string> = {
  docsSidebar: 'Docs',
  platformSidebar: 'Platform',
  guidesSidebar: 'Guides',
}

export const SIDEBARS: SidebarName[] = ['docsSidebar', 'platformSidebar', 'guidesSidebar']

export const DEFAULT_TREES: Record<SidebarName, TreeNode[]> = {
  docsSidebar: toTreeNodes(docsConfig.docsSidebar ?? []),
  platformSidebar: toTreeNodes(docsConfig.platformSidebar ?? []),
  guidesSidebar: toTreeNodes(guidesConfig.guidesSidebar ?? []),
}
