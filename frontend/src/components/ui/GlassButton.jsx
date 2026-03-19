import React, { useRef } from 'react';
import useMagneticButton from '../../hooks/useMagneticButton';

/**
 * Glass button with optional magnetic effect and variants.
 * variant: 'primary' | 'ghost' | 'danger' | 'icon'
 */
const GlassButton = React.forwardRef(({
  children,
  variant      = 'primary',
  magnetic     = false,
  className    = '',
  disabled     = false,
  onClick,
  type         = 'button',
  style        = {},
  ...props
}, ref) => {
  const localRef = useRef(null);
  const buttonRef = ref || localRef;

  useMagneticButton(magnetic ? buttonRef : null, 60);

  const variantClass = {
    primary: 'btn-primary',
    ghost:   'btn-ghost',
    danger:  'btn-danger',
    icon:    'btn-icon',
  }[variant] || 'btn-primary';

  return (
    <button
      ref={buttonRef}
      type={type}
      className={`${variantClass} ${className}`}
      disabled={disabled}
      onClick={onClick}
      style={style}
      {...props}
    >
      {children}
    </button>
  );
});

GlassButton.displayName = 'GlassButton';
export default GlassButton;
