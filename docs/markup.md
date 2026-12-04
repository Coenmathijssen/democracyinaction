# Markup rules

How Webflow markup connects to the code. Set attributes in the Designer under
Element settings > Custom attributes.

## Conventions

- `data-component="<name>"` on a component's root. `src/core/app.js` creates
  `new Component(element)` for every match and keeps it in `app.instances`
  (also `window.dia.instances` in the console).
- `data-js="<name>"` on elements the code needs inside that root.
- Use attributes, not `js-` classes, for JS hooks. In Webflow a second class on an
  element becomes a combo class, which is easy to style by accident in the
  Designer, and classes get renamed when styles are tidied up.
- Classes are for styling only and are managed in the Designer. Code never
  styles by class; the CSS in `src/styles` only handles what the Designer can't.
- Classes made for this code start with `cc-`, so they stand apart from the site's own
  classes: the Webflow classes of its components and the state classes the code toggles.
- State classes: code may toggle a `cc-` combo class (like `.nav-container.cc-scrolled`)
  whose styles live in Webflow. It never queries elements by them. To edit one in the
  Designer, add the combo to the element, style it, and remove it again. Don't run
  "Clean up unused styles" without keeping these: they look unused in the Designer.

## Header

The **Navbar** component, on every page.

- `.navbar` is `position: fixed` at the top. `.main-wrapper` reserves its full height
  with `padding-top`, so content starts below it on every page.
- Header height: 7em on desktop (112px at 1512px), 5.5em from 480 to 991px, 5em at
  479px and below. `.main-wrapper`'s padding-top and the Home hero use these numbers.
- `.nav-container` sets the header height directly (`height` 7em / 5.5em / 5em, no
  vertical padding; the content is centred with `align-items: center`).
- Once the page scrolls 16px, the **header-scroll** component adds `cc-scrolled` to
  `.nav-container`, which sets a slimmer height (5.25em / 4.5em, so 84 / 72px). At 767px
  and below the code doesn't add it, so the header keeps its full height on mobile. The
  code uses an IntersectionObserver, not a scroll listener. The height transition on
  `.nav-container` is 350ms `cubic-bezier(0.22, 1, 0.36, 1)`, the CSS twin of GSAP's
  `power4.out` used by the search panel. The header is fixed and the reserved space
  doesn't change, so nothing on the page moves.

- Both logos (`.nav-brand-logo-link` and `.cc-nav-search-logo`) sit 0.125em (2px) above
  centre with `position: relative; top: -0.125em`. They are centred mathematically, but
  the logo's shape makes them look low, so this centres them by eye.

### Home hero under the header

On Home the hero's background continues behind the header:

```
.main-wrapper                                       padding-top 7em / 5.5em / 5em (the header's space)
  Navbar
  section.section.overflow-hidden.cc-under-header   margin-top -7em / -5.5em / -5em (pulls the hero under the header)
    .section-bg.gradient-home-hero                  padding-top 7em / 5.5em / 5em, data-header-backdrop
```

`data-header-backdrop` tells the **header-backdrop** component (on `.navbar-bg`) to
paint the header with that element's background, cut from the same spot. The hero
and header then read as one surface at the top, and while scrolling the header keeps
the hero's top edge. It supports `background-size: cover`, which the hero uses. Pages
without a `data-header-backdrop` element keep `.navbar-bg`'s own image.

`.navbar-bg`'s own image is sized for the full header height and anchored to the top
(`background-position: 50% 0%`), so when the header slims the image is clipped at the
bottom instead of rescaled. `background-size` is `max(100%, 120.3em) auto` on desktop
(120.3em is 7em times the image's 3024 / 176 aspect ratio, so it covers the full height
and still fills ultra-wide screens), `auto 5.5em` at 991px and `auto 5em` at 479px. If the
image changes, update 120.3em to 7em × its width / height.

If the header height changes, update these numbers in `.main-wrapper`, `.cc-under-header`
and `.gradient-home-hero`.

## Header search

Lives in the **Navbar** component, so it is on every page that uses it.

```
.navbar                                      data-component="header-search"
  .nav-container                             data-component="header-scroll", height 7em / 5.5em / 5em, slimmer with .cc-scrolled
    .nav-right-wrapper                       gap 5em (0.6667em at tablet and below)
      .nav-menu
      .cc-nav-actions                        gap 1em
        .nav-button-wrapper.for-desktop      CONTACT, height 2.625em like the search button
        .cc-nav-search-button (Link Block)   data-js="search-open"
      .menu-button
  .navbar-bg                                 data-component="header-backdrop"
  .cc-nav-search-panel                       data-js="search-panel", overflow hidden
    .cc-nav-search-inner                     data-js="search-inner"
      .cc-nav-search-logo (Link Block)       hidden at 767px and below
      Search element (native)                form .cc-nav-search-form, input .cc-nav-search-input
      .cc-nav-search-close (Link Block)      data-js="search-close"
```

