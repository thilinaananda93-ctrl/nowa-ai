const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require("@whiskeysockets/baileys");
const pino = require("pino");
const express = require('express');
const app = express();

// Render එක පණ ගැන්වීමට (Keep-Alive)
app.get('/', (req, res) => res.send("Bot is Active ✅"));
app.listen(process.env.PORT || 8000);

async function startBot() {
    // Session එක save කරගන්න Folder එක
    const { state, saveCreds } = await useMultiFileAuthState('session_data');

    const sock = makeWASocket({
        auth: state,
        printQRInTerminal: true, // QR එක Logs වල පෙන්වයි
        logger: pino({ level: "silent" })
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect } = update;
        if (connection === 'close') {
            let reason = lastDisconnect?.error?.output?.statusCode;
            if (reason !== DisconnectReason.loggedOut) {
                console.log("Reconnecting...");
                startBot();
            }
        } else if (connection === 'open') {
            console.log("WhatsApp සාර්ථකව සම්බන්ධ වුණා! 🚀");
        }
    });

    sock.ev.on('messages.upsert', async m => {
        const msg = m.messages[0];
        if (!msg.message || msg.key.fromMe) return;
        const from = msg.key.remoteJid;
        const body = msg.message.conversation || msg.message.extendedTextMessage?.text;

        if (body === '.alive') {
            await sock.sendMessage(from, { text: 'Bot is working fine! ⚡' });
        }
    });
}

startBot();