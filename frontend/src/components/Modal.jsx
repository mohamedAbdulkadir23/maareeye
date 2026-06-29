import { useEffect, useRef } from 'react';
import * as bootstrap from 'bootstrap';

export default function Modal({ show, title, onClose, children, footer, size = '' }) {
  const ref = useRef(null);
  const instRef = useRef(null);

  useEffect(() => {
    if (!ref.current) return;
    const inst = bootstrap.Modal.getOrCreateInstance(ref.current, {
      backdrop: 'static',
      focus: true,
    });
    instRef.current = inst;

    const node = ref.current;
    const onHidden = () => onClose?.();
    node.addEventListener('hidden.bs.modal', onHidden);
    return () => {
      node.removeEventListener('hidden.bs.modal', onHidden);
    };
  }, [onClose]);

  useEffect(() => {
    if (!instRef.current) return;
    if (show) instRef.current.show();
    else instRef.current.hide();
  }, [show]);

  return (
    <div className="modal fade" tabIndex="-1" ref={ref} aria-hidden="true">
      <div className={`modal-dialog modal-dialog-centered ${size ? `modal-${size}` : ''}`}>
        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 18 }}>
          <div className="modal-header border-0 pb-0">
            <h5 className="modal-title fw-bold">{title}</h5>
            <button type="button" className="btn-close" onClick={onClose} aria-label="Close" />
          </div>
          <div className="modal-body">{children}</div>
          {footer && <div className="modal-footer border-0 pt-0">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
