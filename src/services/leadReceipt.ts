const unavailable = 'Không thể gửi yêu cầu lúc này. Vui lòng kiểm tra kết nối hoặc liên hệ qua hotline hay Zalo.';
const unconfirmed = 'Chưa nhận được xác nhận. Vui lòng liên hệ qua hotline hoặc Zalo để kiểm tra trước khi gửi lại.';

// Each destination can confirm a registration independently. Firestore may keep
// an offline write pending until the connection returns. Never cancel a backup
// just because the other destination responded first.
export async function waitForLeadReceipt(
  firestoreWrite: Promise<void>,
  backupRequest: Promise<Response>,
  timeoutMs = 15_000,
): Promise<void> {
  let rejection: string | undefined;
  const backupWrite = backupRequest.then(async (response) => {
    const body = await response.json().catch(() => null);
    // Some static hosts respond with the SPA's HTML and status 200 for unknown API paths.
    if (response.ok && body?.ok === true) return;
    if ((response.status === 400 || response.status === 429) && typeof body?.error === 'string') {
      rejection = body.error;
    }
    throw new Error('Backup not confirmed');
  });

  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(unconfirmed)), timeoutMs);
  });
  try {
    await Promise.race([Promise.any([firestoreWrite, backupWrite]), deadline]);
  } catch (error) {
    throw new Error(rejection || (error instanceof AggregateError ? unavailable : unconfirmed));
  } finally {
    clearTimeout(timer);
  }
}
