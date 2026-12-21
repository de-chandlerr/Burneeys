export const districts: Record<string, string[]> = {
  Central: ["Kandy", "Matale", "Nuwara Eliya"],
  Eastern: ["Ampara", "Batticaloa", "Trincomalee"],
  Northern: ["Jaffna", "Kilinochchi", "Mannar", "Mullaitivu", "Vavuniya"],
  "North Central": ["Anuradhapura", "Polonnaruwa"],
  "North Western": ["Kurunegala", "Puttalam"],
  Sabaragamuwa: ["Kegalle", "Ratnapura"],
  Southern: ["Galle", "Hambantota", "Matara"],
  Uva: ["Badulla", "Monaragala"],
  Western: ["Colombo", "Gampaha", "Kalutara"],
};
export type Place = {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  province: string;
  district: string;
  postalCode: string | null;
  isDefault: boolean;
  updatedAt: string;
};
export function parseAddress(fields: Record<string, unknown>) {
  function read(key: string) {
    const value = fields[key];
    return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  }
  const label = read("label"),
    recipientName = read("recipientName"),
    line1 = read("line1"),
    line2 = read("line2"),
    city = read("city"),
    province = read("province"),
    district = read("district"),
    postalCode = read("postalCode");
  const phone = read("phone")
    .replace(/[ ()-]/g, "")
    .replace(/^(?:0|94)(?=7\d{8}$)/, "+94");
  if (
    !label ||
    label.length > 28 ||
    !recipientName ||
    recipientName.length > 80
  )
    return { error: "Enter a label and recipient name." };
  if (!/^\+947\d{8}$/.test(phone))
    return { error: "Enter a Sri Lankan mobile number such as 077 000 0000." };
  if (
    !line1 ||
    !city ||
    line1.length > 150 ||
    line2.length > 120 ||
    city.length > 80
  )
    return { error: "Check your street and city." };
  if (
    !Object.hasOwn(districts, province) ||
    !districts[province].includes(district)
  )
    return { error: "Choose a district in the selected province." };
  if (postalCode && !/^\d{5}$/.test(postalCode))
    return { error: "Enter a five-digit postal code or leave it blank." };
  return {
    data: {
      label,
      recipientName,
      line1,
      line2: line2 || null,
      city,
      province,
      district,
      phone,
      postalCode: postalCode || null,
    },
  };
}
