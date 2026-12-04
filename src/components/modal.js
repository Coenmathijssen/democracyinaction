import gsap from 'gsap'
import { Delays } from '@/core/delays'

/**
 * Modal: a dialog that sits on every page and opens from any link to its name.
 * The modal with data-modal="map" opens from every link that ends in #map.
 * Markup: docs/markup.md.
 */

// The same timeline closes the modal, reversed at this speed.
const CLOSE_SPEED = 2

// Keys that would scroll the page behind the modal.
const SCROLL_KEYS = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End']

// Longest wait, in milliseconds, for a quiet moment before the preload starts.
const PRELOAD_TIMEOUT = 2000

export default class Modal {
  constructor(element) {
    if (!element) return
    this.element = element
    this.init()
  }

  init = () => {
    this.name = this.element.dataset.modal
    this.scrim = this.element.querySelector('[data-js="modal-scrim"]')
    this.panel = this.element.querySelector('[data-js="modal-panel"]')
    if (!this.name || !this.scrim || !this.panel || !this.element.showModal) return

    this.hash = `#${this.name}`
    this.closers = [this.scrim, ...this.element.querySelectorAll('[data-js="modal-close"]')]
    this.preloads = [...this.element.querySelectorAll('[data-js="modal-preload"]')]
    this.opened = false
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    this.bindEvents()
    this.schedulePreload()

    if (window.location.hash === this.hash) this.open()
  }

  destroy = () => {
    this.timeline?.kill()
    this.closers?.forEach((closer) => closer.removeEventListener('click', this.close))
    this.element.removeEventListener('cancel', this.handleCancel)
    this.element.removeEventListener('close', this.handleClose)
    this.element.removeEventListener('wheel', this.preventScroll)
    this.element.removeEventListener('touchmove', this.preventScroll)
    document.removeEventListener('click', this.handleDocumentClick)
    document.removeEventListener('keydown', this.handleKeydown)
    window.removeEventListener('load', this.preloadWhenIdle)
  }

  // Built on the first open, not on load. To read the panel's transform GSAP needs it
  // rendered, and for an element in a closed dialog it would move the panel to the end of
  // the page for a moment. Moving an iframe reloads it, so the map would load on every page.
  createTimeline = () => {
    this.timeline = gsap
      .timeline({ paused: true, onReverseComplete: this.handleReverseComplete })
      .fromTo(this.scrim, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power2.out' })
      .fromTo(
        this.panel,
        { opacity: 0, yPercent: 3, scale: 0.97 },
        { opacity: 1, yPercent: 0, scale: 1, duration: 0.5, ease: 'power4.out' },
        '<' + Delays.Two,
      )
  }

  bindEvents = () => {
    this.closers.forEach((closer) => closer.addEventListener('click', this.close))
    this.element.addEventListener('cancel', this.handleCancel)
    this.element.addEventListener('close', this.handleClose)
    // Nothing inside the modal scrolls, so a wheel turn or a drag on it would only move
    // the page behind. Cancelling them keeps the page still without `overflow: hidden`,
    // which makes the page jump where scrollbars take up space.
    this.element.addEventListener('wheel', this.preventScroll, { passive: false })
    this.element.addEventListener('touchmove', this.preventScroll, { passive: false })
    document.addEventListener('click', this.handleDocumentClick)
    document.addEventListener('keydown', this.handleKeydown)
  }

  // An iframe with loading="lazy" in a closed dialog waits until the modal opens. The ones
  // marked for preload start earlier, in the background: after the page itself has loaded
  // and the browser has a quiet moment, so the page never waits for them. Only on pages
  // with a link to this modal; the others would load it for nothing.
  schedulePreload = () => {
    if (!this.preloads.length || !this.hasTrigger()) return

    if (document.readyState === 'complete') this.preloadWhenIdle()
    else window.addEventListener('load', this.preloadWhenIdle, { once: true })
  }

  preloadWhenIdle = () => {
    if (window.requestIdleCallback) window.requestIdleCallback(this.preload, { timeout: PRELOAD_TIMEOUT })
    else setTimeout(this.preload)
  }

  preload = () => {
    this.preloads.forEach((frame) => {
      frame.loading = 'eager'
    })
  }

  // One listener for every trigger, so links added later in the Designer, in rich text
  // or in the CMS work without their own setup.
  isTrigger = (link) => link.hash === this.hash && link.origin === window.location.origin

  hasTrigger = () => [...document.links].some(this.isTrigger)

  handleDocumentClick = (event) => {
    const link = event.target.closest?.('a[href]')
    if (!link || !this.isTrigger(link)) return

    event.preventDefault()
    this.open()
  }

  // Escape: play the timeline back first; handleReverseComplete then closes the dialog.
  handleCancel = (event) => {
    event.preventDefault()
    this.close()
  }

  // The dialog is closed, by handleReverseComplete or by the browser itself.
  handleClose = () => {
    this.opened = false
    this.timeline?.pause(0)
  }

  handleReverseComplete = () => this.element.close()

  handleKeydown = (event) => {
    if (!this.opened) return

    const onButton = Boolean(event.target.closest?.('button'))
    if (SCROLL_KEYS.includes(event.key) || (event.key === ' ' && !onButton)) event.preventDefault()
  }

  preventScroll = (event) => event.preventDefault()

  open = () => {
    if (this.opened) return

    this.opened = true
    // showModal() keeps focus inside the dialog and close() hands it back to the trigger.
    if (!this.element.open) this.element.showModal()
    if (!this.timeline) this.createTimeline()

    if (this.reducedMotion) this.timeline.progress(1)
    else this.timeline.timeScale(1).play()
  }

  close = () => {
    if (!this.opened) return

    this.opened = false

    if (this.reducedMotion) this.element.close()
    else this.timeline.timeScale(CLOSE_SPEED).reverse()
  }
}
