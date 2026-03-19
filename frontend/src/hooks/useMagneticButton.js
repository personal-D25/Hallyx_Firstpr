import { useEffect, useRef } from 'react';

/**
 * Magnetic button effect — button floats toward the cursor when within range.
 * @param {React.RefObject} ref - Ref to the button element
 * @param {number} range - Pixel range to activate the effect (default 40)
 */
function useMagneticButton(ref, range = 40) {
  useEffect(() => {
    const el = ref?.current;
    if (!el) return;

    const handleMouseMove = (e) => {
      const rect    = el.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const dx      = e.clientX - centerX;
      const dy      = e.clientY - centerY;
      const dist    = Math.sqrt(dx * dx + dy * dy);

      if (dist < range) {
        const factor = (range - dist) / range;
        el.style.transform = `translate(${dx * factor * 0.3}px, ${dy * factor * 0.3}px)`;
        el.style.transition = 'transform 0.1s ease';
      } else {
        el.style.transform = 'translate(0, 0)';
        el.style.transition = 'transform 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
      }
    };

    const handleMouseLeave = () => {
      el.style.transform  = 'translate(0, 0)';
      el.style.transition = 'transform 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
    };

    window.addEventListener('mousemove', handleMouseMove);
    el.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      el.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [ref, range]);
}

export default useMagneticButton;
