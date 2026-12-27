const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

const rooms = new Map();

io.on("connection", socket => {
  console.log("Connected:", socket.id);

  socket.on("createRoom", (playerName, callback) => {
    const code = String(Math.floor(100000 + Math.random() * 900000));

    rooms.set(code, {
      players: [{ id: socket.id, name: playerName || "Vicky" }]
    });

    socket.join(code);
    callback({ success: true, code, players: 1 });
    io.to(code).emit("roomUpdate", rooms.get(code).players);
  });

  socket.on("joinRoom", ({ code, name }, callback) => {
    const room = rooms.get(String(code));

    if (!room) return callback({ success: false, message: "Room not found" });
    if (room.players.length >= 5) return callback({ success: false, message: "Room full" });

    room.players.push({ id: socket.id, name: name || "Player" });
    socket.join(String(code));

    callback({ success: true, code });
    io.to(String(code)).emit("roomUpdate", room.players);
  });

  socket.on("disconnect", () => {
    for (const [code, room] of rooms) {
      room.players = room.players.filter(p => p.id !== socket.id);
      if (!room.players.length) rooms.delete(code);
      else io.to(code).emit("roomUpdate", room.players);
    }
  });
});

server.listen(3000, "0.0.0.0", () => {
  console.log("VILGAX multiplayer server running on port 3000");
});
