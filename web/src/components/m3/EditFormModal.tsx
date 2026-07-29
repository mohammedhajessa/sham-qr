import type { ReactNode } from 'react';
import ar from '../../lib/ar.js';
import { Btn } from '../ui.js';
import Modal from './Modal.js';

export type EditFormModalProps = {
  onClose: () => void;
  title: string;
  onSubmit: () => void;
  saving?: boolean;
  children: ReactNode;
  width?: number;
  open?: boolean;
};

/** Standard create/edit dialog shell (title, 20px content top spacing, cancel + save footer). */
export default function EditFormModal({
  onClose,
  title,
  onSubmit,
  saving = false,
  children,
  width = 520,
  open = true,
}: EditFormModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      width={width}
      footer={
        <>
          <Btn variant="secondary" onClick={onClose}>{ar.cancel}</Btn>
          <Btn variant="primary" onClick={onSubmit} disabled={saving}>
            {saving ? ar.saving : ar.save}
          </Btn>
        </>
      }
    >
      {children}
    </Modal>
  );
}
