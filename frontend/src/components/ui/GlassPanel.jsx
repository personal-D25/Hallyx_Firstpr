import React from 'react';

/**
 * Reusable glass-morphism panel wrapper.
 * Applies the .glass-panel CSS class with optional extra className/style.
 */
const GlassPanel = React.forwardRef(({ children, className = '', style = {}, onClick, ...props }, ref) => (
  <div
    ref={ref}
    className={`glass-panel ${className}`}
    style={style}
    onClick={onClick}
    {...props}
  >
    {children}
  </div>
));

GlassPanel.displayName = 'GlassPanel';
export default GlassPanel;
