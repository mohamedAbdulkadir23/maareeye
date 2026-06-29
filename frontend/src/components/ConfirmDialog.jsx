import Modal from './Modal.jsx';

export default function ConfirmDialog({
  show, title = 'Are you sure?', message, confirmLabel = 'Confirm',
  cancelLabel = 'Cancel', onConfirm, onClose, danger,
}) {
  return (
    <Modal
      show={show}
      onClose={onClose}
      title={title}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>{cancelLabel}</button>
          <button
            className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
            onClick={() => { onConfirm?.(); onClose?.(); }}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="text-muted-2">{message}</div>
    </Modal>
  );
}
