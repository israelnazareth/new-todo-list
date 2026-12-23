import { useRef, useState } from 'react';
import { Trash } from 'phosphor-react';
import styles from './SwipeToDelete.module.css';

const DIRECTION_LOCK_PX = 10;
const DELETE_RATIO = 0.35;
const EXIT_ANIMATION_MS = 200;

interface ISwipeToDeleteProps {
  children: React.ReactNode;
  disabled: boolean;
  onDelete: () => void;
}

// Só responde ao toque: com o mouse, arrastar reordena a lista
export function SwipeToDelete({
  children,
  disabled,
  onDelete,
}: ISwipeToDeleteProps) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const [isSwiping, setIsSwiping] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [offset, setOffset] = useState(0);

  function reset() {
    start.current = null;
    setIsSwiping(false);
    setOffset(0);
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (disabled || isLeaving) return;
    if (event.pointerType === "mouse" || !event.isPrimary) return;

    start.current = { x: event.clientX, y: event.clientY };
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!start.current || !event.isPrimary) return;
    if (disabled) return reset();

    const deltaX = event.clientX - start.current.x;
    const deltaY = event.clientY - start.current.y;

    if (!isSwiping) {
      if (Math.hypot(deltaX, deltaY) < DIRECTION_LOCK_PX) return;
      if (Math.abs(deltaY) >= Math.abs(deltaX)) return reset();
      setIsSwiping(true);
    }

    setOffset(deltaX);
  }

  function handlePointerUp(event: React.PointerEvent<HTMLDivElement>) {
    if (!start.current || !event.isPrimary) return;

    const width = event.currentTarget.offsetWidth;
    if (disabled || !isSwiping || Math.abs(offset) < width * DELETE_RATIO) {
      return reset();
    }

    start.current = null;
    setIsSwiping(false);
    setIsLeaving(true);
    setOffset(Math.sign(offset) * width);
    setTimeout(onDelete, EXIT_ANIMATION_MS);
  }

  return (
    <div
      className={`${styles.wrapper} ${offset !== 0 ? styles.revealed : ""}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={reset}
    >
      {offset !== 0 && (
        <Trash
          size={24}
          className={`${styles.icon} ${
            offset > 0 ? styles.iconLeft : styles.iconRight
          }`}
        />
      )}
      <div
        className={styles.content}
        style={{
          transform: offset !== 0 ? `translateX(${offset}px)` : undefined,
          transition: isSwiping
            ? "none"
            : `transform ${EXIT_ANIMATION_MS}ms ease-out`,
        }}
      >
        {children}
      </div>
    </div>
  );
}
