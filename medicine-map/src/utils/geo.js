// التحقق من الإحداثيات
function validCoords(lat, lng) {
  const a = Number(lat), b = Number(lng);
  return lat !== '' && lng !== '' && lat != null && lng != null &&
    Number.isFinite(a) && Number.isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180;
}
module.exports = { validCoords };
