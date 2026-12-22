/** True bila animasi harus dimatikan: setelan "Animasi" di akun dimatikan, atau perangkat meminta kurangi gerakan. */
export const motionOff = () => document.documentElement.dataset.motion === 'off' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
