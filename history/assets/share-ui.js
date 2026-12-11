// Share creation, copying, and link management for the editor.
Book.ShareUI = (() => {
  function shareHref(path) {
    if (typeof path !== 'string' || !/^\/\d+\/[a-zA-Z0-9_-]{4,24}\/?$/.test(path)) {
      throw new Error('分享連結格式無效，請重新建立');
    }
    const basePath = new URL(document.baseURI).pathname;
    const base = basePath.endsWith('/') ? basePath : `${basePath}/`;
    return new URL(base + path.replace(/^\/+/, ''), location.origin).href;
  }

  function showShareLink(url) {
    const dialog = document.createElement('dialog');
    dialog.className = 'app-dialog share-result-dialog';
    dialog.innerHTML = `<div class="share-result"><header><div><span class="share-result-mark">✓</span><div><span class="store-kicker">分享連結已準備好</span><h2>複製連結並分享</h2></div></div><button type="button" class="icon-btn" data-close aria-label="關閉">×</button></header><p>收件者可依此文件的分享權限檢視內容；附件不會公開。</p><label class="share-link-field"><span>分享網址</span><input type="text" value="${esc(url)}" readonly data-share-url></label><div class="share-copy-status" role="status" aria-live="polite" data-copy-status>按下「複製連結」即可複製；也可以選取網址手動複製。</div><footer><a class="btn" href="${esc(url)}" target="_blank" rel="noopener">開啟連結</a><button type="button" class="btn pri" data-copy-link>${mi('content_copy')}複製連結</button></footer></div>`;
    document.body.append(dialog);
    const input = dialog.querySelector('[data-share-url]');
    const status = dialog.querySelector('[data-copy-status]');
    dialog.querySelector('[data-close]').onclick = () => dialog.close();
    dialog.addEventListener('close', () => dialog.remove());
    dialog.querySelector('[data-copy-link]').onclick = async () => {
      let copied = false;
      try {
        if (!navigator.clipboard?.writeText) throw new Error('Clipboard API unavailable');
        await navigator.clipboard.writeText(url);
        copied = true;
      } catch {}
      if (!copied) {
        input.focus();
        input.select();
        try { copied = document.execCommand('copy'); } catch { copied = false; }
      }
      if (copied) {
        status.textContent = '已複製到剪貼簿';
        toast('分享連結已複製');
      } else {
        input.focus();
        input.select();
        status.textContent = '瀏覽器未允許自動複製，網址已選取；請按 Ctrl+C 或長按複製。';
        toast('網址已選取，請手動複製');
      }
    };
    dialog.showModal();
  }

  async function manage(node) {
    try {
      const links = await api('shares', 'list', null, '&node=' + node.id);
      if (!links.length) return toast('目前沒有分享連結');
      const accessName = { members: '工作區成員', selected: '指定帳號', public: '任何持有連結者' };
      const value = await askDialog({
        title: '管理分享連結',
        message: '選擇連結後可複製，或選擇「撤銷連結」將它停用。',
        fields: [{ name: 'key', label: '分享連結', type: 'select', options: links.map((x, i) => ({ value: String(i), label: `/${x.user_id}/${x.code} · ${accessName[x.access] || x.access}` })) }],
        submit: '顯示連結', secondary: '撤銷連結'
      });
      if (!value) return;
      const item = links[Number(value.key)];
      if (!item) return;
      if (value.action === 'secondary') {
        const ok = await askDialog({ title: '撤銷分享連結', message: `撤銷 /${item.user_id}/${item.code} 後，持有此連結的人將無法再檢視文件。`, submit: '確認撤銷', danger: true });
        if (!ok) return;
        await api('shares', 'revoke', { code: item.code, owner: item.user_id });
        toast('分享連結已撤銷');
        return;
      }
      showShareLink(shareHref(`/${item.user_id}/${item.code}`));
    } catch (error) { toast(error.message); }
  }

  async function open(node) {
    const value = await askDialog({
      title: '分享文件',
      message: '建立後會顯示分享網址，你可以按「複製連結」再複製。任何持有連結者可免登入閱讀文件；附件不會公開。',
      fields: [
        { name: 'access', label: '誰可以檢視', type: 'select', value: 'members', options: [{ value: 'members', label: '工作區成員（需登入）' }, { value: 'selected', label: '指定已註冊帳號（需登入）' }, { value: 'public', label: '任何持有連結者（免登入）' }] },
        { name: 'emails', label: '指定帳號 Email（多個請用逗號或換行分開）', type: 'textarea', required: false },
        { name: 'code', label: '自訂短碼（留空則產生 4 碼）', required: false, placeholder: '4–24 個字元' }
      ],
      submit: '建立分享連結', secondary: '管理既有連結'
    });
    if (!value) return;
    if (value.action === 'secondary') return manage(node);
    try {
      const result = await api('shares', 'create', { node: node.id, access: value.access, emails: value.emails, code: value.code });
      showShareLink(shareHref(result.url));
    } catch (error) { toast(error.message); }
  }

  return { open };
})();
