import { onBeforeUnmount, onMounted, watch, type Ref } from 'vue';

const FOCUSABLE = 'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
const activeTraps: symbol[] = [];

/**
 * Keeps Tab / Shift+Tab inside `container` while `isOpen()` is true (for modal dialogs and drawers),
 * so keyboard users can't wander into the page hidden behind the backdrop.
 * When multiple traps are open at once (e.g. a dialog over a drawer), only the topmost trap handles Tab.
 */
export function useFocusTrap(container: Ref<HTMLElement | null>, isOpen: () => boolean) {
  const id = Symbol('focusTrap');

  const removeTrap = () => {
    const idx = activeTraps.indexOf(id);
    if (idx !== -1) activeTraps.splice(idx, 1);
  };

  watch(
    isOpen,
    open => {
      if (open) {
        if (!activeTraps.includes(id)) activeTraps.push(id);
      } else {
        removeTrap();
      }
    },
    { immediate: true }
  );

  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Tab' || !isOpen() || !container.value) return;
    if (activeTraps[activeTraps.length - 1] !== id) return;
    const items = [...container.value.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(el => el.offsetParent !== null || el === document.activeElement);
    if (!items.length) {
      e.preventDefault();
      container.value.focus();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement as HTMLElement | null;
    const inside = !!active && container.value.contains(active);
    if (e.shiftKey && (active === first || !inside)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (active === last || !inside)) {
      e.preventDefault();
      first.focus();
    }
  };
  onMounted(() => document.addEventListener('keydown', onKey, true));
  onBeforeUnmount(() => {
    removeTrap();
    document.removeEventListener('keydown', onKey, true);
  });
}
