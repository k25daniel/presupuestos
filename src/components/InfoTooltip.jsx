import React, { useState, useRef, useEffect } from 'react';
import { Info, X } from 'lucide-react';

export function InfoTooltip({
  title = 'Información',
  content,
  children,
  size = 14,
  style = {}
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  return (
    <div 
      ref={containerRef} 
      style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', ...style }}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen(prev => !prev);
        }}
        title="Más información"
        style={{
          background: isOpen ? 'var(--accent-cyan-bg)' : 'var(--bg-subtle)',
          border: '1px solid',
          borderColor: isOpen ? 'var(--accent-cyan)' : 'var(--border-subtle)',
          color: isOpen ? 'var(--accent-cyan)' : 'var(--text-muted)',
          width: '20px',
          height: '20px',
          borderRadius: '50%',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          padding: 0,
          transition: 'all 0.15s ease'
        }}
      >
        <Info size={size} />
      </button>

      {isOpen && (
        <div
          className="glass-layer-3"
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            bottom: 'calc(100% + 8px)',
            left: '50%',
            transform: 'translateX(-50%)',
            borderRadius: 'var(--radius-md)',
            padding: '16px',
            zIndex: 1000,
            width: 'max-content',
            maxWidth: '280px',
            fontSize: 'var(--text-caption)',
            color: 'var(--text-primary)',
            lineHeight: 1.5,
            animation: 'fadeIn 0.15s ease-out'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '8px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '4px' }}>
            <span className="type-caption" style={{ fontWeight: 700, color: 'var(--accent-color)' }}>
              {title}
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                padding: '2px',
                display: 'flex'
              }}
            >
              <X size={13} />
            </button>
          </div>
          <div>
            {content || children}
          </div>
        </div>
      )}
    </div>
  );
}
