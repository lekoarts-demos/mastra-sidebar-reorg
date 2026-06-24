import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string'
import { stripStateForSerialization } from './transform'
import type { SidebarName, TreeNode } from './types'

const SIDEBARS: SidebarName[] = ['docsSidebar', 'platformSidebar', 'guidesSidebar']

let pendingFrame = 0

export function isSidebarName(value: string | null): value is SidebarName {
  return SIDEBARS.includes(value as SidebarName)
}

export function readState(): { sidebar?: SidebarName; tree?: TreeNode[] } {
  const params = new URLSearchParams(window.location.search)
  const sidebar = params.get('sb')
  const compressedTree = params.get('t')
  const state: { sidebar?: SidebarName; tree?: TreeNode[] } = {}

  if (isSidebarName(sidebar)) {
    state.sidebar = sidebar
  }

  if (!compressedTree) {
    return state
  }

  try {
    const json = decompressFromEncodedURIComponent(compressedTree)
    if (!json) return state

    const tree = JSON.parse(json)
    if (Array.isArray(tree)) {
      state.tree = tree
    }
  } catch (error) {
    console.warn('Unable to read sidebar state from the URL.', error)
  }

  return state
}

export function writeState(sidebar: SidebarName, nodes?: TreeNode[]) {
  if (pendingFrame) {
    cancelAnimationFrame(pendingFrame)
  }

  pendingFrame = requestAnimationFrame(() => {
    pendingFrame = 0
    const params = new URLSearchParams(window.location.search)
    params.set('sb', sidebar)

    if (nodes) {
      const json = JSON.stringify(stripStateForSerialization(nodes))
      params.set('t', compressToEncodedURIComponent(json))
    } else {
      params.delete('t')
    }

    const search = params.toString()
    window.history.replaceState(null, '', `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`)
  })
}
