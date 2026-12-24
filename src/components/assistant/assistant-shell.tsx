// Handle drawer sizing, docking and standalone layout for the shared workspace.

import { GSDrawer, HeaderLeft } from '@gpustack/core-ui';
import { Drawer, Flex } from 'antd';
import {
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode
} from 'react';
import { createPortal } from 'react-dom';
import styles from './index.module.less';

const assistantDockInset = '--assistant-dock-inset';
const minPanelWidth = 360;

type DockDrag = {
  handle: HTMLDivElement;
  pointerId: number;
  startX: number;
  startWidth: number;
  nextWidth: number;
  frame?: number;
};

function releaseDockDrag({ handle, pointerId, frame }: DockDrag) {
  if (frame !== undefined) window.cancelAnimationFrame(frame);
  if (handle.hasPointerCapture(pointerId)) {
    handle.releasePointerCapture(pointerId);
  }
}

type ShellProps = {
  standalone: boolean;
  docked: boolean;
  dockWidth: number;
  maxPanelWidth: number;
  setPanelWidth: (width: number) => void;
  otherDrawerOpen: boolean;
  visibleOpen: boolean;
  restoreFocus: boolean;
  afterOpenChange: (visible: boolean) => void;
  onClose: () => void;
  title: ReactNode;
  footer: ReactNode;
  children: ReactNode;
};

export default function AssistantShell({
  standalone,
  title,
  footer,
  children,
  ...drawer
}: ShellProps) {
  if (standalone) {
    return (
      <Flex
        vertical
        gap="middle"
        style={{ height: '100%', maxWidth: 960, marginInline: 'auto' }}
      >
        <HeaderLeft>{title}</HeaderLeft>
        <div style={{ flex: 1, minHeight: 0 }}>{children}</div>
        {footer}
      </Flex>
    );
  }
  return (
    <AssistantDrawer {...drawer} title={title} footer={footer}>
      {children}
    </AssistantDrawer>
  );
}

