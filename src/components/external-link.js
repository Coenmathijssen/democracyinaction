/**
 * External link: a link to a CMS item that opens another site when the item has one.
 *
 * Webflow can't bind one link to "this field, or else the item's own page". So the link
 * keeps the item's page in Webflow, and the CMS field overrides it here. Without this
 * code the link still works: it opens the item's page.
 *
 * Markup (docs/markup.md): data-component="external-link" on the link, and
 * data-external-url bound to the CMS link field.
 */
const WEB_URL = /^https?:\/\//i

export default class ExternalLink {
  constructor(element) {
    if (!element) return
    this.element = element
    this.init()
  }

  init = () => {
    const url = this.element.dataset.externalUrl?.trim()
    if (!url || !WEB_URL.test(url)) return

    this.element.href = url
    this.element.target = '_blank'
    this.element.rel = 'noopener'
  }
}
