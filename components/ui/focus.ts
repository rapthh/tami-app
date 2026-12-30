/** Dipakai sebagai `ref`: fokus sekali saat elemen muncul (fungsinya tetap, jadi tidak terulang tiap render). */
export const focusOnMount = (element: HTMLElement | null) => element?.focus();
