import { useLayoutEffect, useRef, type ComponentProps } from 'react';

interface ProjectDialogProps extends Pick<ComponentProps<'dialog'>, 'aria-label' | 'aria-labelledby' | 'className' | 'children'> {
  onDismiss: () => void;
}

// Native modality keeps keyboard focus and assistive technology inside the overlay.
// Close before unmounting so the browser restores the opener even on Escape.
export function ProjectDialog({ onDismiss, children, className, ...name }: ProjectDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      {...name}
      aria-modal="true"
      className={`ml-dialog ${className}`}
      onCancel={(event) => {
        event.preventDefault();
        onDismiss();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onDismiss();
      }}
    >
      {children}
    </dialog>
  );
}
