// Shared JSON API client. Keep endpoint errors and proxy diagnostics in one place.
async function api(feature, action, data, query = '') {
  const options = data
    ? {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF': S.csrf || '' },
        body: JSON.stringify(data),
      }
    : { headers: { 'X-CSRF': S.csrf || '' } };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  options.signal = controller.signal;

  let response;
  let raw;
  try {
    response = await fetch(`api/${encodeURIComponent(feature)}.php?a=${encodeURIComponent(action)}${query}`, options);
    raw = await response.text();
  } catch (error) {
    throw new Error(error.name === 'AbortError'
      ? '伺服器回應逾時，請確認 Code Server 代理有轉送 api/ 路徑'
      : '網路連線失敗，請確認連線後再試');
  } finally {
    clearTimeout(timer);
  }

  let result;
  try {
    result = JSON.parse(raw);
  } catch {
    const hint = String(raw || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180);
    const contentType = response.headers.get('content-type') || '未知';
    throw new Error(`${feature}.php?a=${action} 回傳非 JSON（HTTP ${response.status}，${contentType}）${hint ? `：${hint}` : '，回應內容為空'}`);
  }

  if (!response.ok) {
    throw new Error(result.error || (response.status >= 500
      ? '伺服器暫時無法處理，請稍後再試'
      : '發生錯誤，請稍後再試'));
  }
  return result;
}
