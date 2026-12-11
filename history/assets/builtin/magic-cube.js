return {render(api, context) {
  if (context.command.id === "scramble") {
    const turns = ["R", "L", "U", "D", "F", "B"];
    const mods = ["", "'", "2"];
    let last = "";
    const moves = Array.from({length: 20}, () => {
      let face;
      do { face = turns[Math.floor(Math.random() * turns.length)]; } while (face === last);
      last = face;
      return face + mods[Math.floor(Math.random() * mods.length)];
    });
    api.text(moves.join("  "));
    return;
  }
  const c = api.canvas(270, 270), x = c.getContext("2d");
  const colors = ["#fff", "#e53935", "#43a047", "#fdd835", "#1e88e5", "#fb8c00"];
  x.fillStyle = "#202124";
  x.fillRect(12, 12, 246, 246);
  for (let face = 0; face < 3; face++) for (let i = 0; i < 9; i++) {
    x.fillStyle = colors[(i + face * 2) % colors.length];
    x.fillRect(22 + face * 78 + (i % 3) * 23, 22 + Math.floor(i / 3) * 23, 20, 20);
  }
  x.fillStyle = "#fff";
  x.font = "14px sans-serif";
  x.fillText("3 × 3 魔術方塊", 78, 252);
}};
