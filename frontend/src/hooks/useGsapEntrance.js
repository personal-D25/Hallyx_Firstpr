import { useEffect, useRef } from 'react';
import gsap from 'gsap';

/**
 * GSAP entrance animation on mount.
 * Animates elements matching `selector` from blurred, offset state to visible.
 * Returns a ref to the GSAP context for cleanup.
 *
 * @param {string|React.RefObject} selector - CSS selector or React ref
 * @param {object} options - Animation overrides
 */
function useGsapEntrance(selector, options = {}) {
  const ctxRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(selector, {
        y:       options.y       ?? 40,
        opacity: 0,
        filter:  'blur(8px)',
        stagger: options.stagger ?? 0.06,
        duration: options.duration ?? 0.7,
        ease:    options.ease     ?? 'power3.out',
        delay:   options.delay    ?? 0,
        clearProps: 'filter',
      });
    });
    ctxRef.current = ctx;

    return () => ctx.revert();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return ctxRef;
}

export default useGsapEntrance;
