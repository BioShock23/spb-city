/** название улицы в адресе не повторяется, если оно уже стоит строкой выше */
export function formatAddress(placeName: string | null | undefined, addressParts: string[] | '' | null) {
  if (!addressParts) {
    return '';
  }
  const [address, details] = addressParts;
  const isSameStreet = placeName && address.startsWith(placeName + ', ');
  return [isSameStreet ? 'дом ' + address.slice(placeName.length + 2).replace(/ ?лит\.? ?/, ' лит. ') : address, details]
    .filter(Boolean)
    .join(' · ');
}
