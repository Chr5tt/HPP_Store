// Nama model perangkat dari Client Hints. Hanya tersedia di konteks aman (HTTPS atau localhost) dan Chrome/Edge.
let model = '';

export const getDeviceModel = () => model;

export function initDeviceModel() {
  const uad = navigator.userAgentData;
  if (!uad?.getHighEntropyValues) return;
  uad.getHighEntropyValues(['model']).then((v) => { model = (v.model || '').trim(); }).catch(() => {});
}