function AssistantDrawer({
  docked,
  dockWidth,
  maxPanelWidth,
  setPanelWidth,
  otherDrawerOpen,
  visibleOpen,
  restoreFocus,
  afterOpenChange,
  title,
  footer,
  onClose,
  children
}: Omit<ShellProps, 'standalone'>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DockDrag>();
  // Retain the conversation and its card state when the drawer mode changes.
  const [body] = useState(() => {
    const element = document.createElement('div');
    element.style.height = '100%';
    return element;
  });
  const DrawerComponent = docked ? Drawer : GSDrawer;
  const insetActive = docked && visibleOpen;
  const width = insetActive ? dockWidth : 0;

  useLayoutEffect(() => {
    const element = containerRef.current;
    // A layout change can interrupt a drag whose DOM width React did not write.
    if (element && element.style.width !== `${width}px`) {
      element.style.width = `${width}px`;
    }
    return () => {
      const drag = dragRef.current;
      if (!drag) return;
      dragRef.current = undefined;
      releaseDockDrag(drag);
    };
  }, [width, insetActive, maxPanelWidth]);

  useLayoutEffect(() => {
    const element = containerRef.current;
    if (!insetActive || !element) return;

    const rootStyle = document.documentElement.style;
    let lastInset: number | undefined;
    let frame: number | undefined;
    const syncInset = () => {
      const { left } = element.getBoundingClientRect();
      const inset = Math.max(0, Math.round(window.innerWidth - left));
      if (inset === lastInset) return;
      rootStyle.setProperty(assistantDockInset, `${inset}px`);
      lastInset = inset;
    };
    const scheduleInset = () => {
      if (frame !== undefined) return;
      frame = window.requestAnimationFrame(() => {
        frame = undefined;
        syncInset();
      });
    };
    const observer = new window.ResizeObserver(scheduleInset);
    syncInset();
    observer.observe(element, { box: 'border-box' });
    window.addEventListener('resize', scheduleInset);
    return () => {
      if (frame !== undefined) window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', scheduleInset);
      rootStyle.removeProperty(assistantDockInset);
    };
  }, [insetActive]);

  const startResize = (event: PointerEvent<HTMLDivElement>) => {
    const element = containerRef.current;
    if (event.button !== 0 || dragRef.current || !element) return;

    event.preventDefault();
    const handle = event.currentTarget;
    handle.setPointerCapture(event.pointerId);
    handle.dataset.dragging = 'true';
    const startWidth = element.offsetWidth;
    dragRef.current = {
      handle,
      pointerId: event.pointerId,
      startX: event.clientX,
      startWidth,
      nextWidth: startWidth
    };
  };

  const moveResize = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const element = containerRef.current;
    if (!drag || event.pointerId !== drag.pointerId || !element) return;

    drag.nextWidth = Math.min(
      maxPanelWidth,
      Math.max(minPanelWidth, drag.startWidth + drag.startX - event.clientX)
    );
    if (drag.frame !== undefined) return;
    drag.frame = window.requestAnimationFrame(() => {
      drag.frame = undefined;
      element.style.width = `${drag.nextWidth}px`;
    });
  };

  const finishResize = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const element = containerRef.current;
    if (!drag || event.pointerId !== drag.pointerId || !element) return;

    dragRef.current = undefined;
    delete drag.handle.dataset.dragging;
    releaseDockDrag(drag);
    const commit = event.type === 'pointerup';
    const finalWidth = commit ? drag.nextWidth : drag.startWidth;
    element.style.width = `${finalWidth}px`;
    if (commit) setPanelWidth(finalWidth);
  };

  return (
    <div
      className="gpustack-assistant-dock"
      ref={containerRef}
      style={{
        position: 'relative',
        alignSelf: 'stretch',
        flexShrink: 0,
        width,
        ...(otherDrawerOpen && { display: 'none' }),
        ...(insetActive && {
          marginBlock: 'var(--page-content-padding)',
          marginInlineEnd: 'var(--page-content-padding)'
        })
      }}
    >
      {insetActive && (
        <div
          className={`gpustack-assistant-dock-resize-handle ${styles.resizeHandle}`}
          aria-hidden
          style={{ zIndex: 601 }}
          onPointerDown={startResize}
          onPointerMove={moveResize}
          onPointerUp={finishResize}
          onPointerCancel={finishResize}
          onLostPointerCapture={finishResize}
        />
      )}
      <DrawerComponent
        rootClassName={
          docked
            ? `gpustack-assistant-drawer ${styles.dockedDrawer}`
            : 'gpustack-assistant-drawer'
        }
        open={visibleOpen}
        closable={false}
        size={docked ? '100%' : 720}
        getContainer={false}
        zIndex={docked ? 600 : 1000}
        rootStyle={{ position: docked ? 'absolute' : 'fixed' }}
        mask={!docked}
        keyboard={!docked}
        focusable={{
          trap: !docked,
          focusTriggerAfterClose: restoreFocus
        }}
        afterOpenChange={afterOpenChange}
        title={
          docked ? (
            <div className="flex-between flex-center">
              <span
                style={{
                  color: 'var(--ant-color-text)',
                  fontWeight: 'var(--font-weight-medium)',
                  fontSize: 'var(--font-size-base)'
                }}
              >
                {title}
              </span>
            </div>
          ) : (
            title
          )
        }
        footer={footer}
        onClose={onClose}
        styles={{
          wrapper: {
            maxWidth: '100vw',
            ...(docked && { boxShadow: 'none' })
          },
          header: docked
            ? {
                flex: 'none',
                height: 'var(--page-header-height)',
                paddingBlock: 0,
                paddingInline: 'var(--ant-padding-lg)'
              }
            : {
                paddingBlock: 12,
                paddingInline: 'var(--ant-padding-lg)'
              },
          section: docked
            ? {
                borderRadius: 'var(--border-radius-container)',
                border: '1px solid var(--color-border-container)',
                overflow: 'hidden'
              }
            : undefined,
          body: {
            height: 'auto',
            paddingBlock: 0,
            paddingInline: 0,
            minHeight: 0,
            overflow: 'hidden',
            ['--assistant-body-pad-x' as string]: 'var(--ant-padding-lg)',
            ['--assistant-body-pad-y' as string]: 'var(--ant-padding-lg)'
          },
          footer: {
            borderTop: 'none',
            paddingBlock: '0 16px',
            paddingInline: 'var(--ant-padding-lg)'
          }
        }}
      >
        <div
          style={{ height: '100%' }}
          ref={(element) => {
            if (element && body.parentElement !== element) element.append(body);
          }}
        />
      </DrawerComponent>
      {createPortal(children, body)}
    </div>
  );
}
