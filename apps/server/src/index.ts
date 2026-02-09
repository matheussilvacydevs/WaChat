import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import makeWASocket, { 
  DisconnectReason, 
  useMultiFileAuthState,
  fetchLatestBaileysVersion 
} from "@whiskeysockets/baileys";
import { Boom } from "@hapi/boom";
import pino from "pino";

// --- CONFIGURAÇÕES ---
const PORT = 3001;
const JWT_SECRET = "CHATFLOW_SECRET_KEY"; 

const app = express();
const httpServer = createServer(app);
const prisma = new PrismaClient();
const io = new Server(httpServer, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

app.use(cors());
app.use(express.json());

let sock: any;

// Cache simples para não buscar nome de grupo toda hora
const groupCache: Record<string, string> = {};

async function connectToWhatsApp() {
  const { state, saveCreds } = await useMultiFileAuthState("sessions");
  const { version } = await fetchLatestBaileysVersion();

  sock = makeWASocket({
    version,
    logger: pino({ level: "silent" }),
    printQRInTerminal: true,
    auth: state,
    browser: ["PoolEletrica", "Chrome", "1.0.0"], 
    generateHighQualityLinkPreview: true,
    connectTimeoutMs: 60_000, 
    defaultQueryTimeoutMs: 60_000,
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", (update: any) => {
    const { connection, lastDisconnect, qr } = update;
    
    if (qr) io.emit("qr_code", qr);

    if (connection === "close") {
      const shouldReconnect = (lastDisconnect?.error as Boom)?.output?.statusCode !== DisconnectReason.loggedOut;
      if (shouldReconnect) setTimeout(connectToWhatsApp, 5000);
    } else if (connection === "open") {
      console.log("[WA] CONECTADO (PoolEletrica)!");
      io.emit("status", "connected");
    }
  });

  // --- NOVA LÓGICA DE MENSAGENS (COM SUPORTE A GRUPOS) ---
  sock.ev.on("messages.upsert", async (m: any) => {
    const msg = m.messages[0];
    if (!msg.key.remoteJid || msg.key.remoteJid.includes("status@broadcast")) return;

    const isMe = msg.key.fromMe;
    const text = msg.message?.conversation || msg.message?.extendedTextMessage?.text;
    const chatId = msg.key.remoteJid; 
    const isGroup = chatId.endsWith('@g.us');

    if (text) {
      // Descobre o nome da conversa (Nome da Pessoa ou Nome do Grupo)
      let chatName = msg.pushName || "Desconhecido";
      let senderName = msg.pushName || "Desconhecido"; // Quem falou (útil em grupo)

      if (isGroup) {
        // Tenta pegar nome do grupo do cache ou do WhatsApp
        if (groupCache[chatId]) {
           chatName = groupCache[chatId];
        } else {
           try {
             const metadata = await sock.groupMetadata(chatId);
             chatName = metadata.subject;
             groupCache[chatId] = chatName; // Salva pra não buscar de novo
           } catch(e) {
             chatName = "Grupo WhatsApp";
           }
        }
      } else if (isMe) {
         chatName = "Eu"; // Apenas placeholder, o front ignora se isMe=true
      }

      // Foto
      let profilePicUrl = "";
      try {
        profilePicUrl = await sock.profilePictureUrl(chatId, "image");
      } catch (e) {
        profilePicUrl = "https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_1280.png";
      }

      console.log(`[MSG] De: ${senderName} | No Chat: ${chatName} | Texto: ${text}`);

      io.emit("new_message", { 
        id: msg.key.id, 
        chatId: chatId,
        chatName: chatName, // O NOME CERTO AGORA (GRUPO OU PESSOA)
        senderName: senderName, // QUEM FALOU
        text, 
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), 
        isMe,
        isGroup,
        avatar: profilePicUrl
      });
    }
  });
}

// ... (Rotas de Login e Registro continuam iguais, omitidas pra economizar espaço) ...
// (Mantenha as rotas app.post('/auth/register') e app.post('/auth/login') aqui!)
// Vou adicionar apenas o listener do Socket que faltava:

io.on("connection", (socket) => {
  console.log("[IO] Frontend conectado:", socket.id);
  
  // 1. Pareamento
  socket.on("request_code", async (phone) => {
    if (!sock) return;
    try {
      if (!sock.authState.creds.me) {
        const code = await sock.requestPairingCode(phone);
        socket.emit("pairing_code", code);
      } else {
        socket.emit("status", "connected");
      }
    } catch (e) {}
  });

  // 2. ENVIAR MENSAGEM (AQUI ESTÁ A CORREÇÃO!)
  socket.on("send_message", async ({ chatId, text }) => {
     console.log(`[ENVIO] Mandando para ${chatId}: ${text}`);
     if (sock) {
        // Envia para o WhatsApp Real
        await sock.sendMessage(chatId, { text });
        // (Não precisamos emitir new_message de volta aqui, porque o Baileys 
        // dispara o evento 'messages.upsert' automaticamente quando enviamos,
        // e nosso listener lá em cima já vai mandar pro front)
     }
  });
});

connectToWhatsApp();
httpServer.listen(PORT, () => console.log(`Server rodando na porta ${PORT}`));