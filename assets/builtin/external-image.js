return {render(api, context) {
  const url = (context.params?.url || context.args || "").trim();
  if (!url) {
    api.text("請在參數填入 HTTPS 圖片網址。支援 images.unsplash.com、upload.wikimedia.org、images.pexels.com。");
    return;
  }
  api.externalImage(url, context.params?.alt || context.description || "外部圖片");
}};
