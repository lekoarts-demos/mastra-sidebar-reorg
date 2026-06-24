import type { RawSidebarItem, SidebarItemType, TreeNode } from './types'

const TYPE_BY_DEFAULT: Record<SidebarItemType, true> = {
  category: true,
  doc: true,
  html: true,
}

export function toTreeNodes(rawItems: RawSidebarItem[], parentPath = 'root'): TreeNode[] {
  const usedIds = new Map<string, number>()

  return rawItems.map((rawItem, index) => {
    const item = normalizeRawItem(rawItem)
    const seed = item.id ?? item.label ?? item.value ?? String(index)
    const baseId = slugify(`${parentPath}-${item.type}-${seed}`)
    const id = uniqueId(baseId, usedIds)

    if (item.type === 'category') {
      return compactNode({
        id,
        type: 'category',
        label: item.label ?? 'Untitled category',
        collapsed: item.collapsed,
        tags: item.customProps?.tags,
        children: toTreeNodes(item.items ?? [], id),
      })
    }

    if (item.type === 'html') {
      const html = item.value ?? ''
      return compactNode({
        id,
        type: 'html',
        label: extractHtmlLabel(html),
        href: extractHtmlHref(html),
        html,
        tags: item.customProps?.tags,
      })
    }

    return compactNode({
      id,
      type: 'doc',
      label: item.label ?? item.id ?? 'Untitled doc',
      docId: item.id ?? '',
      tags: item.customProps?.tags,
    })
  })
}

export function toSidebarEntries(nodes: TreeNode[]): RawSidebarItem[] {
  return nodes.map((node) => {
    if (node.type === 'category' || node.type === 'group') {
      return compactRawItem({
        type: 'category',
        label: node.label,
        collapsed: node.collapsed,
        customProps: tagsToCustomProps(node.tags),
        items: toSidebarEntries(node.children ?? []),
      })
    }

    if (node.type === 'html') {
      return compactRawItem({
        type: 'html',
        value: node.html ?? htmlFromNode(node),
        customProps: tagsToCustomProps(node.tags),
      })
    }

    return compactRawItem({
      type: 'doc',
      id: node.docId ?? '',
      label: node.label,
      customProps: tagsToCustomProps(node.tags),
    })
  })
}

export function stripStateForSerialization(nodes: TreeNode[]): TreeNode[] {
  return nodes.map((node) => compactNode({
    id: node.id,
    type: node.type,
    label: node.label,
    docId: node.docId,
    href: node.href,
    html: node.html,
    collapsed: node.collapsed,
    tags: node.tags,
    children: canHaveChildren(node) && node.children?.length
      ? stripStateForSerialization(node.children)
      : undefined,
  }))
}

export function cloneTree(nodes: TreeNode[]): TreeNode[] {
  return nodes.map((node) => ({
    ...node,
    tags: node.tags ? [...node.tags] : undefined,
    children: canHaveChildren(node) && node.children ? cloneTree(node.children) : undefined,
  }))
}

function canHaveChildren(node: TreeNode) {
  return node.type === 'category' || node.type === 'group'
}

function normalizeRawItem(rawItem: RawSidebarItem): Exclude<RawSidebarItem, string> & { type: SidebarItemType } {
  if (typeof rawItem === 'string') {
    return { type: 'doc', id: rawItem, label: titleFromDocId(rawItem) }
  }

  const type = rawItem.type && rawItem.type in TYPE_BY_DEFAULT ? rawItem.type : 'doc'
  return { ...rawItem, type }
}

function compactNode(node: TreeNode): TreeNode {
  const result: TreeNode = {
    id: node.id,
    type: node.type,
    label: node.label,
  }

  if (node.docId !== undefined) result.docId = node.docId
  if (node.href) result.href = node.href
  if (node.html) result.html = node.html
  if (node.collapsed !== undefined) result.collapsed = node.collapsed
  if (node.tags?.length) result.tags = node.tags
  if (node.children) result.children = node.children

  return result
}

function compactRawItem(item: Exclude<RawSidebarItem, string>): Exclude<RawSidebarItem, string> {
  const result: Exclude<RawSidebarItem, string> = {}

  if (item.type) result.type = item.type
  if (item.id !== undefined) result.id = item.id
  if (item.label !== undefined) result.label = item.label
  if (item.value !== undefined) result.value = item.value
  if (item.collapsed !== undefined) result.collapsed = item.collapsed
  if (item.customProps) result.customProps = item.customProps
  if (item.items) result.items = item.items

  return result
}

function uniqueId(baseId: string, usedIds: Map<string, number>) {
  const count = usedIds.get(baseId) ?? 0
  usedIds.set(baseId, count + 1)
  return count === 0 ? baseId : `${baseId}-${count + 1}`
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function extractHtmlLabel(html: string) {
  const spanMatch = html.match(/<span[^>]*>(.*?)<\/span>/i)
  const text = spanMatch?.[1] ?? html.replace(/<[^>]+>/g, '')
  return decodeHtml(text.trim()) || 'HTML link'
}

function extractHtmlHref(html: string) {
  return html.match(/href=["']([^"']+)["']/i)?.[1]
}

function htmlFromNode(node: TreeNode) {
  const href = node.href ?? '#'
  return `<a class="menu__link" href="${escapeAttribute(href)}"><span>${escapeHtml(node.label)}</span></a>`
}

function tagsToCustomProps(tags?: string[]) {
  return tags?.length ? { tags } : undefined
}

function titleFromDocId(docId: string) {
  const lastSegment = docId.split('/').at(-1) ?? docId
  return lastSegment
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function decodeHtml(value: string) {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function escapeAttribute(value: string) {
  return escapeHtml(value).replace(/"/g, '&quot;')
}
