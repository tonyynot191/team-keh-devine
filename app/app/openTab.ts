// Next.js keeps the mounted screens and updates usePathname().
export function openTab(href: string) {
  if (window.location.pathname + window.location.search !== href) {
    window.history.pushState(null, "", href);
  }
}
