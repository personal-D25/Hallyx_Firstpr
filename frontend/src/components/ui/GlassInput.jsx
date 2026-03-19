import React from 'react';

/**
 * Glass input/textarea/select component with validation state styling.
 * as: 'input' | 'textarea' | 'select'
 * validationState: 'error' | 'valid' | ''
 */
const GlassInput = React.forwardRef(({
  as               = 'input',
  className        = '',
  validationState  = '',
  children,
  ...props
}, ref) => {
  const Tag = as;
  const stateClass = validationState ? validationState : '';

  return (
    <Tag
      ref={ref}
      className={`glass-input ${stateClass} ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
});

GlassInput.displayName = 'GlassInput';
export default GlassInput;
