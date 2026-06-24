export type SidebarName = 'docsSidebar' | 'platformSidebar' | 'guidesSidebar'

export type SidebarItemType = 'doc' | 'category' | 'html'
export type TreeNodeType = SidebarItemType | 'group'

export type TreeNode = {
  id: string
  type: TreeNodeType
  label: string
  docId?: string
  href?: string
  html?: string
  collapsed?: boolean
  tags?: string[]
  children?: TreeNode[]
}

export type RawSidebarItem =
  | string
  | {
      type?: SidebarItemType
      id?: string
      label?: string
      value?: string
      collapsed?: boolean
      customProps?: {
        tags?: string[]
      }
      items?: RawSidebarItem[]
    }
