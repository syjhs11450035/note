return {render(api, context) {
  const value = (context.params?.items || context.args || "").trim();
  if (context.command.id === "meeting") {
    api.text("會議主題：\n日期與時間：\n參與者：\n\n討論重點：\n\n決議與負責人：\n\n下次追蹤：");
    return;
  }
  if (context.command.id === "checklist") {
    const items = value ? value.split(/[,，\n]/).map(s => s.trim()).filter(Boolean) : ["優先事項", "待回覆", "今日完成"];
    api.text(items.map(s => "☐ " + s).join("\n"));
    return;
  }
  const c = api.canvas(560, 300), x = c.getContext("2d");
  x.fillStyle = "#f5f7fb";
  x.fillRect(0, 0, 560, 300);
  x.fillStyle = "#253858";
  x.font = "bold 24px sans-serif";
  x.fillText("每日工作規劃", 24, 42);
  ["上午：", "下午：", "優先事項：", "備註："].forEach((s, i) => {
    x.fillStyle = "#53627a";
    x.font = "16px sans-serif";
    x.fillText(s, 28, 94 + i * 48);
    x.strokeStyle = "#c9d2e3";
    x.beginPath();
    x.moveTo(130, 98 + i * 48);
    x.lineTo(530, 98 + i * 48);
    x.stroke();
  });
  if (value) {
    x.fillStyle = "#222";
    x.font = "15px sans-serif";
    x.fillText(value.slice(0, 42), 140, 94);
  }
}};
