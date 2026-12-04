import { app } from '@/core/app'
import '@/styles/events-filter.css'
import '@/styles/external-link.css'
import '@/styles/header-search.css'
import '@/styles/modal.css'
import '@/styles/newsletter-form.css'

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', app.init)
} else {
  app.init()
}

window.dia = app
