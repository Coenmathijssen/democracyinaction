import gsap, { DrawSVGPlugin } from 'gsap'
import { Delays } from '@/core/delays'
import { checkmarkEase } from '@/core/eases'

const UPCOMING = 'upcoming'
const PAST = 'past'

// How much faster a chip's timeline runs backwards: switching a chip off takes 0.1s.
const DESELECT_SPEED = 3

/**
 * Events filter: chips above the events list that filter it by organiser and by time.
 * Chips in one group add up (organiser A or B), groups narrow each other (A and
 * upcoming), and a group without an active chip shows everything. The chip, list and
 * empty states are Webflow classes (cc-active, cc-hidden); the code toggles them and
 * plays the checkmark.
 *
 * Whether an event is upcoming or past is worked out here from its date, so the list
 * stays right on the days between two publishes. The list is also put in reading
 * order once: upcoming events first (soonest on top), then past ones (latest on top).
 *
 * Markup (docs/markup.md): data-component="events-filter" on .events-blocks-wrapper.
 */
export default class EventsFilter {
  constructor(element) {
    if (!element) return
    this.element = element
    this.init()
  }

  init = () => {
    this.list = this.element.querySelector('[data-js="events-list"]')
    this.chips = [...this.element.querySelectorAll('[data-js="filter-chip"]')].map(this.createChip)
    if (!this.list || !this.chips.length) return

    this.count = this.element.querySelector('[data-js="events-count"]')
    this.clearButton = this.element.querySelector('[data-js="events-clear"]')
    this.clearWrap = this.element.querySelector('[data-js="events-clear-wrap"]')
    this.empty = this.element.querySelector('[data-js="events-empty"]')
    this.defaultOrganizer = this.element.dataset.defaultOrganizer ?? ''
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    this.today = today.getTime()

    this.items = [...this.list.querySelectorAll('[data-js="events-item"]')].map(this.createItem)
    this.sortItems()
    this.items.forEach(this.fillOrganizer)
    this.createListTimeline()
    this.bindEvents()
    this.update({ animate: false })
  }

  destroy = () => {
    this.chips?.forEach((chip) => {
      chip.element.removeEventListener('click', this.handleChipClick)
      chip.timeline.kill()
    })
    this.clearButton?.removeEventListener('click', this.handleClearClick)
    this.listTimeline?.kill()
  }

  createChip = (element) => ({
    element,
    group: element.dataset.filterGroup,
    value: this.normalize(element.dataset.filterValue),
    active: false,
    timeline: this.createChipTimeline(element),
  })

  // Built once per chip: played to select it, reversed at DESELECT_SPEED to deselect it.
  createChipTimeline = (element) => {
    const dot = element.querySelector('[data-js="chip-dot"]')
    const checkmarkLeft = element.querySelector('[data-js="checkmark-left"]')
    const checkmarkRight = element.querySelector('[data-js="checkmark-right"]')
    const timeline = gsap.timeline({ paused: true })
    if (!dot) return timeline

    // The dot waits at scale 0 (set in Webflow) and fills the ring. force3D is off because
    // GSAP's 3D layer is dropped when the tween ends, which shifts the checkmark a fraction
    // of a pixel.
    timeline.to(dot, { scale: 1, duration: 0.3, ease: checkmarkEase, force3D: false })

    // Without DrawSVG the checkmark is simply there and scales in with the dot.
    if (!DrawSVGPlugin || !checkmarkLeft || !checkmarkRight) return timeline

    gsap.set([checkmarkLeft, checkmarkRight], { drawSVG: '0% 0%' })

    return timeline
      .to(checkmarkLeft, { drawSVG: '0% 100%', duration: 0.1, ease: 'none' }, '<')
      .to(checkmarkRight, { drawSVG: '0% 100%', duration: 0.2, ease: checkmarkEase }, '<' + Delays.Four)
  }

  createItem = (element) => {
    const time = Date.parse(element.dataset.date ?? '')
    const dated = !Number.isNaN(time)

    return {
      element,
      time: dated ? time : Number.MAX_SAFE_INTEGER,
      // Keyed by a chip's data-filter-group. An event without an organiser counts as the
      // default one; one without a date as upcoming.
      filters: {
        organizer: this.normalize(element.dataset.organizer || this.defaultOrganizer),
        when: dated && time < this.today ? PAST : UPCOMING,
      },
    }
  }