- Use Webflow's native **Search** element (Add > Forms > Search). It submits to
  `/search?query=…`, the native results page.
- Optional: `data-placeholder-short="Search..."` on the search input for the
  shorter mobile placeholder (767px and below).
- Sizes are in `em`, like the rest of the nav. The Global Styles component sets a fluid
  font-size on `body` (16px at 1512px, fixed 16px at 991px and below), and `html` stays
  16px, so `rem` would not scale. Figma desktop is 1:1 (px / 16 = em); the mobile frame
  is drawn at 1.5x (72px in Figma = 48px). On the input, em is relative to its own
  font-size, hence values like 2.3333em (42px at 18px, the same height as the X).
- Icons are Code Embeds holding filled SVGs (`fill="currentColor"`, viewBox only, no
  strokes), so they take the button's text colour. The SVG has no size of its own:
  the embed's class sets it (`.cc-nav-search-icon` 1.25em, `.cc-nav-search-close-icon` 1.375em).
- Don't give the input the id `search`: the results page already uses it.
- Don't reuse the classes `Search`, `Search Input`, `Search Result List` and
  `Search Result Item`. They belong to the results page.
- `.cc-nav-search-panel` is positioned in Webflow: absolute, `top: -100%`, full width,
  the navbar's height, `overflow: hidden`. The code slides it down by its own height
  (`yPercent: 100`) and moves `.cc-nav-search-inner` the other way at the same pace, so
  the content (logo included) stays in place and the panel's edge wipes it into view.
  To edit it in the Designer, set its top to 0% temporarily and back to -100% after.
- While the search is open, touch drags don't scroll the page (a non-passive
  `touchmove` listener cancels them). On iOS a drag with the keyboard up would
  otherwise pan the visible area and carry the fixed header out of view. Taps and
  desktop scrolling aren't affected.
- The label and submit button carry `.cc-nav-search-sr-only`: hidden visually, still
  there for screen readers and for submitting with Enter.
- The placeholder is set in the Designer (Search Input settings). The short mobile
  one comes from `data-placeholder-short`.

## Newsletter form

Lives in the **CTA** component (`section#newsletter`), so it is on every page that uses
it. The **newsletter-form** component sends the signup to the Cloudflare Worker in
`worker/`, which adds the address to Mailchimp. Setup, checks and answers:
[worker/README.md](../worker/README.md).

```
Form Block .cc-newsletter                         data-component="newsletter-form", data-message-* (below)
  form#newsletter-form .cc-newsletter-form        Action = the Worker's /subscribe URL
    label .cc-sr-only
    input#newsletter-first-name                   .cc-newsletter-input, name FNAME, optional
    label .cc-sr-only
    input#newsletter-email                        .cc-newsletter-input, name EMAIL, type email, required
    submit .button-secondary.cc-newsletter-submit
  success .cc-newsletter-success                  data-js="newsletter-success"
  error .cc-newsletter-error                      data-js="newsletter-error"
    div                                           data-js="newsletter-message"
```

- The form's **Action** (Form settings) is the Worker's URL ending in `/subscribe`. The
  code posts there itself and stops the submit before Webflow's own form script sees it,
  so nothing is sent to Webflow and the Form Block's "Send to" settings don't matter.
  Without an Action the component stays off.
- Field names are the contract with the code: `EMAIL` and `FNAME`. Don't rename them.
- The code shows and hides the Form Block's own success and error blocks, so both stay
  styleable in the Designer (their "Success" and "Error" states in Form settings).
- Copy: the success text is the success block's text. Error texts sit on the Form Block
  as custom attributes, one per answer, so wording changes need no release:
  `data-message-invalid-email`, `data-message-email-refused` (Mailchimp won't take the
  address again: it bounced or was erased), `data-message-rate-limited`,
  `data-message-verification-failed`, `data-message-unavailable` and
  `data-message-offline` (the request never reached the Worker). An answer without an
  attribute shows the error block's own text.
- An address that is already subscribed gets the same success as a new one. That is on
  purpose: a separate message would let anyone test whether an address is on the list.
- The signup carries the page it was sent from (address without query and fragment). The
  Worker stores it in a Mailchimp audience field (worker/README.md).
