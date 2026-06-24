import { useCallback, useMemo, useState } from 'react'
import './App.css'
import { DEFAULT_TREES, SIDEBAR_LABELS, SIDEBARS } from './data'
import { SidebarTree } from './SidebarTree'
import { cloneTree } from './transform'
import { readState, writeState } from './urlState'
import type { SidebarName, TreeNode } from './types'

function App() {
  const urlState = useMemo(() => readState(), [])
  const initialSidebar = urlState.sidebar ?? 'docsSidebar'
  const [sidebar, setSidebar] = useState<SidebarName>(initialSidebar)
  const [trees, setTrees] = useState<Record<SidebarName, TreeNode[]>>(() => ({
    docsSidebar: cloneTree(DEFAULT_TREES.docsSidebar),
    platformSidebar: cloneTree(DEFAULT_TREES.platformSidebar),
    guidesSidebar: cloneTree(DEFAULT_TREES.guidesSidebar),
    ...(urlState.tree ? { [initialSidebar]: cloneTree(urlState.tree) } : {}),
  }))

  const updateTree = useCallback((nodes: TreeNode[]) => {
    setTrees((currentTrees) => ({
      ...currentTrees,
      [sidebar]: nodes,
    }))
    writeState(sidebar, nodes)
  }, [sidebar])

  function selectSidebar(nextSidebar: SidebarName) {
    setSidebar(nextSidebar)
    writeState(nextSidebar, trees[nextSidebar])
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <h1>Sidebar reorganizer</h1>
          <p>Drag, nest, add, remove, or rename items. The current tree is saved in the URL.</p>
        </div>
        <label className="sidebar-picker">
          <span>Sidebar</span>
          <select
            value={sidebar}
            onChange={(event) => selectSidebar(event.currentTarget.value as SidebarName)}
          >
            {SIDEBARS.map((name) => (
              <option key={name} value={name}>{SIDEBAR_LABELS[name]}</option>
            ))}
          </select>
        </label>
      </header>

      <SidebarTree
        key={sidebar}
        initialItems={trees[sidebar]}
        onChange={updateTree}
      />
    </main>
  )
}

export default App
