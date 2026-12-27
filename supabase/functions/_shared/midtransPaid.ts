export function isMidtransPaidConfirmation(
  statusCode: unknown,
  transactionStatus: unknown,
  fraudStatus: unknown
): boolean {
  if (String(statusCode ?? "").trim() !== "200") return false;

  const status = String(transactionStatus ?? "").trim().toLowerCase();
  const fraud =
    fraudStatus == null || String(fraudStatus).trim() === ""
      ? null
      : String(fraudStatus).trim().toLowerCase();

  if (status === "settlement") return !fraud || fraud === "accept";
  if (status === "capture") return fraud === "accept";
  return false;
}

export function isPendingPaymentStatus(status: unknown): boolean {
  return String(status ?? "").trim().toLowerCase() === "pending";
}

export function isStoredPaidStatus(status: unknown, fraudStatus: unknown): boolean {
  return isMidtransPaidConfirmation("200", status, fraudStatus);
}

export function shouldKeepStoredPaidStatus(
  existingStatus: unknown,
  existingFraud: unknown,
  incomingPaid: boolean
): boolean {
  return isStoredPaidStatus(existingStatus, existingFraud) && !incomingPaid;
}

export function hasWebhookPersistenceConfig(
  supabaseUrl: unknown,
  serviceKey: unknown
): boolean {
  return Boolean(String(supabaseUrl ?? "").trim() && String(serviceKey ?? "").trim());
}