- The button's waiting text is its "Waiting text" setting. While a signup is on its way
  the button is disabled; the dimmed look comes from `src/styles/newsletter-form.css`,
  because the Designer has no disabled state.
- Webflow's own bot check (site setting) disables every form's button until it has
  answered, which takes seconds. This form doesn't go through Webflow, so the code keeps
  its button active. The custom attribute `data-wf-no-turnstile="true"` on the `form`
  element stops Webflow from loading that check for this form at all. Only set it while
  the code is live: without the code, the button would stay disabled.
- The code adds a hidden honeypot field (`website`) to the form. It isn't in the Designer.
- `.cc-newsletter-input` copies `.cc-nav-search-input` (2.3333em high, 0.6667em radius)
  with a white 10% fill and a 12px backdrop blur for the photo behind it. The button is
  the site's `.button-secondary`; the combo `.button-secondary.cc-newsletter-submit` only
  fits its height to the inputs. At 767px and below the fields and the button stack.
- Optional: `data-turnstile-sitekey="<site key>"` on the Form Block turns on Cloudflare's
  bot check. The Worker needs the matching secret first (worker/README.md).

## Events filter

On Calls, News & Events (`section#events`). The **events-filter** component filters the
events list by organiser and by time, with chips above the list.

```
.events-blocks-wrapper                          data-component="events-filter"
  .cc-events-filter-area                        filter, list and empty state, 2.5em apart
    .cc-events-filter                           padded like .events-block, so it lines up with the date pills
      .cc-events-filter-groups
        .cc-events-filter-group                 role="group", aria-label
          .cc-events-filter-label               "Organized by" / "When"
          .cc-events-filter-chips
            button.cc-events-filter-chip        data-js="filter-chip", data-filter-group, data-filter-value
              .cc-events-filter-chip-ring
                .cc-events-filter-chip-dot      data-js="chip-dot", scale 0 at rest
                  svg.cc-events-filter-chip-icon
                    path                        data-js="checkmark-left"
                    path                        data-js="checkmark-right"
              .cc-events-filter-chip-text
      .cc-events-filter-meta
        div                                     data-js="events-count", data-label-one, data-label-other
        .cc-events-filter-clear-wrap            data-js="events-clear-wrap"
          .cc-events-filter-clear-inner
            .cc-events-filter-sep
            button.cc-events-filter-clear       data-js="events-clear"
    Collection List .events-cms-list-wrapper    all events, start date descending, no filter
      .events-cms-list                          data-js="events-list"
        .events-cms-item                        data-js="events-item", data-date, data-organizer (both bound to the CMS)
          a.events-block                        data-component="external-link", data-external-url (see External link)
          ...
            .cc-events-organizer                in the desktop and the mobile info row
              .cc-events-organizer-dot
              .para-p5                          text bound to Organized by
    .cc-events-empty                            data-js="events-empty"
```

