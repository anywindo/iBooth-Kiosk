export function resolveChargeTenantId(params: {
  membershipTenantIds: Iterable<string>;
  requestedTenantId?: string | null;
  deviceTenantId?: string | null;
}): { ok: true; tenantId: string } | { ok: false; error: string; status: number } {
  const memberships = new Set(
    [...params.membershipTenantIds].map((id) => String(id || "").trim()).filter(Boolean)
  );
  const requestedTenantId = String(params.requestedTenantId || "").trim();
  const deviceTenantId = String(params.deviceTenantId || "").trim();

  if (deviceTenantId) {
    if (!memberships.has(deviceTenantId)) {
      return { ok: false, error: "Forbidden: tenant membership required", status: 403 };
    }
    if (requestedTenantId && requestedTenantId !== deviceTenantId) {
      return { ok: false, error: "Kiosk device is not registered for this tenant", status: 403 };
    }
    return { ok: true, tenantId: deviceTenantId };
  }

  if (requestedTenantId) {
    if (!memberships.has(requestedTenantId)) {
      return { ok: false, error: "Forbidden: tenant membership required", status: 403 };
    }
    return { ok: true, tenantId: requestedTenantId };
  }

  if (memberships.size === 1) {
    return { ok: true, tenantId: [...memberships][0] };
  }

  return { ok: false, error: "tenantId is required", status: 400 };
}
