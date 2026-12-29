export const toKmh = (speed) => Math.round(speed * 3.6) + ' км/ч';

/** скорость параплана: вверх или вниз и вперёд */
export function formatFlight({ vz, v }) {
  return (vz > 0.15 ? 'вверх ' : vz < -0.15 ? 'вниз ' : 'ровно ') + Math.abs(vz).toFixed(1).replace('.', ',') + ' м/с · ' + toKmh(v);
}

/** название улицы в адресе не повторяется, если оно уже стоит строкой выше */
export function formatAddress(placeName, addressParts) {
  if (!addressParts) {
    return '';
  }
  const [address, details] = addressParts;
  const isSameStreet = placeName && address.startsWith(placeName + ', ');
  return [isSameStreet ? 'дом ' + address.slice(placeName.length + 2).replace(/ ?лит\.? ?/, ' лит. ') : address, details]
    .filter(Boolean)
    .join(' · ');
}
