import EventsFilter from '@/components/events-filter'
import ExternalLink from '@/components/external-link'
import HeaderBackdrop from '@/components/header-backdrop'
import HeaderScroll from '@/components/header-scroll'
import HeaderSearch from '@/components/header-search'
import Modal from '@/components/modal'
import NewsletterForm from '@/components/newsletter-form'

const components = {
  'events-filter': EventsFilter,
  'external-link': ExternalLink,
  'header-backdrop': HeaderBackdrop,
  'header-scroll': HeaderScroll,
  'header-search': HeaderSearch,
  modal: Modal,
  'newsletter-form': NewsletterForm,
}

class App {
  instances = new Map()

  init = () => {
    document.querySelectorAll('[data-component]').forEach((element) => {
      const Component = components[element.dataset.component]
      if (!Component || this.instances.has(element)) return
      this.instances.set(element, new Component(element))
    })
  }
}

export const app = new App()
