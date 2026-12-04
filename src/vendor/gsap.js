/**
 * GSAP comes from Webflow's GSAP integration (Site settings > GSAP integration), which
 * loads the core and the ticked plugins as globals before this bundle runs.
 * Plugins that aren't ticked are undefined here, so check before using one.
 */
const { gsap, ScrollTrigger, DrawSVGPlugin, CustomEase } = window

if (!gsap) console.warn('[dia] GSAP not found. Turn it on in Site settings > GSAP integration.')

const plugins = [ScrollTrigger, DrawSVGPlugin, CustomEase].filter(Boolean)
if (gsap && plugins.length) gsap.registerPlugin(...plugins)

export default gsap
export { gsap, ScrollTrigger, DrawSVGPlugin, CustomEase }
