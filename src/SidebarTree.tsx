import { useEffect, useId, useState } from 'react'
import { Button, Tree, TreeItem, TreeItemContent, type Key } from 'react-aria-components/Tree'
import { Collection } from 'react-aria-components/Collection'
import { useDragAndDrop } from 'react-aria-components/useDragAndDrop'
import { useTreeData } from 'react-aria-components/useTreeData'
import { cloneTree } from './transform'
import type { TreeNode } from './types'

type SidebarTreeProps = {
  initialItems: TreeNode[]
  onChange: (nodes: TreeNode[]) => void
}

type CollectionNode = {
  value: TreeNode
  children?: Iterable<CollectionNode>
}

let newNodeCount = 0

export function SidebarTree({ initialItems, onChange }: SidebarTreeProps) {
  const idPrefix = useId().replace(/[^a-z0-9]+/gi, '-')
  const [editingKey, setEditingKey] = useState<Key | null>(null)

  const tree = useTreeData<TreeNode>({
    initialItems: cloneTree(initialItems),
    getKey: (node) => node.id,
    getChildren: (node) => canHaveChildren(node) ? node.children ?? [] : [],
  })

  const allExpandableKeys = getExpandableKeysFromCollection(tree.items as Iterable<CollectionNode>)
  const [expandedKeys, setExpandedKeys] = useState<Set<Key>>(() => new Set(getExpandableKeys(initialItems)))
  const allItemsExpanded = allExpandableKeys.length > 0 && allExpandableKeys.every((key) => expandedKeys.has(key))

  const { dragAndDropHooks } = useDragAndDrop<CollectionNode>({
    getItems: (_keys, items) => items.map((item) => ({ 'text/plain': item.value.id })),
    shouldAcceptItemDrop: (target) => {
      const targetNode = tree.getItem(target.key)?.value
      return targetNode ? canHaveChildren(targetNode) : false
    },
    onMove(e) {
      if (e.target.dropPosition === 'before') {
        tree.moveBefore(e.target.key, e.keys)
      } else if (e.target.dropPosition === 'after') {
        tree.moveAfter(e.target.key, e.keys)
      } else if (e.target.dropPosition === 'on') {
        const targetNode = tree.getItem(e.target.key)
        if (!targetNode || !canHaveChildren(targetNode.value)) return

        const targetIndex = targetNode.children ? [...targetNode.children].length : 0
        Array.from(e.keys).forEach((key, index) => {
          tree.move(key, e.target.key, targetIndex + index)
        })
        setExpandedKeys((keys) => new Set([...keys, e.target.key]))
      }
    },
  })

  useEffect(() => {
    onChange(nodesFromCollection(tree.items as Iterable<CollectionNode>))
  }, [onChange, tree.items])

  function addRootGroup() {
    const group = createGroupNode(idPrefix)
    tree.insert(null, 0, group)
    setExpandedKeys((keys) => new Set([...keys, group.id]))
  }

  function addRootCategory() {
    const category = createCategoryNode(idPrefix)
    tree.insert(null, 0, category)
    setExpandedKeys((keys) => new Set([...keys, category.id]))
  }

  function addRootDoc() {
    tree.insert(null, 0, createDocNode(idPrefix))
  }

  function addChild(parentKey: Key) {
    const parent = tree.getItem(parentKey)
    if (!parent || !canHaveChildren(parent.value)) return

    const index = parent.children ? [...parent.children].length : 0
    const child = parent.value.type === 'group' ? createCategoryNode(idPrefix) : createDocNode(idPrefix)
    tree.insert(parentKey, index, child)
    setExpandedKeys((keys) => new Set([...keys, parentKey]))
  }

  function removeNode(key: Key) {
    tree.remove(key)
    setExpandedKeys((keys) => {
      const nextKeys = new Set(keys)
      nextKeys.delete(key)
      return nextKeys
    })
  }

  function toggleExpanded() {
    setExpandedKeys(allItemsExpanded ? new Set() : new Set(allExpandableKeys))
  }

  function updateLabel(node: TreeNode, label: string) {
    const nextLabel = label.trim()
    if (!nextLabel || nextLabel === node.label) {
      setEditingKey(null)
      return
    }

    tree.update(node.id, { ...node, label: nextLabel })
    setEditingKey(null)
  }

  function renderItem(item: CollectionNode) {
    const node = item.value
    const allowsChildren = canHaveChildren(node)
    const children = allowsChildren && item.children ? [...item.children] : []

    return (
      <TreeItem id={node.id} textValue={node.label} className={`sidebar-tree-item ${node.type === 'group' ? 'group-item' : ''}`}>
        <TreeItemContent>
          {({ allowsDragging, hasChildItems }) => (
            <div className="tree-row">
              {allowsDragging ? (
                <Button slot="drag" className="drag-handle" aria-label={`Drag ${node.label}`}>
                  ⠿
                </Button>
              ) : null}
              <Button slot="chevron" className="chevron" aria-label={hasChildItems ? 'Toggle children' : undefined}>
                ▸
              </Button>
              {editingKey === node.id ? (
                <input
                  className="label-input"
                  autoFocus
                  defaultValue={node.label}
                  onBlur={(event) => updateLabel(node, event.currentTarget.value)}
                  onKeyDown={(event) => {
                    event.stopPropagation()
                    if (event.key === 'Enter') updateLabel(node, event.currentTarget.value)
                    if (event.key === 'Escape') setEditingKey(null)
                  }}
                />
              ) : (
                <button className="label-button" type="button" onDoubleClick={() => setEditingKey(node.id)}>
                  {node.label}
                </button>
              )}
              <span className={`type-badge ${node.type}`}>{node.type}</span>
              {node.type === 'html' && node.href ? <span className="href-text">{node.href}</span> : null}
              <div className="row-actions">
                {allowsChildren ? (
                  <button type="button" onClick={() => addChild(node.id)}>
                    Add child {node.type === 'group' ? 'category' : 'doc'}
                  </button>
                ) : null}
                <button type="button" onClick={() => setEditingKey(node.id)}>Rename</button>
                <button type="button" onClick={() => removeNode(node.id)}>Remove</button>
              </div>
            </div>
          )}
        </TreeItemContent>
        {children.length ? <Collection items={children} dependencies={[editingKey]}>{renderItem}</Collection> : null}
      </TreeItem>
    )
  }

  return (
    <section className="tree-shell">
      <div className="tree-toolbar">
        <button type="button" onClick={addRootGroup}>Add root group</button>
        <button type="button" onClick={addRootCategory}>Add root category</button>
        <button type="button" onClick={addRootDoc}>Add root doc</button>
        <button type="button" onClick={toggleExpanded}>
          {allItemsExpanded ? 'Collapse all' : 'Expand all'}
        </button>
      </div>
      <Tree
        aria-label="Sidebar tree"
        selectionMode="multiple"
        keyboardNavigationBehavior="tab"
        expandedKeys={expandedKeys}
        onExpandedChange={(keys) => setExpandedKeys(new Set(keys))}
        items={tree.items as Iterable<CollectionNode>}
        dependencies={[editingKey]}
        dragAndDropHooks={dragAndDropHooks}
        className="sidebar-tree"
      >
        {renderItem}
      </Tree>
    </section>
  )
}