  // Replayed on every filter change, so the new result fades in as one. immediateRender
  // is off: a fromTo would otherwise put the list in its hidden start state right here.
  createListTimeline = () => {
    this.listTimeline = gsap
      .timeline({ paused: true })
      .fromTo(
        [this.list, this.empty].filter(Boolean),
        { autoAlpha: 0, y: 12 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.4,
          ease: 'power3.out',
          clearProps: 'transform',
          immediateRender: false,
        },
      )
  }

  bindEvents = () => {
    this.chips.forEach((chip) => chip.element.addEventListener('click', this.handleChipClick))
    this.clearButton?.addEventListener('click', this.handleClearClick)
  }

  handleChipClick = (event) => {
    const clicked = this.chips.find((chip) => chip.element === event.currentTarget)

    this.setChip(clicked, !clicked.active)
    this.update()
  }

  handleClearClick = () => {
    const [firstActive] = this.chips.filter((chip) => chip.active)

    this.chips.forEach((chip) => this.setChip(chip, false))
    this.update()
    // The clear button is about to hide, so hand the focus back to the chips.
    firstActive?.element.focus({ preventScroll: true })
  }

  setChip = (chip, active) => {
    if (chip.active === active) return

    chip.active = active
    chip.element.classList.toggle('cc-active', active)
    chip.element.setAttribute('aria-pressed', String(active))

    if (this.reducedMotion) chip.timeline.progress(active ? 1 : 0)
    else if (active) chip.timeline.timeScale(1).play()
    else chip.timeline.timeScale(DESELECT_SPEED).reverse()
  }

  update = ({ animate = true } = {}) => {
    const groups = this.getActiveGroups()
    const filtered = groups.length > 0

    this.items.forEach((item) => {
      item.visible = groups.every(([group, values]) => values.has(item.filters[group]))
      item.element.classList.toggle('cc-hidden', !item.visible)
    })

    const total = this.items.filter((item) => item.visible).length

    this.empty?.classList.toggle('cc-active', !total)
    this.setCount(total)

    if (this.clearWrap) {
      this.clearWrap.classList.toggle('cc-active', filtered)
      this.clearWrap.inert = !filtered
    }

    if (animate && !this.reducedMotion) this.listTimeline.restart()
  }

  // The active values per group, as [group, Set of values] pairs. A group without an
  // active chip is left out, so it filters nothing.
  getActiveGroups = () => {
    const groups = new Map()

    this.chips
      .filter((chip) => chip.active)
      .forEach((chip) => groups.set(chip.group, (groups.get(chip.group) ?? new Set()).add(chip.value)))

    return [...groups]
  }

  // The words come from the markup, so the copy stays editable in Webflow.
  setCount = (total) => {
    if (!this.count) return

    const { labelOne = 'event', labelOther = 'events' } = this.count.dataset
    this.count.textContent = `${total} ${total === 1 ? labelOne : labelOther}`
  }

  // Upcoming events first, soonest on top. Then past events, latest on top.
  sortItems = () => {
    const upcoming = this.items.filter((item) => item.filters.when === UPCOMING)
    const past = this.items.filter((item) => item.filters.when === PAST)

    upcoming.sort((a, b) => a.time - b.time)
    past.sort((a, b) => b.time - a.time)

    const sorted = [...upcoming, ...past]
    const moved = sorted.some((item, index) => item !== this.items[index])

    this.items = sorted
    if (moved) this.list.append(...sorted.map((item) => item.element))
  }

  // The organiser tag on a card: events without an organiser get the default one's
  // name, and other organisers a muted dot.
  fillOrganizer = (item) => {
    const isDefault = item.filters.organizer === this.normalize(this.defaultOrganizer)

    item.element.querySelectorAll('[data-js="events-organizer-name"]').forEach((name) => {
      if (name.textContent.trim()) return

      name.textContent = this.defaultOrganizer
      // Webflow hides an element bound to an empty CMS field with this class.
      name.classList.remove('w-dyn-bind-empty')
    })
    item.element.querySelectorAll('[data-js="events-organizer-dot"]').forEach((dot) => {
      dot.classList.toggle('cc-muted', !isDefault)
    })
  }

  normalize = (value = '') => value.trim().toLowerCase()
}
