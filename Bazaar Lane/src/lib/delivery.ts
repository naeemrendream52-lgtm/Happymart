export function validDeliveryPhone(phone:string) {
  return /^\+?[\d ()-]{9,22}$/.test(phone)&&phone.replace(/\D/g,"").length>=10;
}
