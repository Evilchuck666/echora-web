import type { ComponentProps, KeyboardEvent, MouseEvent } from 'react'
import { useHref, useLinkClickHandler, useLocation, useResolvedPath, type To } from 'react-router'

/*
 * The app's links have no href: browsers show the URL of a link at the bottom of the window while the pointer is over
 * it, and the owner didn't want that. They are links to everyone else all the same: the role "link" (screen readers,
 * tests), focusable, Enter follows them, and Ctrl/⌘/Shift+click, Ctrl/⌘+Enter or a middle click open them in a new tab.
 * What is lost: the browser's own menu of a link (right click: open in a new tab, copy the link), dragging it, and
 * opening a tab in the background (`window.open` brings the new tab to the front).
 *
 * React Router's `Link` and `NavLink` are kept out by the linter (`no-restricted-imports`), and an end-to-end test
 * checks that no `a[href]` is left (`e2e/mocked/links.spec.ts`).
 */

type AnchorProps = Omit<ComponentProps<'a'>, 'href' | 'target' | 'onAuxClick' | 'onMouseDown' | 'onKeyDown'>

interface Behavior {
  /** Opens the link in a new tab. */
  open: () => void
  /** Follows the link on a plain click; without it, every click opens a new tab (a link to another site). */
  follow?: (event: MouseEvent<HTMLAnchorElement>) => void
}

/** A click or a key that asks for a new tab, as on a real link. */
function wantsNewTab(event: MouseEvent | KeyboardEvent): boolean {
  return event.ctrlKey || event.metaKey || event.shiftKey
}

function openInNewTab(url: string, features: string): void {
  window.open(url, '_blank', features)
}

function Anchor({ open, follow, className, onClick, ...props }: AnchorProps & Behavior) {
  return (
    <a
      role="link"
      tabIndex={0}
      {...props}
      // Without an href, neither the pointer (nor, on iOS, the click itself) comes by default.
      className={className ? `cursor-pointer ${className}` : 'cursor-pointer'}
      onClick={(event) => {
        onClick?.(event)
        if (event.defaultPrevented) {
          return
        }
        if (follow && !wantsNewTab(event)) {
          follow(event)
        } else {
          event.preventDefault()
          open()
        }
      }}
      onAuxClick={(event) => {
        if (event.button === 1) {
          event.preventDefault()
          open()
        }
      }}
      // A middle click starts the page's autoscroll in some setups: not on a link.
      onMouseDown={(event) => {
        if (event.button === 1) {
          event.preventDefault()
        }
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Enter') {
          return
        }
        event.preventDefault()
        if (follow && !wantsNewTab(event)) {
          // A plain click, followed as one.
          event.currentTarget.click()
        } else {
          open()
        }
      }}
    />
  )
}

/** A link to a page of the app. */
export function Link({ to, ...props }: AnchorProps & { to: To }) {
  const href = useHref(to)
  // React Router's own handling of a click: a navigation (replacing the entry when it leads to the current page).
  const follow = useLinkClickHandler<HTMLAnchorElement>(to)

  return <Anchor {...props} open={() => openInNewTab(href, 'noopener')} follow={follow} />
}

/** A link of the navigation: `aria-current="page"` while its page (or, without `end`, one below it) is shown. */
export function NavLink({ to, end = false, ...props }: AnchorProps & { to: To; end?: boolean }) {
  const active = useIsActive(to, end)

  return <Link to={to} aria-current={active ? 'page' : undefined} {...props} />
}

/** A link to another site, always opened in a new tab. */
export function ExternalLink({ href, ...props }: AnchorProps & { href: string }) {
  return <Anchor {...props} open={() => openInNewTab(href, 'noopener,noreferrer')} />
}

/** React Router's rule for a `NavLink`: the same path, or one below it unless `end`, whatever the case. */
function useIsActive(to: To, end: boolean): boolean {
  const location = useLocation().pathname.toLowerCase()
  const path = useResolvedPath(to).pathname.toLowerCase()
  const endSlash = path !== '/' && path.endsWith('/') ? path.length - 1 : path.length

  return location === path || (!end && location.startsWith(path) && location.charAt(endSlash) === '/')
}
