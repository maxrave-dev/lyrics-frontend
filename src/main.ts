import './styles/tokens.css'
import './styles/global.css'
import './styles/components.css'
import './styles/content.css'
import './styles/search.css'
import './styles/detail.css'
import './styles/docs.css'

import { buildChrome } from './ui/chrome'
import { createRouter } from './router'

const root = document.getElementById('app-shell')
if (root) {
  const { main, setActive } = buildChrome(root)
  const router = createRouter(main, (route) => {
    setActive(route.name)
    // Route class on <body> lets CSS hide the sticky header on the search view
    // (lrclib-style home/results) while keeping it on docs/about/detail.
    document.body.dataset.route = route.name
  })
  router.start()
}
