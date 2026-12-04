import { CustomEase } from 'gsap'

/**
 * Custom eases, shared by the GSAP timelines. They need the CustomEase plugin
 * (Site settings > GSAP integration). Without it they fall back to a built-in ease.
 */

// A quick start that settles softly. Used for the checkmark in the filter chips.
export const checkmarkEase = CustomEase
  ? CustomEase.create('checkmarkEase', '0.17, 0.17, 0.00, 1.00')
  : 'power3.out'