- A chip filters on its `data-filter-group` and `data-filter-value`. The groups are
  `organizer` and `when`. For `organizer` the value is the name of an option of the CMS
  field **Organized by** (case doesn't matter); for `when` it is `upcoming` or `past`.
  To add an organiser: add the option in the CMS and copy a chip with that name as value.
- Several chips can be on at once. Chips in one group add up (this organiser or that
  one), groups narrow each other (these organisers and upcoming). Clicking an active chip
  switches it off. A group without an active chip shows everything.
- `data-organizer` and `data-date` on `.events-cms-item` are custom attributes bound to
  the CMS fields **Organized by** and **Start Date**. **Organized by** is a required
  field, so every event has an organiser. Webflow writes the date as "December 10, 2026"
  and offers no other format for an attribute; the code reads exactly that format. An
  event without a readable date counts as upcoming and sorts last.
- Upcoming or past is worked out in the browser from `data-date` (today counts as
  upcoming), so one list holds all events and nothing goes stale between two publishes.
  The code also orders the list once: upcoming first with the soonest on top, then past
  with the latest on top. Without the code the list shows Webflow's order.
- State classes, styled in Webflow: `.cc-events-filter-chip.cc-active` (selected chip),
  `.events-cms-item.cc-hidden` (filtered out), `.cc-events-empty.cc-active` (nothing
  matches), and `.cc-events-filter-clear-wrap.cc-active` (a filter is on).
- The organiser dot is yellow in Webflow. `src/styles/events-filter.css` mutes it on cards
  whose `data-organizer` isn't "Democracy in Action", because the Designer can't style by
  a CMS value. Setting that with Conditional visibility in the Designer (two dots) would
  replace the rule.
- The chip's colours change with a CSS transition on `.cc-events-filter-chip`. The dot and
  the checkmark are a GSAP timeline, built once per chip, played to select and reversed
  three times as fast to deselect (`DESELECT_SPEED` in the component). The checkmark is drawn with DrawSVG and `checkmarkEase` (`src/core/eases.js`); the
  offsets come from `src/core/delays.js`. Both plugins have to be ticked in Site
  settings > GSAP integration. Without DrawSVG the checkmark shows without the draw.
- "Clear filters" opens with `grid-template-columns: 0fr` to `1fr` on
  `.cc-events-filter-clear-wrap`, so the count slides aside instead of jumping. While
  closed the code sets `inert` on it, which keeps it out of the tab order.
- The count's words come from `data-label-one` and `data-label-other` ("event", "events").
- The chips and the clear button are real `button` elements (Custom Element with tag
  `button`). A Link Block would render as a link.

## External link

A link to a CMS item that should open another site when the item has one. Used on the
event cards (`a.events-block`): an event with **External link** filled opens that page in
a new tab, every other event opens its own page.

```
a.events-block      data-component="external-link"
                    data-external-url, bound to the CMS field External link
```

- In Webflow the link stays set to the item's own page. One link can't be bound to "this
  field, or else the page", so the **external-link** component swaps `href` when
  `data-external-url` holds a web address (http or https), and adds `target="_blank"` and
  `rel="noopener"`. Without the code the card opens the event's own page.
- `src/styles/external-link.css` turns the card's arrow 45 degrees up for those cards.
- The event's own page still exists in the CMS; the overview just no longer links to it.
- To use it on another link to a CMS item: add both attributes and bind the second one.

## Modal

A dialog that sits in the Footer component, so it is on every page. The map modal is the
first one: `data-modal="map"`.

```
dialog.cc-modal              data-component="modal"  data-modal="map"
  div.cc-modal-scrim         data-js="modal-scrim"
  div.cc-modal-panel         data-js="modal-panel"
    div.cc-modal-header
      div.cc-modal-heading   eyebrow + h2#map-modal-title
      button.cc-modal-close  data-js="modal-close"  aria-label="Close map"
    div.cc-modal-body
      iframe.cc-modal-frame  loading="lazy"  data-js="modal-preload"
```

- **Opening it:** any link on the site whose URL ends in `#map` (the `data-modal` name)
  opens the modal instead of following the link. In the Designer: Link settings > URL >
  `#map`. In rich text or a CMS link field: the same, or the full address of any page of
  the site with `#map` behind it. The **modal** component listens on the document, so a
  new link needs no attribute. Opening a page with `#map` in its address opens the modal
  on load.
- **Closing it:** the close button, a click on the scrim, or Escape.
- No element on the site may have the id `map`: Webflow's own scroll script would scroll
  to it. That is why the name sits in `data-modal` and not in an id.
- Never give `.cc-modal` a `display` value in the Designer: a closed `dialog` is hidden
  by the browser's own `display: none`, and a class would overrule that.
- The browser's `showModal()` does the focus work: focus moves into the dialog, Tab stays
  inside it, the page behind can't be clicked, and focus returns to the link on close.
- One GSAP timeline opens the modal: the scrim fades (power2), the panel is wiped in from
  its bottom edge with a clip-path (expo), and the panel's scale starts a beat later and
  lands first. To close, the same timeline is played back in 0.4 seconds; when it is back
  at the start the dialog itself closes. It is built on the first open: GSAP can't measure
  an element in a closed dialog without moving it, and moving an iframe reloads it.
- The page behind doesn't scroll while the modal is open: wheel, touch drags and the
  scroll keys are cancelled on the dialog, so there is no `overflow: hidden` and no jump.
- The map is preloaded in the background. `loading="lazy"` keeps an iframe in a closed
  dialog from loading; `data-js="modal-preload"` on it lets the component start the load
  once the page itself has loaded and the browser is idle, so the page never waits for
  the map and the map is there when the modal opens. This only happens on pages that
  have a link to `#map`; other pages don't load the map at all. Remove that attribute
  and the map only starts loading the first time the modal opens. Keep `loading="lazy"` either way:
  without it the map loads together with the page.
- To change the map, edit the iframe's `src` and `title` attributes.
- `src/styles/modal.css` only clears the browser's own `::backdrop`.
- Another modal: copy the dialog, change `data-modal` (say `video`) and the labels, and
  link to `#video`.