function canHaveChildren(node: TreeNode) {
  return node.type === 'group' || node.type === 'category'
}

function nodesFromCollection(items: Iterable<CollectionNode>): TreeNode[] {
  return Array.from(items, (item) => {
    const children = canHaveChildren(item.value) && item.children
      ? nodesFromCollection(item.children)
      : undefined

    return {
      ...item.value,
      children,
    }
  })
}

function getExpandableKeys(nodes: TreeNode[]): Key[] {
  return nodes.flatMap((node) => {
    const childKeys = canHaveChildren(node) && node.children ? getExpandableKeys(node.children) : []
    return canHaveChildren(node) && node.children?.length ? [node.id, ...childKeys] : childKeys
  })
}

function getExpandableKeysFromCollection(items: Iterable<CollectionNode>): Key[] {
  return Array.from(items).flatMap((item) => {
    const children = canHaveChildren(item.value) && item.children ? Array.from(item.children) : []
    const childKeys = children.length ? getExpandableKeysFromCollection(children) : []

    return children.length ? [item.value.id, ...childKeys] : childKeys
  })
}

function createGroupNode(idPrefix: string): TreeNode {
  newNodeCount += 1
  return {
    id: `${idPrefix}-group-${Date.now()}-${newNodeCount}`,
    type: 'group',
    label: 'New group',
    collapsed: false,
    children: [],
  }
}

function createCategoryNode(idPrefix: string): TreeNode {
  newNodeCount += 1
  return {
    id: `${idPrefix}-category-${Date.now()}-${newNodeCount}`,
    type: 'category',
    label: 'New category',
    collapsed: false,
    children: [],
  }
}

function createDocNode(idPrefix: string): TreeNode {
  newNodeCount += 1
  return {
    id: `${idPrefix}-doc-${Date.now()}-${newNodeCount}`,
    type: 'doc',
    label: 'New item',
    docId: '',
  }
}
